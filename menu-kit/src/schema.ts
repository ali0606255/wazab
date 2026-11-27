import { resolveBrand } from "./resolve";
import type { Locale, Menu, MenuData } from "./types";

/**
 * schema.org markup so search engines can surface the menu. Offers are only emitted for
 * items that actually carry a price.
 */
export function buildRestaurantJsonLd(data: MenuData, locale: Locale, menu: Menu, url: string) {
  const brand = resolveBrand(data, locale);

  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": `${url}#restaurant`,
    name: brand.name,
    ...(brand.metaDescription ? { description: brand.metaDescription } : {}),
    url,
    ...(brand.phone ? { telephone: brand.phone } : {}),
    ...(brand.address
      ? { address: { "@type": "PostalAddress", addressLocality: brand.address } }
      : {}),
    ...(brand.instagram ? { sameAs: [brand.instagram] } : {}),
    hasMenu: {
      "@type": "Menu",
      name: brand.metaTitle,
      inLanguage: locale,
      hasMenuSection: menu.map((category) => ({
        "@type": "MenuSection",
        name: category.name,
        ...(category.description ? { description: category.description } : {}),
        hasMenuItem: category.items.map((item) => ({
          "@type": "MenuItem",
          name: item.name,
          ...(item.description ? { description: item.description } : {}),
          ...(item.price !== undefined
            ? {
                offers: {
                  "@type": "Offer",
                  price: item.price,
                  priceCurrency: data.currency,
                  availability:
                    item.available === false
                      ? "https://schema.org/OutOfStock"
                      : "https://schema.org/InStock",
                },
              }
            : {}),
        })),
      })),
    },
  };
}

/**
 * Serialises JSON-LD for a <script> tag. Menu text is written by business owners, so `<`
 * is escaped: a name containing "</script>" cannot break out of the tag.
 */
export function jsonLdString(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
