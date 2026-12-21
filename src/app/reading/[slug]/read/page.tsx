import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Reader } from "@/components/Reader";
import { readableBooks, readableFor } from "@/lib/books";
import { look } from "@/lib/cover";
import { writings } from "@/lib/data";
import { hrefFor, slugOf } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  // A static export needs at least one address here, so an empty shelf builds one that answers "not found".
  return readableBooks.length ? readableBooks.map((b) => ({ slug: slugOf(b.id) })) : [{ slug: "none" }];
}

type Params = Promise<{ slug: string }>;

const find = (slug: string) => writings.find((w) => slugOf(w.id) === slug);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const w = find((await params).slug);
  if (!w) return {};
  return { title: `Read ${w.title.split(":")[0]}`, description: `${w.title}, by ${w.author} (${w.year}), to read here page by page.`, alternates: { canonical: `/reading/${slugOf(w.id)}/read/` } };
}

export default async function ReadPage({ params }: { params: Params }) {
  const w = find((await params).slug);
  const text = w && readableFor(w.id);
  if (!w || !text) notFound();
  return <Reader book={{ id: w.id, title: w.title, author: w.author, year: w.year, href: hrefFor(w.id), identifier: text.identifier, lang: text.lang, hue: look(w.title).hue, edition: text.edition, chars: text.chars, parts: text.parts }} />;
}
