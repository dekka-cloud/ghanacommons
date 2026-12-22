/** Photographs are kept in the library's bucket and served from media.ghanacommons.org. The symbol drawings are made at build time and stay on the site. */
export const MEDIA_URL = "https://media.ghanacommons.org";
export const photo = (src: string) => (src.startsWith("/img/") && !src.startsWith("/img/symbols/") ? MEDIA_URL + src : src);
