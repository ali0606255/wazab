import { formatCalories, formatPrice, type Labels } from "../i18n";
import type { Formatting, MenuItem } from "../types";

import { Badge } from "./Badge";
import { ItemImage } from "./ItemImage";

interface MenuItemCardProps {
  item: MenuItem;
  labels: Labels;
  format: Formatting;
  showPrices: boolean;
  showCalories: boolean;
}

/**
 * A single menu line. Designed image-first *and* image-free: with no image the row reads
 * as classic printed-menu typography; add an image and it gains a thumbnail with nothing
 * else shifting. The price and its dotted leader only appear when prices are on for the
 * business and the item carries one.
 */
export function MenuItemCard({
  item,
  labels,
  format,
  showPrices,
  showCalories,
}: MenuItemCardProps) {
  const unavailable = item.available === false;
  const price = showPrices ? item.price : undefined;
  const calories = showCalories ? item.calories : undefined;

  return (
    <li
      className={[
        "group relative flex gap-4 py-5 transition-opacity duration-300",
        unavailable ? "opacity-55" : "",
      ].join(" ")}
    >
      {item.image ? <ItemImage src={item.image} name={item.name} labels={labels} /> : null}

      <div className="min-w-0 flex-1">
        {/* flex-wrap so a long dish name and its price/leader move as one unit onto a
            second line, instead of the leader's align-self:end splitting it away from the
            price when the name itself wraps. */}
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <h3 className="text-mk-h4 font-semibold">{item.name}</h3>
          {price !== undefined ? (
            <span className="flex flex-1 items-baseline gap-2">
              <span aria-hidden className="mk-leader" />
              <p className="shrink-0 font-semibold tabular-nums">{formatPrice(price, format)}</p>
            </span>
          ) : null}
        </div>

        {item.description ? (
          <p className="text-mk-caption text-mk-ink/65 mt-1.5 max-w-prose">{item.description}</p>
        ) : null}

        {calories !== undefined ? (
          <p className="text-mk-ink/45 mt-1.5 text-[0.6875rem] tracking-[0.04em] uppercase tabular-nums">
            {formatCalories(calories, format)}
          </p>
        ) : null}

        {(item.badges?.length ?? 0) > 0 || unavailable ? (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {unavailable ? (
              <span className="text-mk-ink/50 text-[0.6875rem] leading-none font-semibold tracking-[0.04em] uppercase">
                {labels.unavailable}
              </span>
            ) : null}
            {item.badges?.map((badge) => (
              <Badge key={badge} badge={badge} labels={labels} />
            ))}
          </div>
        ) : null}
      </div>
    </li>
  );
}
