"use client";

import { useEffect, useRef, useState } from "react";

interface CategoryNavProps {
  categories: { id: string; name: string }[];
  label: string;
  dir: "rtl" | "ltr";
}

/**
 * Sticky rail of category chips. Highlights the section currently in view and keeps the
 * active chip scrolled into the rail, which matters on a 360px phone where only three
 * chips fit at a time.
 */
export function CategoryNav({ categories, label, dir }: CategoryNavProps) {
  const [activeId, setActiveId] = useState(categories[0]?.id ?? "");
  const railRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    // The band sits just under the sticky header: whichever section crosses it wins.
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-140px 0px -65% 0px", threshold: 0 },
    );

    // Search and filters unmount and remount category sections. An observer that was
    // pointed at the first set of elements would keep watching detached nodes and the
    // rail would stop following the scroll for good, so re-sync whenever the menu changes.
    const observed = new Set<Element>();
    const sync = () => {
      const current = new Set(
        categories
          .map(({ id }) => document.getElementById(id))
          .filter((el): el is HTMLElement => el !== null),
      );
      for (const el of observed) {
        if (!current.has(el as HTMLElement)) {
          io.unobserve(el);
          observed.delete(el);
        }
      }
      for (const el of current) {
        if (!observed.has(el)) {
          io.observe(el);
          observed.add(el);
        }
      }
    };

    sync();
    const mutations = new MutationObserver(sync);
    const menu = document.getElementById("menu");
    if (menu) mutations.observe(menu, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mutations.disconnect();
    };
  }, [categories]);

  useEffect(() => {
    const rail = railRef.current;
    const chip = rail?.querySelector<HTMLElement>(`[data-chip="${CSS.escape(activeId)}"]`);
    if (!rail || !chip) return;

    const offset = chip.offsetLeft - rail.offsetLeft - rail.clientWidth / 2 + chip.clientWidth / 2;
    rail.scrollTo({ left: offset, behavior: "smooth" });
  }, [activeId]);

  return (
    <nav aria-label={label} className="border-mk-ink/10 bg-mk-surface/95 border-b backdrop-blur-sm">
      <ul
        ref={railRef}
        dir={dir}
        className="mk-no-scrollbar mx-auto flex max-w-3xl gap-2 overflow-x-auto px-4 py-3"
      >
        {categories.map((category) => {
          const active = category.id === activeId;
          return (
            <li key={category.id} className="shrink-0">
              <a
                href={`#${category.id}`}
                data-chip={category.id}
                aria-current={active ? "true" : undefined}
                className={[
                  "text-mk-caption rounded-mk-pill inline-flex min-h-11 items-center px-4 whitespace-nowrap transition-colors duration-200",
                  active
                    ? "bg-mk-ink text-mk-surface"
                    : "border-mk-ink/15 text-mk-ink/70 hover:border-mk-ink/40 hover:text-mk-ink border",
                ].join(" ")}
              >
                {category.name}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
