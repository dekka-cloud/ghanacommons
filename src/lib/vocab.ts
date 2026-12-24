/**
 * The linked-data vocabulary of the library: the external identifiers a record may carry, and the predicates
 * a link between two records may have. Contributors write plain keys; the build turns them into IRIs from
 * schema.org, Dublin Core, SKOS and CIDOC-CRM.
 */

export const NS = {
  schema: "https://schema.org/",
  dcterms: "http://purl.org/dc/terms/",
  skos: "http://www.w3.org/2004/02/skos/core#",
  crm: "http://www.cidoc-crm.org/cidoc-crm/",
  rdf: "http://www.w3.org/1999/02/22-rdf-syntax-ns#",
} as const;

/**
 * Every predicate a link can have. related and spatial are never written by hand: the build gives them to the
 * links relatedIds and regionIds already make. locatedIn, practisedBy, memberOf and about are also given by the
 * build to regionIds and peopleIds, and may be written in relations too, like every predicate after them.
 */
export const PREDICATES = {
  related: { iri: `${NS.dcterms}relation`, curie: "dcterms:relation", about: "Linked through relatedIds, with no more said about how." },
  spatial: { iri: `${NS.dcterms}spatial`, curie: "dcterms:spatial", about: "A region the record belongs to, from regionIds." },
  locatedIn: { iri: `${NS.schema}containedInPlace`, curie: "schema:containedInPlace", about: "A place inside another place. regionIds on a place are read this way." },
  practisedBy: { iri: `${NS.crm}P14_carried_out_by`, curie: "crm:P14_carried_out_by", about: "The people a custom, craft, dance, dish, name, story or recording belongs to. peopleIds are read this way unless the record is a person or a book." },
  memberOf: { iri: `${NS.schema}memberOf`, curie: "schema:memberOf", about: "The people a person belongs to. peopleIds on a person are read this way." },
  partOf: { iri: `${NS.dcterms}isPartOf`, curie: "dcterms:isPartOf", about: "A part of something larger, such as an office of a kingdom." },
  hasPart: { iri: `${NS.dcterms}hasPart`, curie: "dcterms:hasPart", about: "The other way round from partOf." },
  derivedFrom: { iri: `${NS.schema}isBasedOn`, curie: "schema:isBasedOn", about: "Grew out of or was made from another thing, such as a genre from an older one." },
  influencedBy: { iri: `${NS.crm}P15_was_influenced_by`, curie: "crm:P15_was_influenced_by", about: "Shaped by another thing without coming from it." },
  originatedIn: { iri: `${NS.schema}locationCreated`, curie: "schema:locationCreated", about: "The place a thing began." },
  performedBy: { iri: `${NS.schema}performer`, curie: "schema:performer", about: "Who plays, sings or dances a work or a genre." },
  foundedBy: { iri: `${NS.schema}founder`, curie: "schema:founder", about: "Who founded a school, kingdom, band or paper." },
  about: { iri: `${NS.schema}about`, curie: "schema:about", about: "What a book, film, recording or story is about." },
  broader: { iri: `${NS.skos}broader`, curie: "skos:broader", about: "A wider kind, as hiplife is to Asakaa." },
  sameAs: { iri: `${NS.schema}sameAs`, curie: "schema:sameAs", about: "Two records in the library describe the same thing." },
} as const;

export type Predicate = keyof typeof PREDICATES;
export const PREDICATE_KEYS = Object.keys(PREDICATES) as [Predicate, ...Predicate[]];
/** The predicates only the build gives. A record's relations use the others. */
export const INFERRED: Predicate[] = ["related", "spatial"];

/** The external identifiers a record may carry, with the pattern each must match and the IRI it stands for. */
export const EXTERNAL_IDS = {
  wikidata: { pattern: /^Q[1-9]\d*$/, iri: (v: string) => `http://www.wikidata.org/entity/${v}`, page: (v: string) => `https://www.wikidata.org/wiki/${v}`, curie: "schema:sameAs" },
  iso639_3: { pattern: /^[a-z]{3}$/, iri: (v: string) => `http://lexvo.org/id/iso639-3/${v}`, page: (v: string) => `https://iso639-3.sil.org/code/${v}`, curie: "schema:sameAs" },
  glottolog: { pattern: /^[a-z0-9]{4}\d{4}$/, iri: (v: string) => `https://glottolog.org/resource/languoid/id/${v}`, page: (v: string) => `https://glottolog.org/resource/languoid/id/${v}`, curie: "schema:sameAs" },
  geonames: { pattern: /^[1-9]\d*$/, iri: (v: string) => `https://sws.geonames.org/${v}/`, page: (v: string) => `https://www.geonames.org/${v}`, curie: "schema:sameAs" },
  aat: { pattern: /^300\d{6}$/, iri: (v: string) => `http://vocab.getty.edu/aat/${v}`, page: (v: string) => `http://vocab.getty.edu/page/aat/${v}`, curie: "skos:exactMatch" },
  musicbrainz: {
    pattern: /^(artist|release-group)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    iri: (v: string) => `https://musicbrainz.org/${v}`,
    page: (v: string) => `https://musicbrainz.org/${v}`,
    curie: "schema:sameAs",
  },
} as const;
export type ExternalIdKey = keyof typeof EXTERNAL_IDS;
export type ExternalIds = Partial<Record<ExternalIdKey, string>>;

/** The IRIs a record's external identifiers stand for, in a fixed order. */
export function externalIris(ids: ExternalIds | undefined, use: "iri" | "page" = "iri"): string[] {
  if (!ids) return [];
  return (Object.keys(EXTERNAL_IDS) as ExternalIdKey[]).filter((k) => ids[k]).map((k) => EXTERNAL_IDS[k][use](ids[k]!));
}
