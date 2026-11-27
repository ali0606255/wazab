import { revalidateTag } from "next/cache";

import { MenuDataError, isValidSlug } from "../../../../src";
import { menuCacheTag } from "../../../../src/supabase";
import { supabaseSource } from "../../../source";

const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Called by the owner app right after "publish", so the website shows the new menu at once
 * instead of waiting for the cache to age out.
 *
 *   POST /api/revalidate-menu
 *   Authorization: Bearer <the owner's Supabase access token>
 *   { "slug": "bunna" }
 *
 * There is no shared secret to leak: Supabase decides who may call it. The token must
 * belong to the owner of that slug (only the owner's own token can see the row under row
 * level security). Anyone else gets 403, and asking about a slug you do not own does nothing.
 */
export async function POST(request: Request) {
  const source = supabaseSource();
  if (!source) return reply({ error: "Supabase is not configured" }, 501);

  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return reply({ error: "Missing bearer token" }, 401);

  // The body is one short JSON object. Refuse anything bigger before reading it.
  if (Number(request.headers.get("content-length") ?? 0) > 1024) {
    return reply({ error: "Body too large" }, 413);
  }
  const text = await request.text();
  if (text.length > 1024) return reply({ error: "Body too large" }, 413);

  let slug: unknown;
  try {
    slug = (JSON.parse(text) as { slug?: unknown }).slug;
  } catch {
    return reply({ error: "Body must be JSON" }, 400);
  }
  if (!isValidSlug(slug)) return reply({ error: "Invalid slug" }, 400);

  if (!(await source.userOwnsMenu(token, slug))) return reply({ error: "Not your menu" }, 403);

  // Check the newly published document BEFORE discarding the cached page. If the owner
  // published something the website cannot render, leave the last good page live and tell
  // the app, instead of replacing a working menu with an error.
  try {
    await source.loadFresh(slug);
  } catch (error) {
    if (error instanceof MenuDataError) {
      return reply(
        {
          revalidated: false,
          error: "The published menu is invalid, so the live page was left as it is",
          detail: error.message,
        },
        422,
      );
    }
    throw error;
  }

  // `expire: 0` drops the cached page now. `revalidateTag(tag, "max")` would instead serve
  // the stale page once more while it refreshes: right for most content, wrong for "I just
  // published". This is the form Next.js documents for an external caller.
  revalidateTag(menuCacheTag(slug), { expire: 0 });
  return reply({ revalidated: true });
}
