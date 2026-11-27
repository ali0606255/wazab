import type { ReactNode } from "react";

import type { Labels } from "../i18n";

import { Logo } from "./Logo";

interface FooterProps {
  name: string;
  tagline?: string;
  address?: string;
  hours?: string;
  phone?: string;
  instagram?: string;
  mapsUrl?: string;
  logo?: { full?: string; onDark?: string };
  labels: Labels;
  /** Anything the host wants under the details, e.g. its own "site by" credit. */
  extra?: ReactNode;
}

export function Footer({
  name,
  tagline,
  address,
  hours,
  phone,
  instagram,
  mapsUrl,
  logo,
  labels,
  extra,
}: FooterProps) {
  const year = new Date().getFullYear();
  const lockup = logo?.onDark ?? logo?.full;
  const details = [address, hours].filter((value): value is string => Boolean(value));
  const links = [
    phone ? { href: `tel:${phone.replace(/[^\d+]/g, "")}`, label: phone } : null,
    instagram ? { href: instagram, label: "Instagram" } : null,
    mapsUrl ? { href: mapsUrl, label: "Maps" } : null,
  ].filter((link): link is { href: string; label: string } => link !== null);

  return (
    <footer className="bg-mk-footer-bg text-mk-footer-fg mt-20">
      <div className="mx-auto max-w-3xl px-4 py-14">
        {lockup ? (
          <Logo src={lockup} height={92} />
        ) : (
          <p className="mk-display text-mk-h2">{name}</p>
        )}

        {tagline ? <p className="mk-display text-mk-h3 mt-6">{tagline}</p> : null}

        {details.length > 0 ? (
          <dl className="text-mk-caption mt-8 grid gap-x-8 gap-y-3 opacity-70 sm:grid-cols-2">
            {details.map((value) => (
              <div key={value}>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {links.length > 0 ? (
          <ul className="text-mk-caption mt-6 flex flex-wrap gap-x-6">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  {...(link.href.startsWith("http")
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        ) : null}

        {extra}

        <p className="text-mk-caption mt-10 opacity-45">
          © {year} {name} — {labels.rights}
        </p>
      </div>
    </footer>
  );
}
