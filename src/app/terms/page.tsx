import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "What you may do with the text, data, pictures and code of Ghana Commons, and what the library does not promise.",
  alternates: { canonical: "/terms/" },
};

export default function Terms() {
  return (
    <>
      <header className="wrap page-head">
        <h1 className="t-title">Terms of use</h1>
        <p className="t-lede">Ghana Commons is published by Dekka and is free to read. These terms say what you may do with what you find here. They were last changed on 21 December 2026.</p>
      </header>
      <div className="wrap legal">
        <h2>Using the text and the data</h2>
        <p>
          The text written for Ghana Commons and its datasets are under the{" "}
          <a className="link" href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noreferrer">
            Creative Commons Attribution-ShareAlike 4.0 licence
          </a>
          . You may copy them, change them and build on them, for money or not, as long as you credit Ghana Commons with a link to the page you used and share what you make from them under the same licence.
        </p>
        <p>
          The same records are published as JSON files, described on the <Link className="link" href="/developers">page for developers</Link>. They need no key and have no rate limit. Please keep your own copy of a file if you need it often, so that the library stays quick for everyone.
        </p>

        <h2>Pictures, drawings, recordings and books</h2>
        <p>Not everything here is ours to license, and those things keep the terms of the place they came from. Each one names its source and its licence where it is shown.</p>
        <ul>
          <li>Photographs keep the licence of the museum or photographer, which is public domain, CC0, CC BY or CC BY-SA. If you reuse one, credit it as its licence asks.</li>
          <li>Recordings stay with the archives that hold them. A record links to the recording, plays it from the holder&apos;s own file or player where that is allowed, and states the licence the holder gives. Our licence covers our description of a recording and never the recording.</li>
          <li>A story given in full comes from a book whose copyright has run out, and its page says why it is free to use. A story given in summary is in our words, and the book it comes from is still in copyright.</li>
          <li>
            The drawings of Ewe, Ga and Dagomba symbols come from{" "}
            <a className="link" href="https://ghanaiansymbols.org" rel="noreferrer">
              Ghanaian Symbols
            </a>
            , whose terms allow download and use but are not an open licence. Check those terms before you reuse a drawing.
          </li>
          <li>The books that open in the reader are out of copyright. Their text was read by machine from Internet Archive scans, so it has mistakes the printed page does not.</li>
          <li>
            The code of the site is under the MIT License, and it is on{" "}
            <a className="link" href={SITE.repo} rel="noreferrer">
              GitHub
            </a>
            .
          </li>
        </ul>
        <p>Symbols, cloth patterns, proverbs and rhythms are folklore, and in Ghana the commercial use of folklore may need the permission of the National Folklore Board under the Copyright Act, 2005 (Act 690). A Creative Commons licence on our description of a symbol does not give that permission.</p>

        <h2>What the library does not promise</h2>
        <p>The records are put together from the sources named on each page. Spellings, dates and meanings differ from one town or family to the next, and a record gives the version its sources give. It can be wrong or incomplete, and it is not the last word on anyone&apos;s tradition. The elders, families and institutions that keep a tradition are its authority.</p>
        <p>The sounds on the rhythm pages are made in your browser and stand in for the real instruments. Festival dates move from year to year, so check with the organisers before you travel.</p>
        <p>The site is offered as it is, with no warranty of any kind. As far as the law allows, Dekka is not liable for loss that comes from relying on it.</p>

        <h2>Corrections and removal</h2>
        <p>
          If a record is wrong, if it shows something that should not be public, or if you hold the rights in a picture and it is used here against its terms, write to{" "}
          <a className="link" href={`mailto:${SITE.email}`}>
            {SITE.email}
          </a>
          . We will correct the record or take the material down.
        </p>

        <h2>Other sites</h2>
        <p>Records link to museums, archives, publishers and other sites that we do not run. Their own terms apply once you are there.</p>

        <h2>Changes</h2>
        <p>When these terms change, the new text is published on this page with its date, and the history of the page is kept in the public repository.</p>
      </div>
    </>
  );
}
