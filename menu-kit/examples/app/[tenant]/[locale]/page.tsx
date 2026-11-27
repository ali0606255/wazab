import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LOCALES, MenuPage, type Locale } from "../../../../src";
import { buildMenuMetadata } from "../../../../src/next";
import { listTenantSlugs, loadTenant } from "../../../source";

type Params = Promise<{ tenant: string; locale: string }>;

const SITE_URL = "https://menus.example.com";

const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);

// With Supabase this returns [] (see listTenantSlugs): no menu is built ahead of time. Each
// one is generated on its first visit and refreshed afterwards, so a new business needs no
// rebuild. Next.js requires the empty array (not a partial list) for that behaviour.
export async function generateStaticParams() {
  const slugs = await listTenantSlugs();
  return slugs.flatMap((tenant) => LOCALES.map((locale) => ({ tenant, locale })));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { tenant, locale } = await params;
  const data = await loadTenant(tenant);
  if (!data || !isLocale(locale) || !data.locales.includes(locale)) return {};

  return buildMenuMetadata({ data, locale, siteUrl: SITE_URL, basePath: `/${tenant}` });
}

export default async function TenantMenuPage({ params }: { params: Params }) {
  const { tenant, locale } = await params;
  const data = await loadTenant(tenant);
  if (!data || !isLocale(locale) || !data.locales.includes(locale)) notFound();

  return (
    <MenuPage
      data={data}
      locale={locale}
      localeHref={(l) => `/${tenant}/${l}`}
      pageUrl={`${SITE_URL}/${tenant}/${locale}`}
    />
  );
}
