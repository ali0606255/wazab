interface LogoProps {
  src: string;
  height: number;
  className?: string;
}

/** A tenant-supplied logo image. Decorative: the name next to it already labels the link. */
export function Logo({ src, height, className }: LogoProps) {
  return (
    // A plain <img>: the URL is tenant-supplied, so it cannot go through next/image's
    // allow-list, and logos are tiny. Width follows the artwork's own ratio.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" height={height} style={{ height, width: "auto" }} className={className} />
  );
}
