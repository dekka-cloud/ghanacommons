import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionBody } from "@/components/collections";
import { collections, getCollection, shareCard } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return collections.map((c) => ({ collection: c.key }));
}

export async function generateMetadata({ params }: { params: Promise<{ collection: string }> }): Promise<Metadata> {
  const c = getCollection((await params).collection);
  if (!c) return {};
  const card = shareCard(c.key, c.title, c.blurb, `/${c.key}/`);
  // The same records as JSON, named in the page's head for programs that read it.
  return { title: c.title, description: c.blurb, ...card, alternates: { ...card.alternates, types: { "application/json": `/api/v1/${c.api}.json` } } };
}

export default async function CollectionPage({ params }: { params: Promise<{ collection: string }> }) {
  const c = getCollection((await params).collection);
  if (!c) notFound();
  return <CollectionBody k={c.key} />;
}
