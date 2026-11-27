import type { ReactNode } from "react";

import { dir } from "../i18n";
import { safeFontSheet, themeGround, themeToStyle } from "../theme";
import type { Locale, MenuTheme } from "../types";

interface ThemeScopeProps {
  theme: MenuTheme;
  locale: Locale;
  children: ReactNode;
}

/**
 * The root of one business's menu. It sets the theme as CSS custom properties, so
 * everything inside takes that business's colours, radius and fonts. Nothing outside the
 * scope is affected, so the same site can render many businesses side by side.
 */
export function ThemeScope({ theme, locale, children }: ThemeScopeProps) {
  const fontSheet = safeFontSheet(theme.fonts?.stylesheetUrl);

  return (
    <>
      {fontSheet ? <link rel="stylesheet" href={fontSheet} /> : null}
      {/* Paint the page edge (overscroll, short pages) in the business's ground colour.
          The value is validated by themeGround, so nothing untrusted reaches this tag. */}
      <style>{`html,body{background:${themeGround(theme)}}`}</style>
      <div className="mk-root" lang={locale} dir={dir(locale)} style={themeToStyle(theme)}>
        {children}
      </div>
    </>
  );
}
