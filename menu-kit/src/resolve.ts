import type { Locale, LocalizedText, Menu, MenuData, TenantBrand } from "./types";

/** Picks the text for `locale`, falling back to the default locale, then to any language. */
export function pick(
  text: LocalizedText | undefined,
  locale: Locale,
  defaultLocale: Locale,
): string | undefined {
  if (!text) return undefined;
  return text[locale] ?? text[defaultLocale] ?? Object.values(text)[0];
}

/**
 * Flattens the multi-language document into the single-language `Menu` the components
 * render. Items or categories hidden in `branch` are dropped, and a category left with no
 * items is dropped too so a branch never shows an empty heading. Array order is display
 * order: the owner reorders in the app, the website just follows.
 */
export function resolveMenu(data: MenuData, locale: Locale, branch?: string): Menu {
  const p = (text: LocalizedText | undefined) => pick(text, locale, data.defaultLocale);

  return data.categories
    .filter((category) => !branch || !category.hiddenIn?.includes(branch))
    .map((category) => ({
      id: category.id,
      name: p(category.name) ?? category.id,
      description: p(category.description),
      items: category.items
        .filter((item) => !branch || !item.hiddenIn?.includes(branch))
        .map((item) => ({
          id: item.id,
          name: p(item.name) ?? item.id,
          description: p(item.description),
          price: item.price,
          calories: item.calories,
          image: item.image,
          badges: item.badges,
          available: item.available,
        })),
    }))
    .filter((category) => category.items.length > 0);
}

export interface ResolvedBrand {
  name: string;
  kicker?: string;
  tagline?: string;
  storyTitle?: string;
  storyBody?: string;
  address?: string;
  hours?: string;
  metaTitle: string;
  metaDescription?: string;
  phone?: string;
  instagram?: string;
  mapsUrl?: string;
}

export function resolveBrand(data: MenuData, locale: Locale): ResolvedBrand {
  const b: TenantBrand = data.brand;
  const p = (text: LocalizedText | undefined) => pick(text, locale, data.defaultLocale);
  const name = p(b.name) ?? data.slug;

  return {
    name,
    kicker: p(b.kicker),
    tagline: p(b.tagline),
    storyTitle: p(b.storyTitle),
    storyBody: p(b.storyBody),
    address: p(b.address),
    hours: p(b.hours),
    metaTitle: p(b.metaTitle) ?? name,
    metaDescription: p(b.metaDescription),
    phone: b.phone,
    instagram: b.instagram,
    mapsUrl: b.mapsUrl,
  };
}
