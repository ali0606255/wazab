import type { Labels } from "../i18n";
import type { Badge as BadgeType } from "../types";

/**
 * The accent colour is capped at ~10% of any surface, so only the two attention badges
 * carry it; dietary markers stay in ink on the ground colour.
 */
const ACCENTED: ReadonlySet<BadgeType> = new Set<BadgeType>(["new", "popular"]);

export function Badge({ badge, labels }: { badge: BadgeType; labels: Labels }) {
  const accented = ACCENTED.has(badge);

  return (
    <span
      className={[
        "rounded-mk-pill inline-flex items-center px-2.5 py-1 text-[0.6875rem] leading-none font-semibold tracking-[0.04em] whitespace-nowrap uppercase",
        accented
          ? "bg-mk-accent text-mk-on-accent"
          : "border-mk-ink/15 bg-mk-ground/70 text-mk-ink/70 border",
      ].join(" ")}
    >
      {labels.badges[badge]}
    </span>
  );
}
