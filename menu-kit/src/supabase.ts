import { MenuDataError, isValidSlug, parseMenuData } from "./parse";
import type { MenuData } from "./types";

/**
 * Reads a business's published menu from Supabase, over plain `fetch` (no SDK, so the
 * kit stays dependency-free and Next.js's data cache and tags work on the request).
 *
 * It talks to two things the migration in `supabase/migrations/` creates:
 *   - the RPC `get_published_menu(p_slug)`: one published document by exact slug. This is
 *     the only thing the public website can reach; it cannot read the table itself.
 *   - the table `menus`, but only with an OWNER's own token, to ask "is this mine?".
 *
 * Use the project's PUBLISHABLE (or legacy anon) key. Never a secret / service_role key:
 * those bypass row level security. `createSupabaseSource` refuses them.
 */

/** Cache tag for one business's menu. Expire it to make a publish show up immediately. */
export const menuCacheTag = (slug: string): string => `menu:${slug}`;

/** `RequestInit` plus the `next` options Next.js adds to `fetch`. Other runtimes ignore `next`. */
type NextFetchInit = RequestInit & { next?: { revalidate?: number | false; tags?: string[] } };

export class SupabaseMenuError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "SupabaseMenuError";
  }
}

export interface SupabaseSourceOptions {
  /** Project URL, e.g. `https://abcdefgh.supabase.co`. `http` is accepted for localhost only. */
  url: string;
  /** Publishable key (`sb_publishable_...`) or the legacy anon JWT. Never a secret key. */
  key: string;
  /** Seconds a fetched menu is reused by Next.js's data cache. Default 60. */
  revalidate?: number;
  /** Give up on a Supabase request after this many ms. Default 5000. */
  timeoutMs?: number;
  /** Override `fetch` (tests, other runtimes). Defaults to the global one at call time. */
  fetch?: typeof fetch;
}

export interface SupabaseMenuSource {
  /**
   * The published menu for `slug`, cached by Next.js for `revalidate` seconds and tagged
   * with `menuCacheTag(slug)`. `null` = no such published menu (never published, unpublished,
   * unknown, or not a valid slug: invalid slugs never reach the network).
   *
   * Throws when Supabase fails, and throws `MenuDataError` when the published document is
   * invalid. That is deliberate: during background regeneration Next.js keeps serving the
   * last good page when this throws, whereas returning `null` would turn a bad publish into
   * a 404 for the whole business.
   */
  loadTenant(slug: string): Promise<MenuData | null>;
  /** Same as `loadTenant` but never cached. Use it to check a document before purging the cache. */
  loadFresh(slug: string): Promise<MenuData | null>;
  /**
   * True when `userJwt` (an owner's Supabase access token) belongs to the owner of `slug`.
   * Supabase decides: the owner's own token can see their row, anyone else's sees nothing.
   */
  userOwnsMenu(userJwt: string, slug: string): Promise<boolean>;
}

const DEFAULT_REVALIDATE = 60;
const DEFAULT_TIMEOUT_MS = 5000;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function decodeJwtRole(token: string): string | undefined {
  const parts = token.split(".");
  if (parts.length !== 3) return undefined;
  try {
    const payload = JSON.parse(atob(parts[1]!.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload?.role === "string" ? payload.role : undefined;
  } catch {
    return undefined;
  }
}

function looksLikeJwt(token: string): boolean {
  return /^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) && token.length < 8192;
}

/** Refuses a key that bypasses row level security: it must never be on the website. */
function assertPublicKey(key: string): void {
  if (!key.trim()) throw new Error("[menu-kit] The Supabase key is empty.");
  if (key.startsWith("sb_secret_") || decodeJwtRole(key) === "service_role") {
    throw new Error(
      "[menu-kit] This is a secret / service_role key. It bypasses row level security and must " +
        "never be used by the website. Use the project's publishable (anon) key.",
    );
  }
}

function baseUrl(raw: string): string {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`[menu-kit] The Supabase URL is not a valid URL: ${raw}`);
  }
  if (url.protocol !== "https:" && !(url.protocol === "http:" && LOCAL_HOSTS.has(url.hostname))) {
    throw new Error(
      "[menu-kit] The Supabase URL must be https (http is allowed for localhost only).",
    );
  }
  if (url.username || url.password) {
    throw new Error("[menu-kit] The Supabase URL must not contain credentials.");
  }
  return url.origin;
}

function requestHeaders(key: string, userJwt?: string): Record<string, string> {
  const headers: Record<string, string> = { apikey: key, Accept: "application/json" };
  // A legacy anon key is itself a JWT and goes in Authorization too. A publishable key is
  // not a JWT: sending it as a bearer token would be rejected, so it travels in `apikey` only.
  const bearer = userJwt ?? (looksLikeJwt(key) ? key : undefined);
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  return headers;
}

async function failure(res: Response, what: string): Promise<SupabaseMenuError> {
  // PostgREST errors are small JSON objects ({ code, message, hint }); keep the code and message.
  let detail = "";
  try {
    const body = (await res.json()) as { code?: unknown; message?: unknown };
    detail = [body.code, body.message].filter((part) => typeof part === "string").join(": ");
  } catch {
    /* not JSON; the status is enough */
  }
  return new SupabaseMenuError(
    `[menu-kit] Supabase ${what} failed with HTTP ${res.status}${detail ? ` (${detail})` : ""}`,
    res.status,
  );
}

export function createSupabaseSource(options: SupabaseSourceOptions): SupabaseMenuSource {
  const key = options.key.trim();
  assertPublicKey(key);
  const base = baseUrl(options.url);
  const revalidate = options.revalidate ?? DEFAULT_REVALIDATE;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  // Resolved at call time: Next.js patches the global fetch, and tests may swap it.
  const doFetch = (url: string, init: NextFetchInit) => (options.fetch ?? fetch)(url, init);

  async function load(slug: string, fresh: boolean): Promise<MenuData | null> {
    if (!isValidSlug(slug)) return null;

    const url = `${base}/rest/v1/rpc/get_published_menu?p_slug=${encodeURIComponent(slug)}`;
    const init: NextFetchInit = {
      headers: requestHeaders(key),
      signal: AbortSignal.timeout(timeoutMs),
      ...(fresh ? { cache: "no-store" } : { next: { revalidate, tags: [menuCacheTag(slug)] } }),
    };

    let res: Response;
    try {
      res = await doFetch(url, init);
    } catch (error) {
      throw new SupabaseMenuError(
        `[menu-kit] Could not reach Supabase: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    if (!res.ok) throw await failure(res, `get_published_menu("${slug}")`);

    // A function returning one jsonb value answers with that value, or `null` when there is
    // no row. An empty body or an empty list are treated the same way.
    const text = (await res.text()).trim();
    if (text === "" || text === "null") return null;

    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw new SupabaseMenuError(
        "[menu-kit] Supabase returned a body that is not JSON.",
        res.status,
      );
    }
    if (Array.isArray(json)) json = json[0] ?? null;
    if (json === null) return null;

    const data = parseMenuData(json);
    if (data.slug !== slug)
      throw new MenuDataError(`document is for "${data.slug}", not "${slug}"`);
    return data;
  }

  async function userOwnsMenu(userJwt: string, slug: string): Promise<boolean> {
    if (!isValidSlug(slug) || !looksLikeJwt(userJwt)) return false;

    const url = `${base}/rest/v1/menus?select=slug&slug=eq.${encodeURIComponent(slug)}&limit=1`;
    let res: Response;
    try {
      res = await doFetch(url, {
        headers: requestHeaders(key, userJwt),
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      throw new SupabaseMenuError(
        `[menu-kit] Could not reach Supabase: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    // A bad, expired or foreign token is "not the owner", not a server fault.
    if (res.status === 401 || res.status === 403) return false;
    if (!res.ok) throw await failure(res, "menus lookup");

    const rows: unknown = await res.json().catch(() => null);
    return (
      Array.isArray(rows) && rows.length === 1 && (rows[0] as { slug?: unknown })?.slug === slug
    );
  }

  return {
    loadTenant: (slug) => load(slug, false),
    loadFresh: (slug) => load(slug, true),
    userOwnsMenu,
  };
}
