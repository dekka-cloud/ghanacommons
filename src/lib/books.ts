import readable from "../../data/readable-books.json";
import unreadable from "../../data/unreadable-books.json";

/** A book whose text is kept on the site, in parts, for the reader. Written by scripts/fetch-books.ts. */
export interface ReadableBook {
  id: string;
  /** The Internet Archive item the text was read from. */
  identifier: string;
  lang: string;
  edition?: string;
  chars: number;
  leaves: number;
  parts: Array<{ file: string; title: string | null; chars: number; firstLeaf: number }>;
}

export const readableBooks = readable as unknown as ReadableBook[];

export const readableFor = (id: string): ReadableBook | undefined => readableBooks.find((b) => b.id === id);

/** Why a book with a scan at the Internet Archive does not open in the reader, in a sentence, when that is known. */
export const whyNotHere = (id: string): string | undefined => (unreadable as Array<{ id: string; reason: string }>).find((b) => b.id === id)?.reason;
