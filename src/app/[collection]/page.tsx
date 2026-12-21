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
  return c ? { title: c.title, description: c.blurb, ...shareCard(c.key, c.title, c.blurb, `/${c.key}/`) } : {};
}

export default async function CollectionPage({ params }: { params: Promise<{ collection: string }> }) {
  const c = getCollection((await params).collection);
  if (!c) notFound();
  return <CollectionBody k={c.key} />;
}
