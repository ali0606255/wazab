"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { Labels } from "../i18n";

interface ItemImageProps {
  src: string;
  name: string;
  labels: Labels;
}

/**
 * The thumbnail on a menu card. Tapping it opens the same photo full-size in a
 * lightweight overlay: the thumbnail stays small enough to sit next to the item text,
 * but a customer who wants a closer look gets one without leaving the page.
 */
export function ItemImage({ src, name, labels }: ItemImageProps) {
  const [open, setOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Every way of closing (button, backdrop, Escape) goes through here, so focus always
  // returns to the thumbnail that opened the overlay and a keyboard user keeps their place.
  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;

    closeButtonRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={labels.enlargeImage}
        className="rounded-mk-thumb size-28 shrink-0 overflow-hidden outline-offset-2 sm:size-36"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- tenant-supplied URL */}
        <img
          src={src}
          alt=""
          width={288}
          height={288}
          loading="lazy"
          decoding="async"
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={name}
          className="bg-mk-ink/80 fixed inset-0 z-50 flex items-center justify-center p-6 backdrop-blur-sm"
          onClick={close}
        >
          <figure className="relative max-h-full max-w-full" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element -- tenant-supplied URL */}
            <img
              src={src}
              alt={name}
              className="rounded-mk-card max-h-[80vh] w-auto max-w-full object-contain shadow-2xl"
            />
            <figcaption className="text-mk-surface mt-3 text-center font-medium">{name}</figcaption>
          </figure>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={close}
            aria-label={labels.closeImage}
            className="bg-mk-surface text-mk-ink absolute end-5 top-5 flex size-11 items-center justify-center rounded-full text-xl leading-none shadow-lg"
          >
            ×
          </button>
        </div>
      ) : null}
    </>
  );
}
