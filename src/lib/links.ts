import { allEntries, directory, naming, writings, type UnifiedEntry } from "./data";
import type { Relation } from "./schema";
import { PLACE_TYPES, schemaType } from "./structured";
import { hrefFor, SITE } from "./site";
import type { Predicate } from "./vocab";

/**
 * Every link between records, each with a predicate. A record's own relations come first and keep the predicate
 * written there; relatedIds, peopleIds and regionIds are then read with the predicate their meaning gives, so a
 * link already stated in relations is not stated twice.
 *
 *   relations     the predicate written there
 *   relatedIds    related
 *   regionIds     locatedIn for a place, spatial for anything else
 *   peopleIds     memberOf for a person, about for a book, practisedBy for anything else
 */
export type EdgeKind = "relations" | "related" | "people" | "region";
export type Edge = [from: string, to: string, kind: EdgeKind, predicate: Predicate];

type Linkable = { id: string; type: string; collection?: string; relations: Relation[]; relatedIds: string[]; peopleIds: string[]; regionIds: string[] };

/** The schema.org type of a book, journal or essay on the reading list. */
const WRITING_TYPES: Record<string, string> = { Book: "Book", Journal: "Periodical", Essay: "Article", Play: "Book", Cookbook: "Book" };

/** Every record that can be linked to: the entries with pages, the reading list and the names. */
export function linkables(): Linkable[] {
  const rel = (raw: unknown) => ((raw as { relations?: Relation[] }).relations ?? []) as Relation[];
  return [
    ...allEntries.map((e: UnifiedEntry) => ({ id: e.id, type: schemaType(e), relations: e.relations, relatedIds: e.relatedIds, peopleIds: e.peopleIds, regionIds: e.regionIds })),
    ...writings.map((w) => ({ id: w.id, type: WRITING_TYPES[w.kind] ?? "CreativeWork", collection: "reading", relations: rel(w), relatedIds: w.relatedIds ?? [], peopleIds: w.peopleIds ?? [], regionIds: w.regionIds ?? [] })),
    ...naming.map((n) => ({ id: n.id, type: "DefinedTerm", relations: rel(n), relatedIds: [], peopleIds: n.peopleId ? [n.peopleId] : [], regionIds: [] })),
    ...directory.map((d) => ({ id: d.id, type: "WebSite", relations: rel(d), relatedIds: [], peopleIds: [], regionIds: [] })),
  ];
}

export function edgesOf(n: Linkable, exists: (id: string) => boolean): Edge[] {
  const out: Edge[] = [];
  const seen = new Set<string>();
  const push = (to: string, kind: EdgeKind, predicate: Predicate) => {
    if (to === n.id || seen.has(to) || !exists(to)) return;
    seen.add(to);
    out.push([n.id, to, kind, predicate]);
  };
  for (const r of n.relations) push(r.target, "relations", r.predicate);
  for (const x of n.relatedIds) push(x, "related", "related");
  const person = n.type === "Person";
  const book = n.collection === "reading";
  for (const x of n.peopleIds) push(x, "people", person ? "memberOf" : book ? "about" : "practisedBy");
  const place = PLACE_TYPES.has(n.type);
  for (const x of n.regionIds) push(x, "region", place ? "locatedIn" : "spatial");
  return out;
}

let cache: { edges: Edge[]; out: Map<string, Edge[]>; back: Map<string, Edge[]>; types: Map<string, string> } | null = null;
/** Every edge in the library, with indexes by source and by target. Records are fixed at build time, so it is worked out once. */
export function libraryEdges() {
  if (cache) return cache;
  const nodes = linkables();
  const ids = new Set(nodes.map((n) => n.id));
  const edges = nodes.flatMap((n) => edgesOf(n, (id) => ids.has(id)));
  const out = new Map<string, Edge[]>();
  const back = new Map<string, Edge[]>();
  for (const e of edges) {
    if (!out.has(e[0])) out.set(e[0], []);
    if (!back.has(e[1])) back.set(e[1], []);
    out.get(e[0])!.push(e);
    back.get(e[1])!.push(e);
  }
  cache = { edges, out, back, types: new Map(nodes.map((n) => [n.id, n.type])) };
  return cache;
}

/** The address of a record's page, which is also its identifier in the linked data. */
export function pageUrl(id: string): string {
  const href = hrefFor(id);
  return `${SITE.url}${href.includes("#") ? href.replace("#", "/#") : `${href}/`}`;
}
