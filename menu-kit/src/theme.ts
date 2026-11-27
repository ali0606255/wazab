import type { CSSProperties } from "react";

import type { MenuTheme, RadiusPreset } from "./types";

/*
 * Theme values arrive from business owners, so they are untrusted: they end up inside
 * CSS custom properties and a <style> tag. Every value is validated here and replaced by
 * a safe default when it does not pass — a bad theme degrades, it never injects.
 */

const HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FONT_TOKEN = /^(?:"[\w .-]{1,60}"|'[\w .-]{1,60}'|[\w -]{1,60}|var\(--[a-z0-9-]{1,40}\))$/i;
const SAFE_URL = /^(?:https:\/\/|\/(?!\/))[^\s"'()<>\\]{1,2000}$/;
const FONT_SHEET = /^https:\/\/fonts\.googleapis\.com\/css2?\?[^\s"'<>\\]{1,2000}$/;

export const DEFAULT_THEME: Required<Pick<MenuTheme, "colors">> & MenuTheme = {
  colors: { ground: "#f7f3ec", surface: "#ffffff", ink: "#1c1c1c", accent: "#2f6f4f" },
  fonts: {
    display: 'Georgia, "Times New Roman", serif',
    body: '"Helvetica Neue", Helvetica, Arial, sans-serif',
    arabic: '"Segoe UI", Tahoma, sans-serif',
  },
  radius: "soft",
  pattern: null,
};

const RADIUS: Record<RadiusPreset, { card: string; thumb: string; pill: string }> = {
  sharp: { card: "4px", thumb: "2px", pill: "4px" },
  soft: { card: "16px", thumb: "12px", pill: "9999px" },
  round: { card: "28px", thumb: "20px", pill: "9999px" },
};

export function safeColor(value: unknown, fallback: string): string {
  return typeof value === "string" && HEX.test(value.trim()) ? value.trim() : fallback;
}

export function safeUrl(value: unknown): string | undefined {
  return typeof value === "string" && SAFE_URL.test(value) ? value : undefined;
}

function safeFontStack(value: unknown, fallback: string): string {
  if (typeof value !== "string" || value.length > 240) return fallback;
  const tokens = value.split(",").map((token) => token.trim());
  return tokens.length > 0 && tokens.every((token) => FONT_TOKEN.test(token)) ? value : fallback;
}

export function safeFontSheet(value: unknown): string | undefined {
  return typeof value === "string" && FONT_SHEET.test(value) ? value : undefined;
}

/** Relative luminance per WCAG 2.x, from a #rgb / #rrggbb colour. */
function luminance(hex: string): number {
  const full =
    hex.length <= 5
      ? hex
          .slice(1, 4)
          .split("")
          .map((c) => c + c)
          .join("")
      : hex.slice(1, 7);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const channel = parseInt(full.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Black or white, whichever reads better on `background`. */
export function readableOn(background: string): string {
  return contrastRatio(background, "#ffffff") >= contrastRatio(background, "#111111")
    ? "#ffffff"
    : "#111111";
}

export interface ThemeWarning {
  pair: string;
  ratio: number;
  required: number;
}

/**
 * WCAG AA checks for the colour pairs the menu actually uses. The owner app should run
 * the same rule (ratio >= 4.5 for text) before letting a theme be published.
 */
export function checkThemeContrast(theme: MenuTheme): ThemeWarning[] {
  const c = resolveColors(theme);
  const pairs: [string, string, string][] = [
    ["ink on surface", c.ink, c.surface],
    ["ink on ground", c.ink, c.ground],
    ["onAccent on accent", c.onAccent, c.accent],
    ["footerFg on footerBg", c.footerFg, c.footerBg],
  ];
  return pairs
    .map(([pair, fg, bg]) => ({ pair, ratio: contrastRatio(fg, bg), required: 4.5 }))
    .filter((result) => result.ratio < result.required);
}

function resolveColors(theme: MenuTheme) {
  const d = DEFAULT_THEME.colors;
  const ground = safeColor(theme.colors?.ground, d.ground);
  const surface = safeColor(theme.colors?.surface, d.surface);
  const ink = safeColor(theme.colors?.ink, d.ink);
  const accent = safeColor(theme.colors?.accent, d.accent);
  return {
    ground,
    surface,
    ink,
    accent,
    onAccent: safeColor(theme.colors?.onAccent, readableOn(accent)),
    footerBg: safeColor(theme.colors?.footerBg, ink),
    footerFg: safeColor(theme.colors?.footerFg, surface),
  };
}

/** The page background colour, for the host to paint behind the overscroll area. */
export function themeGround(theme: MenuTheme): string {
  return resolveColors(theme).ground;
}

/** CSS custom properties for one business's theme. Spread onto the scope element. */
export function themeToStyle(theme: MenuTheme): CSSProperties {
  const c = resolveColors(theme);
  const radius = RADIUS[theme.radius ?? "soft"] ?? RADIUS.soft;
  const f = DEFAULT_THEME.fonts!;
  const patternUrl = safeUrl(theme.pattern?.url);
  const patternSize = Math.min(Math.max(Number(theme.pattern?.size) || 140, 40), 400);

  const vars: Record<string, string> = {
    "--mk-ground": c.ground,
    "--mk-surface": c.surface,
    "--mk-ink": c.ink,
    "--mk-accent": c.accent,
    "--mk-on-accent": c.onAccent,
    "--mk-footer-bg": c.footerBg,
    "--mk-footer-fg": c.footerFg,
    "--mk-radius-card": radius.card,
    "--mk-radius-thumb": radius.thumb,
    "--mk-radius-pill": radius.pill,
    "--mk-font-display": safeFontStack(theme.fonts?.display, f.display!),
    "--mk-font-body": safeFontStack(theme.fonts?.body, f.body!),
    "--mk-font-arabic": safeFontStack(theme.fonts?.arabic, f.arabic!),
    "--mk-pattern": patternUrl ? `url("${patternUrl}")` : "none",
    "--mk-pattern-size": `${patternSize}px`,
  };
  return vars as CSSProperties;
}
