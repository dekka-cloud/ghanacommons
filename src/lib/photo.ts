/** Photographs are kept in the library's bucket and served from media.ghanacommons.org. The symbol drawings are made at build time and stay on the site. */
export const MEDIA_URL = "https://media.ghanacommons.org";
export const photo = (src: string) => (src.startsWith("/img/") && !src.startsWith("/img/symbols/") ? MEDIA_URL + src : src);

/** The widths of the smaller copies kept beside each photograph in the bucket (see scripts/build-thumbs.ts). */
export const WIDTHS = [480, 960] as const;

/**
 * The srcset for a photograph from the bucket, so that a phone or a small tile downloads a smaller copy. Anything
 * else (a symbol, a scan from another site) gets no srcset and loads as it is.
 */
export function srcSet(src: string, width?: number): string | undefined {
  if (!src.startsWith(MEDIA_URL + "/img/") || !src.endsWith(".webp")) return undefined;
  const full = width ?? 1280;
  const smaller = WIDTHS.filter((w) => w < full).map((w) => `${src.replace(/\.webp$/, `.w${w}.webp`)} ${w}w`);
  return [...smaller, `${src} ${full}w`].join(", ");
}

/** The smallest copy, for thumbnails a few dozen pixels wide. */
export const thumb = (src: string) => (srcSet(src) ? src.replace(/\.webp$/, `.w${WIDTHS[0]}.webp`) : src);
