import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { JsonLd } from "@/components/parts";
import { SmoothScroll } from "@/components/SmoothScroll";
import { collections, shareCard, SITE } from "@/lib/site";
import { festivalClauses, orderedRhythms } from "@/lib/view";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Ghana Commons", template: "%s, Ghana Commons" },
  description: SITE.description,
  ...shareCard("home", "Ghana Commons", SITE.description, "/"),
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

/** Runs before first paint: applies the dark theme if the visitor chose it, tells the home page what day it is, and shows the festival and the rhythm that belong to that date. */
const BOOT = `(function(){var r=document.documentElement,d=new Date();try{var t=localStorage.getItem("gc-theme");if(t==="dark"){r.classList.add("dark");var m=document.querySelector('meta[name="theme-color"]');if(m)m.content="#0b0b0c"}}catch(e){}r.dataset.day=d.getDay();r.dataset.month=d.getMonth();var c=${JSON.stringify(festivalClauses.map((l) => l.length))},f=d.getMonth()+"-"+(d.getDate()-1)%c[d.getMonth()],b=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)%${orderedRhythms.length},s=document.createElement("style");s.textContent='.v[data-fest="'+f+'"],.v[data-bell="'+b+'"]{display:inline}';document.head.appendChild(s)})()`;

// A short line for each collection in the menu: the first clause of its description.
const menu = collections.map((c) => ({ key: c.key, title: c.title, blurb: c.blurb }));

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
        <JsonLd
          data={{
            "@type": "WebSite",
            "@id": `${SITE.url}/#site`,
            url: SITE.url,
            name: SITE.name,
            description: SITE.description,
            inLanguage: "en",
            license: "https://creativecommons.org/licenses/by-sa/4.0/",
            about: { "@type": "Country", name: "Ghana" },
            publisher: { "@type": "Organization", name: "Dekka", url: "https://dekka.cloud" },
          }}
        />
        <link rel="preload" href="/fonts/onest-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <SmoothScroll />
        <a href="#main" className="skip">
          Skip to content
        </a>
        <Nav menu={menu} />
        <main id="main">{children}</main>
        <footer className="wrap">
          <div className="footer">
            <div className="about">
              <p className="t-h3" style={{ maxWidth: "20em" }}>
An open library of Ghanaian culture, free to read and to reuse.
              </p>
              <p className="t-small t-mute" style={{ marginTop: 20, maxWidth: "46ch" }}>
                <a className="link" href="https://dekka.cloud" rel="noreferrer">
                  Dekka
                </a>{" "}
                put this library together while studying what personal data looks like in Ghana, when the open data we needed was spread over many separate sources. It is for anyone who builds for Ghana and wants to know the people they are building for.
              </p>
              <p className="t-small t-mute" style={{ marginTop: 12, maxWidth: "46ch" }}>
                Text and data are CC BY-SA 4.0. Museum photographs are in the public domain or CC BY 4.0, and every picture carries its own credit.
              </p>
            </div>
            <div className="cols">
              <div style={{ gridColumn: "span 2" }}>
                <h2>Collections</h2>
                <ul style={{ gridTemplateColumns: "1fr 1fr", columnGap: 24 }}>
                  {collections.map((c) => (
                    <li key={c.key}>
                      <Link href={`/${c.key}`}>{c.title}</Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h2>Project</h2>
                <ul>
                  <li>
                    <Link href="/open-data">Open data</Link>
                  </li>
                  <li>
                    <a href={SITE.repo} rel="noreferrer">
                      <span className="ext">GitHub</span>
                    </a>
                  </li>
                  <li>
                    <a href={`${SITE.repo}/blob/main/CONTRIBUTING.md`} rel="noreferrer">
                      <span className="ext">Add a record</span>
                    </a>
                  </li>
                  <li>
                    <a href={`${SITE.repo}/issues/new`} rel="noreferrer">
                      <span className="ext">Report an error</span>
                    </a>
                  </li>
                  <li>
                    <Link href="/faq">Questions and answers</Link>
                  </li>
                  <li>
                    <Link href="/terms">Terms of use</Link>
                  </li>
                  <li>
                    <Link href="/privacy">Privacy</Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
