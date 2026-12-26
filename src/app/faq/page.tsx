import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/parts";
import { recordings, stories, writings } from "@/lib/data";
import { collections, SITE, totalRecords } from "@/lib/site";
import { playsHere } from "@/lib/tales";
import readable from "../../../data/readable-books.json";

export const metadata: Metadata = {
  title: "Questions and answers",
  description: "What Ghana Commons is, who made it, where its records come from, and what you may do with them.",
  alternates: { canonical: "/faq/" },
};

type Item = { q: string; a: string[]; link?: { href: string; label: string } };

const titles = collections.map((c) => c.title.toLowerCase());
const count = totalRecords.toLocaleString("en-GB");

const ITEMS: Item[] = [
  {
    q: "What is Ghana Commons?",
    a: [`Ghana Commons is an open library of Ghanaian culture and heritage. It holds ${count} records in ${collections.length} collections, which are ${titles.slice(0, -1).join(", ")} and ${titles[titles.length - 1]}. Every record names its sources and links to the records it is related to.`],
  },
  {
    q: "Who made it, and why?",
    a: ["Dekka put the library together while studying what personal data looks like in Ghana. The study took us to many open sources of Ghanaian data, and there was no single place that gathered them. Ghana Commons is that place, so that people who build for Ghana can better understand the people they are building for."],
  },
  {
    q: "Is it free, and can I use it in something I sell?",
    a: ["Yes to both. Reading needs no account and costs nothing. The text and the data are under CC BY-SA 4.0, which allows commercial use as long as you credit Ghana Commons and share what you make from them under the same licence.", "Photographs, symbol drawings and books keep the terms of their own sources, which are named beside each one."],
    link: { href: "/terms", label: "Read the terms of use" },
  },
  {
    q: "Where do the records come from?",
    a: ["Each record lists the books, museum catalogues, archives and websites it was written from, and you can follow all of them from the record's page. The object photographs come from museums that publish them openly, among them the Minneapolis Institute of Art, the Metropolitan Museum of Art, the Cleveland Museum of Art and the Rijksmuseum. The photographs of places come from Wikimedia Commons and the books in the reader come from the Internet Archive."],
  },
  {
    q: "How is a record put together, and is it checked?",
    a: ["Each record is written from the sources listed on it, and every fact in it is matched to at least one of those sources. No historian or other expert reviews a record before it goes in, so a record is only as good as its sources, and for anything that matters you should read them too."],
  },
  {
    q: "Does it cover all of Ghana?",
    a: ["It has records from all sixteen regions, but some peoples have many more records than others, because more has been published openly about them. Records for the peoples and towns that are thin here are the most useful thing you can send."],
  },
  {
    q: "What if a record is wrong?",
    a: [`Spellings, dates and meanings differ from one town or family to the next, and a record gives the version its sources give. If you know better, write to ${SITE.email} and tell us which record it is, what should change and where you learned it. We will correct it.`],
    link: { href: `mailto:${SITE.email}?subject=${encodeURIComponent("A correction for Ghana Commons")}`, label: `Write to ${SITE.email}` },
  },
  {
    q: "Can I add something that is missing?",
    a: [`Yes. Send what you have to ${SITE.email}, whether it is a festival, a proverb, a name, a place or a book, and say where it comes from, which can be a book, a museum, a website or what your own family has always said. We will write it up and add it.`],
    link: { href: `mailto:${SITE.email}?subject=${encodeURIComponent("Something to add to Ghana Commons")}`, label: `Write to ${SITE.email}` },
  },
  {
    q: "Can I read the books here?",
    a: [`The reading list has ${writings.length} books, and ${readable.length} of them open in the reader on this site, where you can turn the pages, highlight passages and keep a bookmark. Their text was read by machine from Internet Archive scans, so you will meet a wrong letter now and then, and every page links back to its scan.`],
    link: { href: "/reading", label: "Go to the reading list" },
  },
  ...(stories.length
    ? [
        {
          q: "Can I read the stories here?",
          a: [`${stories.filter((t) => t.text).length} of the ${stories.length} stories are here in full, because the books they were printed in are out of copyright. The others are told in summary, with the book and the pages to find them in.`],
          link: { href: "/stories", label: "Go to the stories" },
        },
      ]
    : []),
  ...(recordings.length
    ? [
        {
          q: "Can I play the recordings here?",
          a: [`${recordings.filter(playsHere).length} of the ${recordings.length} recordings play on their own page, from the file or the player of the archive that holds them, and the others open at the archive. Every record names the holder and the licence, and the recordings stay theirs.`],
          link: { href: "/recordings", label: "Go to the recordings" },
        },
      ]
    : []),
  {
    q: "Why does the sentence on the home page change?",
    a: ["It is written from the calendar. It gives the names for children born on that day of the week, a festival kept in the current month and a rhythm to play, and it changes at midnight, so everyone who visits on the same day reads the same sentence."],
  },
  {
    q: "Does the site track me?",
    a: ["No. There are no accounts, no cookies and no analytics. Your theme and your marks in the reader are saved in your own browser and stay there."],
    link: { href: "/privacy", label: "Read the privacy page" },
  },
  {
    q: "How do I cite a record?",
    a: ["Give the title of the record, the name Ghana Commons, the address of the record's page and the date you read it. The sources listed on the record are the better citation for the facts themselves."],
  },
  {
    q: "How do I get the data?",
    a: [`Every collection is a JSON file under ${SITE.url.replace("https://", "")}/api/v1, and all.json holds the whole library in one file. There is no key and no rate limit, and the files can be fetched from a page on any other site.`],
    link: { href: "/developers", label: "See the page for developers" },
  },
  {
    q: "Can search engines and AI assistants use it?",
    a: ["Yes. The robots.txt file lets search engines and AI crawlers read every page, llms.txt describes the library for language models, and each record page carries structured data. An assistant that quotes a record should credit Ghana Commons, as the licence asks of anyone."],
  },
];

export default function Faq() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: ITEMS.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a.join(" ") } })),
        }}
      />
      <header className="wrap page-head">
        <h1 className="t-title">Questions and answers</h1>
        <p className="t-lede">What the library is, where its records come from and what you may do with them.</p>
      </header>
      <div className="wrap faq">
        {ITEMS.map((item) => (
          <details key={item.q}>
            <summary>
              <h2>{item.q}</h2>
            </summary>
            <div className="ans">
              {item.a.map((p) => (
                <p key={p}>{p}</p>
              ))}
              {item.link ? (
                <p>
                  {item.link.href.startsWith("/") ? (
                    <Link className="link" href={item.link.href}>
                      {item.link.label}
                    </Link>
                  ) : (
                    <a className="link" href={item.link.href} rel="noreferrer">
                      {item.link.label}
                    </a>
                  )}
                </p>
              ) : null}
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
