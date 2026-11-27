"use client";

import { useDeferredValue, useId, useMemo, useState } from "react";

import { formatResults, type Labels } from "../i18n";
import type { Badge as BadgeType, Formatting, Menu } from "../types";

import { MenuCategory } from "./MenuCategory";

interface SearchFilterProps {
  menu: Menu;
  labels: Labels;
  format: Formatting;
  showPrices: boolean;
  showCalories: boolean;
  /** Badges actually present in the menu: no empty filter chips. */
  availableBadges: BadgeType[];
}

/**
 * Client-side search and dietary filtering over the already-rendered menu. No network,
 * no index: the whole menu is a few kilobytes of data the page already has.
 *
 * The unfiltered menu is server-rendered by the parent, so the page is complete and
 * indexable before this component hydrates.
 */
export function SearchFilter({
  menu,
  labels,
  format,
  showPrices,
  showCalories,
  availableBadges,
}: SearchFilterProps) {
  const searchId = useId();

  const [query, setQuery] = useState("");
  const [activeBadges, setActiveBadges] = useState<BadgeType[]>([]);
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const needle = normalize(deferredQuery);
    if (!needle && activeBadges.length === 0) return menu;

    return menu
      .map((category) => ({
        ...category,
        items: category.items.filter((item) => {
          const matchesQuery =
            !needle ||
            normalize(item.name).includes(needle) ||
            normalize(item.description ?? "").includes(needle);

          const matchesBadges = activeBadges.every((badge) => item.badges?.includes(badge));

          return matchesQuery && matchesBadges;
        }),
      }))
      .filter((category) => category.items.length > 0);
  }, [menu, deferredQuery, activeBadges]);

  const resultCount = filtered.reduce((total, category) => total + category.items.length, 0);
  const isFiltering = query.trim().length > 0 || activeBadges.length > 0;

  function toggleBadge(badge: BadgeType) {
    setActiveBadges((current) =>
      current.includes(badge) ? current.filter((b) => b !== badge) : [...current, badge],
    );
  }

  return (
    <>
      <div className="mb-12">
        <label htmlFor={searchId} className="sr-only">
          {labels.searchLabel}
        </label>
        <input
          id={searchId}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={labels.searchPlaceholder}
          autoComplete="off"
          className="border-mk-ink/20 bg-mk-ground/40 placeholder:text-mk-ink/40 focus:border-mk-accent rounded-mk-pill w-full border py-3 ps-5 pe-5 text-base focus:outline-none"
        />

        {/* min-w-0 overrides the UA stylesheet's min-inline-size:min-content on fieldset,
            which would otherwise stop the rail below from scrolling and push the whole
            page into horizontal overflow. */}
        {availableBadges.length > 0 ? (
          <fieldset className="mt-4 min-w-0">
            <legend className="sr-only">{labels.filterLabel}</legend>
            <div className="mk-no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
              {availableBadges.map((badge) => {
                const active = activeBadges.includes(badge);
                return (
                  <button
                    key={badge}
                    type="button"
                    onClick={() => toggleBadge(badge)}
                    aria-pressed={active}
                    className={[
                      "text-mk-caption rounded-mk-pill inline-flex min-h-11 shrink-0 items-center px-4 whitespace-nowrap transition-colors duration-200",
                      active
                        ? "bg-mk-accent text-mk-on-accent"
                        : "border-mk-ink/15 text-mk-ink/70 hover:border-mk-ink/40 hover:text-mk-ink border",
                    ].join(" ")}
                  >
                    {labels.badges[badge]}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : null}

        <p aria-live="polite" className="text-mk-caption text-mk-ink/55 mt-4 h-5">
          {isFiltering ? formatResults(resultCount, labels, format) : ""}
        </p>
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-16">
          {filtered.map((category) => (
            <MenuCategory
              key={category.id}
              category={category}
              labels={labels}
              format={format}
              showPrices={showPrices}
              showCalories={showCalories}
            />
          ))}
        </div>
      ) : (
        <div className="border-mk-ink/10 bg-mk-ground/50 rounded-mk-thumb border px-6 py-16 text-center">
          <p className="mk-display text-mk-h3">{labels.noResults}</p>
          <p className="text-mk-caption text-mk-ink/60 mt-2">{labels.noResultsHint}</p>
        </div>
      )}
    </>
  );
}

/**
 * Folds case, strips Arabic diacritics and tatweel, and unifies alef/yaa/taa-marbuta
 * variants so "شاورما" matches "شاورمة" and "احمر" matches "أحمر".
 */
function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[ً-ْـ]/g, "")
    .replace(/[آأإ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .trim();
}
