import type { ReactNode } from "react";

import { LOCALES, dir, type Locale } from "../../../../src";

import "../../globals.css";

/**
 * The host's root layout. <ThemeScope> sets lang/dir and the colours on its own subtree,
 * but `lang` and `dir` on <html> should be right too (screen readers, browser UI,
 * scrollbars), so read the locale from the route and set them here.
 */
export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const known = (LOCALES as readonly string[]).includes(locale) ? (locale as Locale) : undefined;

  return (
    <html lang={known} dir={known ? dir(known) : undefined}>
      <body className="m-0">{children}</body>
    </html>
  );
}
