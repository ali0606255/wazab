import type { Metadata } from "next";

import { resolveBrand } from "./resolve";
import type { Locale, MenuData } from "./types";

/**
 * Optional adapter for Next.js hosts: per-language metadata with hreflang alternates.
 * `basePath` is the URL prefix before the language, e.g. `/wzzab` when the menu lives at
 * `/wzzab/ar`. `siteUrl` is the site's origin, e.g. "https://menus.example.com".
 */
export function buildMenuMetadata(opts: {
  data: MenuData;
  locale: Locale;
  siteUrl: string;
  basePath: string;
  /** Extra path after the language, e.g. `/desserts` for a category page. */
  subPath?: string;
  title?: string;
}): Metadata {
  const { data, locale, siteUrl, basePath, subPath = "", title } = opts;
  const brand = resolveBrand(data, locale);
  const url = (l: Locale) => `${basePath}/${l}${subPath}`;

  return {
    metadataBase: new URL(siteUrl),
    title: title ?? brand.metaTitle,
    description: brand.metaDescription,
    applicationName: brand.name,
    alternates: {
      canonical: url(locale),
      languages: {
        ...Object.fromEntries(data.locales.map((l) => [l, url(l)])),
        "x-default": url(data.defaultLocale),
      },
    },
    openGraph: {
      type: "website",
      siteName: brand.name,
      title: title ?? brand.metaTitle,
      description: brand.metaDescription,
      url: url(locale),
      locale: locale === "ar" ? "ar_SA" : "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: title ?? brand.metaTitle,
      description: brand.metaDescription,
    },
    robots: { index: true, follow: true },
  };
}
