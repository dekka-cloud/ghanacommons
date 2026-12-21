import type { Metadata } from "next";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Ghana Commons has no accounts, no cookies and no analytics. This page says what little the site and its host do record.",
  alternates: { canonical: "/privacy/" },
};

export default function Privacy() {
  return (
    <>
      <header className="wrap page-head">
        <h1 className="t-title">Privacy</h1>
        <p className="t-lede">Ghana Commons has no accounts, no cookies, no advertising and no analytics. This page says what the site keeps in your browser and what its server records. It was last changed on 21 December 2026.</p>
      </header>
      <div className="wrap legal">
        <h2>What stays in your browser</h2>
        <p>The site remembers a few choices by saving them in your own browser. They are never sent to us.</p>
        <ul>
          <li>Whether you chose the light or the dark theme.</li>
          <li>For each book you open in the reader: your place in it, your bookmark, the passages you highlighted and the text size you chose.</li>
        </ul>
        <p>You can remove them at any time by clearing this site&apos;s data in your browser&apos;s settings. Search works on a file your browser downloads, so what you type into it never leaves your device. The rhythms are made in your browser and the site never asks for your microphone, camera or location.</p>

        <h2>What the server records</h2>
        <p>The site is served by Dekka. Like any web server, it writes a line in a log for each request, holding the address the request came from (your IP address), the time, the page asked for, the page you came from if your browser sends it, and the name of your browser. We use these logs to keep the site running and to stop abuse. We do not use them to build a profile of anyone, we do not sell them, and we share them only if the law requires it.</p>

        <h2>What other sites receive</h2>
        <p>The fonts, pictures and data all come from our own server. There are two exceptions. When a page of a book in the reader has a plate or a figure, that picture is loaded from the Internet Archive. And when you press play on a recording, the sound or film comes from the archive that holds it, which the record names. Nothing is fetched from that archive until you press play. In both cases the other site receives your request as any site you visit would.</p>
        <p>Records link to museums, archives and other sites. Once you follow a link, that site&apos;s own privacy policy applies.</p>

        <h2>People named in the library</h2>
        <p>The records are about peoples, places, festivals, objects and books. They name authors, photographers and other people where a source has to be credited, and they hold no private information about anyone. If you are named here and something about you is wrong, or you want a credit changed or removed, tell us and we will fix it.</p>

        <h2>Writing to us</h2>
        <p>
          If you write to{" "}
          <a className="link" href={`mailto:${SITE.email}`}>
            {SITE.email}
          </a>
          , we keep your message and your address so that we can reply and act on what you sent. We do not add you to a mailing list, and we credit you by name on a record only if you ask us to.
        </p>

        <h2>Your rights</h2>
        <p>Ghana&apos;s Data Protection Act, 2012 (Act 843) and laws like it elsewhere let you ask what personal data an organisation holds about you and have it corrected or deleted. To ask, or to raise anything else on this page, write to the same address.</p>

        <h2>Changes</h2>
        <p>If the site starts to record anything more, this page will say so before it does. The history of the page is kept in the public repository.</p>
      </div>
    </>
  );
}
