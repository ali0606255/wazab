import { cache } from "react";

import { MenuDataError, parseMenuData, type MenuData } from "../src";
import { createSupabaseSource, type SupabaseMenuSource } from "../src/supabase";

import bunna from "./tenants/bunna.json";
import wzzab from "./tenants/wzzab.json";

/**
 * Where the website gets a business's menu.
 *
 *   - With SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY set, menus come from Supabase (the
 *     tables and functions in supabase/migrations/). Next.js caches each menu, and a
 *     publish refreshes it at once through app/api/revalidate-menu/route.ts.
 *   - Without them, two sample businesses are read from tenants/*.json, so the example
 *     runs with no backend at all.
 *
 * In production the sample data is never used by accident: without Supabase configured the
 * server throws, unless MENU_SOURCE=sample asks for the demo menus. (Set the two variables
 * for the BUILD as well as at runtime: they decide what gets prerendered.)
 *
 * Either way every document goes through `parseMenuData` (inside the Supabase source, or
 * below for the samples): it is what makes owner-written data safe to render.
 */
const SAMPLE: Record<string, unknown> = { wzzab, bunna };

let supabase: SupabaseMenuSource | null | undefined;

/** The Supabase source, or null when it is not configured. Built once per server process. */
export function supabaseSource(): SupabaseMenuSource | null {
  if (supabase !== undefined) return supabase;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  supabase =
    url && key ? createSupabaseSource({ url, key, revalidate: revalidateSeconds() }) : null;
  return supabase;
}

/** Which source serves menus. Throws in production when nothing is configured. */
function sourceMode(): "supabase" | "sample" {
  if (supabaseSource()) return "supabase";
  if (process.env.NODE_ENV !== "production" || process.env.MENU_SOURCE === "sample")
    return "sample";
  throw new Error(
    "[menu-kit] No menu source is configured. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY " +
      "(or MENU_SOURCE=sample to serve the demo menus).",
  );
}

/** How long a fetched menu is reused before Next.js refreshes it. A publish refreshes it at once. */
function revalidateSeconds(): number {
  const raw = process.env.MENU_REVALIDATE_SECONDS;
  const value = raw ? Number(raw) : NaN;
  return Number.isFinite(value) && value >= 0 ? value : 60;
}

/**
 * `cache` makes generateMetadata and the page share one lookup per request (the source's
 * own fetch cannot, because its timeout signal opts out of Next.js's request memoization).
 */
export const loadTenant = cache(async (slug: string): Promise<MenuData | null> => {
  // Throws when Supabase fails or the published document is invalid. Do not catch it here:
  // while the cache is refreshing in the background, a throw keeps the last good page live.
  if (sourceMode() === "supabase") return supabaseSource()!.loadTenant(slug);

  const raw = SAMPLE[slug];
  if (!raw) return null;

  try {
    return parseMenuData(raw);
  } catch (error) {
    // A malformed sample must not take the page down with a 500: treat it as "no such
    // menu" (the page 404s) and make the problem visible in the logs.
    if (error instanceof MenuDataError) {
      console.error(`[menu-kit] ${slug}: ${error.message}`);
      return null;
    }
    throw error;
  }
});

/**
 * Slugs to prerender at build time. With Supabase this is empty on purpose: every menu is
 * generated the first time it is visited and then refreshed (incremental static
 * regeneration), so a new business needs no rebuild and no list of customers is exposed.
 */
export async function listTenantSlugs(): Promise<string[]> {
  return sourceMode() === "supabase" ? [] : Object.keys(SAMPLE);
}
