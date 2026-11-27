import { safeUrl } from "./theme";
import {
  BADGES,
  LOCALES,
  type Badge,
  type Locale,
  type LocalizedText,
  type MenuData,
  type MenuDataCategory,
  type MenuDataItem,
  type MenuTheme,
  type RadiusPreset,
} from "./types";

/**
 * Validates and normalises a `MenuData` document that came from outside (the owner app's
 * backend). It never trusts the shape: unknown keys are dropped, strings are trimmed and
 * length-capped, URLs must be https or site-relative, numbers must be sane. On anything it
 * cannot make sense of it throws `MenuDataError` — the page then 404s instead of rendering
 * a half-broken menu.
 */

export class MenuDataError extends Error {
  constructor(message: string) {
    super(`Invalid menu data: ${message}`);
    this.name = "MenuDataError";
  }
}

const SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;

/** True for a string that is a valid business slug (the URL segment that names a menu). */
export function isValidSlug(value: unknown): value is string {
  return typeof value === "string" && SLUG.test(value);
}
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const CURRENCY = /^[A-Z]{3}$/;
const RADII: readonly RadiusPreset[] = ["sharp", "soft", "round"];

const MAX = { name: 120, description: 600, short: 300, categories: 200, items: 500 } as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, max) : undefined;
}

function localized(value: unknown, max: number): LocalizedText | undefined {
  if (!isRecord(value)) return undefined;
  const out: LocalizedText = {};
  for (const locale of LOCALES) {
    const t = text(value[locale], max);
    if (t) out[locale] = t;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function number(value: unknown, min: number, max: number): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max
    ? value
    : undefined;
}

function colorOrUndefined(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function parseTheme(value: unknown): MenuTheme {
  const t = isRecord(value) ? value : {};
  const colors = isRecord(t.colors) ? t.colors : {};
  const fonts = isRecord(t.fonts) ? t.fonts : {};
  const logo = isRecord(t.logo) ? t.logo : {};
  const pattern = isRecord(t.pattern) ? t.pattern : null;
  const patternUrl = pattern ? safeUrl(pattern.url) : undefined;

  // Colours and fonts are validated per value at render time (theme.ts), where a bad one
  // falls back to the default. Here we only keep the right keys and primitive types.
  return {
    colors: {
      ground: colorOrUndefined(colors.ground) ?? "",
      surface: colorOrUndefined(colors.surface) ?? "",
      ink: colorOrUndefined(colors.ink) ?? "",
      accent: colorOrUndefined(colors.accent) ?? "",
      onAccent: colorOrUndefined(colors.onAccent),
      footerBg: colorOrUndefined(colors.footerBg),
      footerFg: colorOrUndefined(colors.footerFg),
    },
    fonts: {
      display: typeof fonts.display === "string" ? fonts.display : undefined,
      body: typeof fonts.body === "string" ? fonts.body : undefined,
      arabic: typeof fonts.arabic === "string" ? fonts.arabic : undefined,
      stylesheetUrl: typeof fonts.stylesheetUrl === "string" ? fonts.stylesheetUrl : undefined,
    },
    radius: RADII.includes(t.radius as RadiusPreset) ? (t.radius as RadiusPreset) : "soft",
    pattern: patternUrl ? { url: patternUrl, size: number(pattern?.size, 40, 400) } : null,
    logo: {
      mark: safeUrl(logo.mark),
      wordmark: safeUrl(logo.wordmark),
      full: safeUrl(logo.full),
      onDark: safeUrl(logo.onDark),
    },
  };
}

function parseItem(value: unknown, seen: Set<string>, where: string): MenuDataItem {
  if (!isRecord(value)) throw new MenuDataError(`${where} is not an object`);
  const id = typeof value.id === "string" && ID.test(value.id) ? value.id : undefined;
  if (!id) throw new MenuDataError(`${where} has an invalid id`);
  if (seen.has(id)) throw new MenuDataError(`duplicate item id "${id}"`);
  seen.add(id);

  const name = localized(value.name, MAX.name);
  if (!name) throw new MenuDataError(`item "${id}" has no name`);

  const badges = Array.isArray(value.badges)
    ? (value.badges.filter((b): b is Badge => BADGES.includes(b as Badge)) as Badge[])
    : undefined;

  return {
    id,
    name,
    description: localized(value.description, MAX.description),
    price: number(value.price, 0, 100_000),
    calories: number(value.calories, 0, 10_000),
    image: safeUrl(value.image),
    badges: badges && badges.length > 0 ? badges : undefined,
    available: value.available === false ? false : undefined,
    hiddenIn: stringList(value.hiddenIn),
  };
}

function stringList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const list = value.filter((v): v is string => typeof v === "string" && ID.test(v)).slice(0, 20);
  return list.length > 0 ? list : undefined;
}

export function parseMenuData(input: unknown): MenuData {
  if (!isRecord(input)) throw new MenuDataError("document is not an object");
  if (input.version !== 1) throw new MenuDataError("unsupported version");

  const slug = isValidSlug(input.slug) ? input.slug : undefined;
  if (!slug) throw new MenuDataError("invalid slug");

  const locales = Array.isArray(input.locales)
    ? LOCALES.filter((l) => (input.locales as unknown[]).includes(l))
    : [];
  if (locales.length === 0) throw new MenuDataError("no supported locales");

  const defaultLocale: Locale = locales.includes(input.defaultLocale as Locale)
    ? (input.defaultLocale as Locale)
    : locales[0]!;

  const currency =
    typeof input.currency === "string" && CURRENCY.test(input.currency)
      ? input.currency
      : undefined;
  if (!currency) throw new MenuDataError("invalid currency");

  const brandIn = isRecord(input.brand) ? input.brand : {};
  const brandName = localized(brandIn.name, MAX.name);
  if (!brandName) throw new MenuDataError("brand.name is required");

  if (!Array.isArray(input.categories)) throw new MenuDataError("categories must be a list");
  if (input.categories.length > MAX.categories) throw new MenuDataError("too many categories");

  const itemIds = new Set<string>();
  const categoryIds = new Set<string>();
  let itemCount = 0;

  const categories: MenuDataCategory[] = input.categories.map((raw, index) => {
    if (!isRecord(raw)) throw new MenuDataError(`category ${index} is not an object`);
    const id = typeof raw.id === "string" && ID.test(raw.id) ? raw.id : undefined;
    if (!id) throw new MenuDataError(`category ${index} has an invalid id`);
    if (categoryIds.has(id)) throw new MenuDataError(`duplicate category id "${id}"`);
    categoryIds.add(id);

    const name = localized(raw.name, MAX.name);
    if (!name) throw new MenuDataError(`category "${id}" has no name`);
    if (!Array.isArray(raw.items)) throw new MenuDataError(`category "${id}" has no items list`);

    itemCount += raw.items.length;
    if (itemCount > MAX.items) throw new MenuDataError("too many items");

    return {
      id,
      name,
      description: localized(raw.description, MAX.description),
      items: raw.items.map((item, i) => parseItem(item, itemIds, `item ${i} of "${id}"`)),
      hiddenIn: stringList(raw.hiddenIn),
    };
  });

  const features = isRecord(input.features) ? input.features : {};

  return {
    version: 1,
    slug,
    locales,
    defaultLocale,
    currency,
    digits: input.digits === "latn" ? "latn" : "arab",
    brand: {
      name: brandName,
      kicker: localized(brandIn.kicker, MAX.short),
      tagline: localized(brandIn.tagline, MAX.short),
      storyTitle: localized(brandIn.storyTitle, MAX.short),
      storyBody: localized(brandIn.storyBody, MAX.description),
      address: localized(brandIn.address, MAX.short),
      hours: localized(brandIn.hours, MAX.short),
      metaTitle: localized(brandIn.metaTitle, MAX.short),
      metaDescription: localized(brandIn.metaDescription, MAX.description),
      phone: text(brandIn.phone, 32),
      instagram: safeUrl(brandIn.instagram),
      mapsUrl: safeUrl(brandIn.mapsUrl),
    },
    theme: parseTheme(input.theme),
    features: {
      prices: features.prices !== false,
      calories: features.calories === true,
      search: features.search !== false,
    },
    categories,
  };
}
