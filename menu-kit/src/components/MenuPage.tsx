import type { ReactNode } from "react";

import { dir, getFormatting, getLabels, type LabelOverrides } from "../i18n";
import { resolveBrand, resolveMenu } from "../resolve";
import { buildRestaurantJsonLd, jsonLdString } from "../schema";
import { BADGES, type Locale, type MenuData } from "../types";

import { CategoryNav } from "./CategoryNav";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { Logo } from "./Logo";
import { MenuCategory } from "./MenuCategory";
import { SearchFilter } from "./SearchFilter";
import { ThemeScope } from "./ThemeScope";

export interface MenuPageProps {
  data: MenuData;
  locale: Locale;
  /** Show only this category (a deep-link page). Omit for the full menu. */
  categoryId?: string;
  /** Hide items and categories flagged `hiddenIn` for this branch. */
  branch?: string;
  /** URL of this menu in another language: `(l) => `/${slug}/${l}``. */
  localeHref: (locale: Locale) => string;
  /** Where the logo links to. Defaults to the menu home in the current language. */
  homeHref?: string;
  /** Link back to the full menu, shown on a category page. */
  backHref?: string;
  /** Absolute URL of this page, used for structured data. */
  pageUrl?: string;
  /** Per-language overrides for any interface string. */
  labels?: Partial<Record<Locale, LabelOverrides>>;
  /** A note under the menu, e.g. "Prices include VAT". */
  notice?: string;
  /** Extra footer content: the host's own credit, social links, etc. */
  footerExtra?: ReactNode;
}

/**
 * One business's whole customer-facing menu page: header, hero, category rail, search,
 * the menu on its "paper" card, and footer. Pure presentation: give it the validated
 * `MenuData` and it renders; it fetches nothing and knows no brand.
 */
export function MenuPage({
  data,
  locale,
  categoryId,
  branch,
  localeHref,
  homeHref,
  backHref,
  pageUrl,
  labels: labelOverrides,
  notice,
  footerExtra,
}: MenuPageProps) {
  const labels = getLabels(locale, labelOverrides);
  const format = getFormatting(locale, data.currency, data.digits ?? "arab");
  const brand = resolveBrand(data, locale);
  const fullMenu = resolveMenu(data, locale, branch);
  const menu = categoryId ? fullMenu.filter((category) => category.id === categoryId) : fullMenu;
  const logo = data.theme.logo;
  const home = homeHref ?? localeHref(locale);

  const showPrices = data.features.prices;
  const showCalories = data.features.calories;
  const usedBadges = BADGES.filter((badge) =>
    menu.some((category) => category.items.some((item) => item.badges?.includes(badge))),
  );

  const switchLinks = data.locales
    .filter((l) => l !== locale)
    .map((l) => ({ locale: l, href: localeHref(l) }));

  const sectionProps = { labels, format, showPrices, showCalories };

  return (
    <ThemeScope theme={data.theme} locale={locale}>
      {pageUrl ? (
        <script
          type="application/ld+json"
          // Serialised with "<" escaped (see jsonLdString): the text is owner-written.
          dangerouslySetInnerHTML={{
            __html: jsonLdString(buildRestaurantJsonLd(data, locale, fullMenu, pageUrl)),
          }}
        />
      ) : null}

      <a
        href="#menu"
        className="bg-mk-ink text-mk-surface sr-only rounded-full px-5 py-3 focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50"
      >
        {labels.skipToContent}
      </a>

      <Header
        name={brand.name}
        kicker={brand.kicker}
        logo={logo}
        homeHref={home}
        labels={labels}
        switchLinks={switchLinks}
      />

      <div className="flex-1">
        {categoryId ? null : (
          <>
            {/* Transparent hero: the background motif shows through and frames the logo. */}
            <section>
              <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:py-24">
                {logo?.full ? (
                  <Logo src={logo.full} height={132} className="mx-auto" />
                ) : (
                  <p className="mk-display text-mk-h1">{brand.name}</p>
                )}
                {brand.tagline ? (
                  <p className="text-mk-eyebrow text-mk-accent mt-8 uppercase">{brand.tagline}</p>
                ) : null}
                <h1 className="mk-display text-mk-h2 sm:text-mk-h1 mt-3">{labels.menu}</h1>

                {brand.storyBody ? (
                  <div className="mx-auto mt-8 max-w-md">
                    {brand.storyTitle ? (
                      <h2 className="text-mk-eyebrow text-mk-ink/50 uppercase">
                        {brand.storyTitle}
                      </h2>
                    ) : null}
                    <p className="text-mk-caption text-mk-ink/70 mt-2">{brand.storyBody}</p>
                  </div>
                ) : null}
              </div>
            </section>

            <div className="sticky top-15 z-10">
              <CategoryNav
                categories={menu.map(({ id, name }) => ({ id, name }))}
                label={labels.categories}
                dir={dir(locale)}
              />
            </div>
          </>
        )}

        <main id="menu" className="mx-auto max-w-3xl px-4 pt-6 pb-16 sm:pt-8">
          {categoryId && backHref ? (
            <a
              href={backHref}
              className="text-mk-eyebrow text-mk-ink/55 hover:text-mk-accent mb-4 inline-flex min-h-11 items-center uppercase transition-colors"
            >
              {labels.backToMenu}
            </a>
          ) : null}

          {/* The menu sits on a "paper" card so text never reads over the background motif. */}
          <div className="bg-mk-surface border-mk-ink/10 rounded-mk-card border p-5 shadow-[0_1px_2px_rgba(0,0,0,0.05),0_12px_32px_-14px_rgba(0,0,0,0.18)] sm:p-8">
            {data.features.search && !categoryId ? (
              <SearchFilter menu={menu} availableBadges={usedBadges} {...sectionProps} />
            ) : (
              <div className="space-y-16">
                {menu.map((category) => (
                  <MenuCategory key={category.id} category={category} {...sectionProps} />
                ))}
              </div>
            )}

            {notice ? (
              <p className="text-mk-caption border-mk-ink/10 text-mk-ink/45 mt-20 border-t pt-6">
                {notice}
              </p>
            ) : null}
          </div>
        </main>
      </div>

      <Footer
        name={brand.name}
        tagline={brand.tagline}
        address={brand.address}
        hours={brand.hours}
        phone={brand.phone}
        instagram={brand.instagram}
        mapsUrl={brand.mapsUrl}
        logo={logo}
        labels={labels}
        extra={footerExtra}
      />
    </ThemeScope>
  );
}
