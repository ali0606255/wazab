import type { Badge, Formatting, Locale } from "./types";

export function dir(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Each language's own name, for the language switch. */
export const LOCALE_NAMES: Record<Locale, string> = { ar: "العربية", en: "English" };

/**
 * Every string in the UI chrome. All values are plain strings so the object can cross
 * from server to client components (functions cannot). A business can override any of
 * them through `labels` on `<MenuPage>`; menu content itself comes from the data.
 */
export interface Labels {
  /** Prefix of the language link's accessible name; the language's own name follows it. */
  switchTo: string;
  skipToContent: string;
  menu: string;
  categories: string;
  unavailable: string;
  searchLabel: string;
  searchPlaceholder: string;
  filterLabel: string;
  noResults: string;
  noResultsHint: string;
  /** Result-count templates; `{n}` is replaced with the number. */
  resultsOne: string;
  resultsTwo: string;
  resultsMany: string;
  backToMenu: string;
  notFoundTitle: string;
  notFoundBody: string;
  enlargeImage: string;
  closeImage: string;
  rights: string;
  badges: Record<Badge, string>;
}

const AR: Labels = {
  switchTo: "التبديل إلى",
  skipToContent: "تخطَّ إلى القائمة",
  menu: "قائمة الطعام",
  categories: "الأقسام",
  unavailable: "غير متوفر حالياً",
  searchLabel: "ابحث في القائمة",
  searchPlaceholder: "ابحث عن صنف…",
  filterLabel: "تصفية حسب",
  noResults: "لا توجد أصناف مطابقة",
  noResultsHint: "جرّب كلمة أخرى أو أزِل التصفية.",
  resultsOne: "صنف واحد",
  resultsTwo: "صنفان",
  resultsMany: "{n} أصناف",
  backToMenu: "العودة إلى القائمة",
  notFoundTitle: "الصفحة غير موجودة",
  notFoundBody: "الرابط الذي فتحته غير صحيح أو تم نقل الصفحة.",
  enlargeImage: "اضغط لتكبير الصورة",
  closeImage: "إغلاق الصورة",
  rights: "جميع الحقوق محفوظة",
  badges: {
    new: "جديد",
    popular: "الأكثر طلباً",
    vegetarian: "نباتي",
    vegan: "نباتي صرف",
    spicy: "حار",
    "gluten-free": "خالٍ من الجلوتين",
  },
};

const EN: Labels = {
  switchTo: "Switch to",
  skipToContent: "Skip to menu",
  menu: "Menu",
  categories: "Categories",
  unavailable: "Currently unavailable",
  searchLabel: "Search the menu",
  searchPlaceholder: "Search for an item…",
  filterLabel: "Filter by",
  noResults: "No matching items",
  noResultsHint: "Try a different word or clear the filters.",
  resultsOne: "{n} item",
  resultsTwo: "{n} items",
  resultsMany: "{n} items",
  backToMenu: "Back to menu",
  notFoundTitle: "Page not found",
  notFoundBody: "That link is not valid, or the page has moved.",
  enlargeImage: "Tap to enlarge photo",
  closeImage: "Close photo",
  rights: "All rights reserved",
  badges: {
    new: "New",
    popular: "Popular",
    vegetarian: "Vegetarian",
    vegan: "Vegan",
    spicy: "Spicy",
    "gluten-free": "Gluten free",
  },
};

export type LabelOverrides = Partial<Omit<Labels, "badges">> & {
  badges?: Partial<Labels["badges"]>;
};

export function getLabels(
  locale: Locale,
  overrides?: Partial<Record<Locale, LabelOverrides>>,
): Labels {
  const base = locale === "ar" ? AR : EN;
  const o = overrides?.[locale];
  return { ...base, ...o, badges: { ...base.badges, ...o?.badges } };
}

const CURRENCY_LABELS: Record<string, Record<Locale, string>> = {
  SAR: { ar: "ر.س", en: "SAR" },
  AED: { ar: "د.إ", en: "AED" },
  KWD: { ar: "د.ك", en: "KWD" },
  QAR: { ar: "ر.ق", en: "QAR" },
  BHD: { ar: "د.ب", en: "BHD" },
  OMR: { ar: "ر.ع", en: "OMR" },
  EGP: { ar: "ج.م", en: "EGP" },
  JOD: { ar: "د.أ", en: "JOD" },
  USD: { ar: "$", en: "USD" },
};

export function getFormatting(
  locale: Locale,
  currency: string,
  digits: "arab" | "latn",
): Formatting {
  return {
    locale,
    digits,
    currencyLabel: CURRENCY_LABELS[currency]?.[locale] ?? currency,
    caloriesUnit: locale === "ar" ? "سعرة" : "cal",
  };
}

function numberLocale(f: Formatting): string {
  if (f.locale === "en") return "en-US";
  return f.digits === "latn" ? "ar-SA-u-nu-latn" : "ar-SA";
}

/** "26" not "26.00": the decimals only show when the amount has them. */
export function formatPrice(amount: number, f: Formatting): string {
  const value = new Intl.NumberFormat(numberLocale(f), {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${value} ${f.currencyLabel}`;
}

export function formatCalories(calories: number, f: Formatting): string {
  return `${new Intl.NumberFormat(numberLocale(f)).format(calories)} ${f.caloriesUnit}`;
}

export function formatResults(count: number, labels: Labels, f: Formatting): string {
  const template =
    count === 1 ? labels.resultsOne : count === 2 ? labels.resultsTwo : labels.resultsMany;
  return template.replace("{n}", new Intl.NumberFormat(numberLocale(f)).format(count));
}
