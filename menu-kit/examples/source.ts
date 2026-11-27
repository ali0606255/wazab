import { MenuDataError, parseMenuData, type MenuData } from "../src";

import bunna from "./tenants/bunna.json";
import wzzab from "./tenants/wzzab.json";

/**
 * Where the website gets a business's menu. This example reads two JSON files; in
 * production the body of `loadTenant` becomes one query to the backend the owner app
 * writes to (a database row, an object in storage, an API call) — nothing else changes.
 * `parseMenuData` stays in the path: it is what makes untrusted owner data safe to render.
 */
const SAMPLE: Record<string, unknown> = { wzzab, bunna };

export async function loadTenant(slug: string): Promise<MenuData | null> {
  const raw = SAMPLE[slug];
  if (!raw) return null;

  try {
    return parseMenuData(raw);
  } catch (error) {
    // A malformed document must not take the page down with a 500, nor render half-broken:
    // treat it as "no such menu" (the page then 404s) and make the problem visible in logs.
    if (error instanceof MenuDataError) {
      console.error(`[menu-kit] ${slug}: ${error.message}`);
      return null;
    }
    throw error;
  }
}

export async function listTenantSlugs(): Promise<string[]> {
  return Object.keys(SAMPLE);
}
