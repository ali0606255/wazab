/**
 * The data contract between the owner app (which writes it) and the website (which
 * renders it). Everything the customer-facing menu needs is in one `MenuData` document
 * per business: brand text, theme, feature switches and the menu itself.
 *
 * Text is stored per language (`LocalizedText`), so an item exists once and a language
 * can be missing — the renderer falls back to the default locale.
 */

export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const BADGES = ["new", "popular", "vegetarian", "vegan", "spicy", "gluten-free"] as const;
export type Badge = (typeof BADGES)[number];

export type LocalizedText = Partial<Record<Locale, string>>;

/** Corner style. Maps to the three radius tokens in `theme.ts`. */
export type RadiusPreset = "sharp" | "soft" | "round";

export interface MenuTheme {
  colors: {
    /** Page background. */
    ground: string;
    /** The "paper" card the menu sits on, and text on dark chips. */
    surface: string;
    /** Body text, borders (as alpha steps) and the active category chip. */
    ink: string;
    /** The one accent colour. Keep it to roughly a tenth of the screen. */
    accent: string;
    /** Text on `accent`. Derived from `accent` when omitted. */
    onAccent?: string;
    /** Footer background / text. Default to `ink` / `surface`. */
    footerBg?: string;
    footerFg?: string;
  };
  fonts?: {
    display?: string;
    body?: string;
    arabic?: string;
    /** A Google Fonts stylesheet URL (`https://fonts.googleapis.com/...`) to load them. */
    stylesheetUrl?: string;
  };
  radius?: RadiusPreset;
  /** A repeating background motif, drawn on top of `ground`. `null`/omitted = plain. */
  pattern?: { url: string; size?: number } | null;
  /** Image URLs (https or site-relative). */
  logo?: {
    /** Small square-ish mark for the header. */
    mark?: string;
    /** Replaces the name text in the header when present. */
    wordmark?: string;
    /** Large lockup for the hero. */
    full?: string;
    /** Lockup for the dark footer, when `full` does not read on it. */
    onDark?: string;
  };
}

export interface MenuDataItem {
  id: string;
  name: LocalizedText;
  description?: LocalizedText;
  /** In the business's currency, e.g. 26 or 12.5. Omit for "no price". */
  price?: number;
  calories?: number;
  image?: string;
  badges?: Badge[];
  /** `false` shows the item dimmed with an "unavailable" note. Default true. */
  available?: boolean;
  /** Branch ids this item is hidden from. */
  hiddenIn?: string[];
}

export interface MenuDataCategory {
  id: string;
  name: LocalizedText;
  description?: LocalizedText;
  items: MenuDataItem[];
  hiddenIn?: string[];
}

export interface TenantBrand {
  name: LocalizedText;
  /** Descriptor under the name, e.g. "cafe & local bakery". */
  kicker?: LocalizedText;
  tagline?: LocalizedText;
  storyTitle?: LocalizedText;
  storyBody?: LocalizedText;
  address?: LocalizedText;
  hours?: LocalizedText;
  /** Page title / link-preview text. */
  metaTitle?: LocalizedText;
  metaDescription?: LocalizedText;
  phone?: string;
  instagram?: string;
  mapsUrl?: string;
}

export interface MenuData {
  version: 1;
  /** URL segment that identifies the business, e.g. "wzzab". */
  slug: string;
  locales: Locale[];
  defaultLocale: Locale;
  /** ISO 4217 code, e.g. "SAR". */
  currency: string;
  /** Digits in Arabic pages: Arabic-Indic (٣٢) or Western (32). */
  digits?: "arab" | "latn";
  brand: TenantBrand;
  theme: MenuTheme;
  features: { prices: boolean; calories: boolean; search: boolean };
  categories: MenuDataCategory[];
}

/* ---- Resolved, single-language shapes the components render ------------------- */

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price?: number;
  calories?: number;
  image?: string;
  badges?: Badge[];
  available?: boolean;
}

export interface MenuCategory {
  id: string;
  name: string;
  description?: string;
  items: MenuItem[];
}

export type Menu = MenuCategory[];

export interface Formatting {
  locale: Locale;
  /** Shown after the amount, e.g. "ر.س" or "SAR". */
  currencyLabel: string;
  caloriesUnit: string;
  digits: "arab" | "latn";
}
