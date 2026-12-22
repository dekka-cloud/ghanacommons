import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { Footer } from "@/components/Footer";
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
        {/* Where programs find the data: the API catalog, its OpenAPI description and the guide for language models. */}
        <link rel="api-catalog" href="/.well-known/api-catalog" />
        <link rel="service-desc" type="application/vnd.oai.openapi+json" href="/openapi.json" />
        <link rel="alternate" type="text/plain" title="Ghana Commons for language models" href="/llms.txt" />
        <link rel="preload" href="/fonts/onest-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://media.ghanacommons.org" />
      </head>
      <body>
        <SmoothScroll />
        <a href="#main" className="skip">
          Skip to content
        </a>
        <Nav menu={menu} />
        <main id="main">{children}</main>
        <Footer collections={menu} repo={SITE.repo} />
      </body>
    </html>
  );
}
