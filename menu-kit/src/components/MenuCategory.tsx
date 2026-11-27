import type { Labels } from "../i18n";
import type { Formatting, MenuCategory as MenuCategoryType } from "../types";

import { MenuItemCard } from "./MenuItemCard";

interface MenuCategoryProps {
  category: MenuCategoryType;
  labels: Labels;
  format: Formatting;
  showPrices: boolean;
  showCalories: boolean;
}

export function MenuCategory({
  category,
  labels,
  format,
  showPrices,
  showCalories,
}: MenuCategoryProps) {
  const headingId = `category-${category.id}`;

  return (
    // No scroll-margin here: the page-level scroll-padding (menu-kit.css) already clears the
    // sticky bars. Adding both stacks them and leaves a ~130px gap above the heading.
    <section id={category.id} aria-labelledby={headingId}>
      <header className="border-mk-ink/15 border-b pb-4">
        <h2 id={headingId} className="mk-display text-mk-h2">
          {category.name}
        </h2>
        {category.description ? (
          <p className="text-mk-caption text-mk-ink/65 mt-2 max-w-prose">{category.description}</p>
        ) : null}
      </header>

      <ul className="divide-mk-ink/10 divide-y">
        {category.items.map((item) => (
          <MenuItemCard
            key={item.id}
            item={item}
            labels={labels}
            format={format}
            showPrices={showPrices}
            showCalories={showCalories}
          />
        ))}
      </ul>
    </section>
  );
}
