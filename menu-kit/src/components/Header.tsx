import type { Labels } from "../i18n";
import { LOCALE_NAMES } from "../i18n";
import type { Locale } from "../types";

import { Logo } from "./Logo";

interface HeaderProps {
  name: string;
  kicker?: string;
  logo?: { mark?: string; wordmark?: string };
  homeHref: string;
  labels: Labels;
  /** The other languages this business offers, each with its link. */
  switchLinks: { locale: Locale; href: string }[];
}

/**
 * Sticky bar: brand on one side, language switch on the other. The height is fixed
 * (3.75rem) because the category rail sticks directly beneath it.
 */
export function Header({ name, kicker, logo, homeHref, labels, switchLinks }: HeaderProps) {
  return (
    <header className="border-mk-ink/10 bg-mk-surface/90 sticky top-0 z-20 h-15 border-b backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-3xl items-center justify-between gap-4 px-4">
        <a
          href={homeHref}
          className="flex min-w-0 items-center gap-2.5"
          aria-label={`${name} — ${labels.menu}`}
        >
          {logo?.mark ? <Logo src={logo.mark} height={34} className="shrink-0" /> : null}
          <span className="flex min-w-0 flex-col gap-1">
            {logo?.wordmark ? (
              <Logo src={logo.wordmark} height={22} />
            ) : (
              <span className="mk-display truncate text-lg leading-none font-bold">{name}</span>
            )}
            {kicker ? (
              <span className="text-mk-ink/55 truncate text-[0.625rem] leading-none tracking-[0.08em] uppercase">
                {kicker}
              </span>
            ) : null}
          </span>
        </a>

        <div className="flex shrink-0 gap-2">
          {switchLinks.map(({ locale, href }) => (
            <a
              key={locale}
              href={href}
              hrefLang={locale}
              lang={locale}
              // The accessible name contains the visible text (WCAG 2.5.3 "label in name").
              aria-label={`${labels.switchTo} ${LOCALE_NAMES[locale]}`}
              className="text-mk-eyebrow border-mk-ink/20 hover:border-mk-ink/50 hover:text-mk-accent rounded-mk-pill inline-flex min-h-11 min-w-11 items-center justify-center border px-4 uppercase transition-colors duration-200"
            >
              {LOCALE_NAMES[locale]}
            </a>
          ))}
        </div>
      </div>
    </header>
  );
}
