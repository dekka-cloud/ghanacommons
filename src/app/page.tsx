import { srcSet } from "@/lib/photo";
import Link from "next/link";
import { rhythmViews } from "@/components/collections";
import { FestivalYear, NamesTool, RhythmExplorer } from "@/components/explorers";
import { Hero } from "@/components/Hero";
import { objectPictures } from "@/lib/media";
import { collections, hrefFor, totalRecords } from "@/lib/site";
import { heroRecordings, heroSamples, heroStories } from "@/lib/tales";
import { dayNames, heroData, monthFestivals, shortTown } from "@/lib/view";

// The collections that have a plate of their own at the top of the page; the rest show a few of their records.
const PLATES = new Set(["regions", "peoples", "names", "rhythms", "festivals", "proverbs", "symbols", "places", "archives", "reading", "stories", "recordings", "objects"]);

export default function Home() {
  const hero = heroData();
  const shown = ["1969.266", "1990.22", "1961.399", "1935.306", "1962.244", "1975.157"].flatMap((n) => objectPictures.filter((o) => o.src.includes(n)));
  return (
    <>
      <Hero data={{ ...hero, stories: heroStories(), recordings: heroRecordings(), samples: heroSamples(collections.map((c) => c.key).filter((k) => !PLATES.has(k))), total: totalRecords, collections: collections.map((c) => ({ key: c.key, title: c.title, count: c.count })) }} />

      <section className="wrap section" data-c="rhythms">
        <div className="section-head">
          <h2 className="t-h2">Rhythms you can play</h2>
          <p className="t-body t-mute">
            Each one is built on a bell pattern that the drums answer. Press play, then press a part&rsquo;s name to drop it out. <Link className="link" href="/rhythms">All rhythms</Link>
          </p>
        </div>
        <RhythmExplorer rhythms={rhythmViews} />
      </section>

      <section className="wrap section" data-c="objects">
        <div className="section-head">
          <h2 className="t-h2">Objects in the public domain</h2>
          <p className="t-body t-mute">
            The Cleveland Museum of Art released its photographs of these Asante and Akan pieces under CC0, so they are free to use for anything. <Link className="link" href="/objects">All objects</Link>
          </p>
        </div>
        <div className="gallery six">
          {shown.map((o) => (
            <a key={o.src} href={o.source} rel="noreferrer">
              <figure>
                <div className="fig">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={o.src} srcSet={srcSet(o.src, o.width)} sizes="(max-width: 700px) 45vw, 18vw" width={o.width} height={o.height} alt={o.alt} className="cut" loading="lazy" decoding="async" />
                </div>
                <figcaption>
                  <b>{o.title}</b>
                  {o.detail} {o.credit}, {o.license}.
                </figcaption>
              </figure>
            </a>
          ))}
        </div>
      </section>

      <section className="wrap section" data-c="names">
        <div className="section-head">
          <h2 className="t-h2">Find your day name</h2>
          <p className="t-body t-mute">
            In much of Ghana a child is named for the day of the week it was born on. <Link className="link" href="/names">All naming rules</Link>
          </p>
        </div>
        <NamesTool days={dayNames} buildDay={hero.build.day} buildDate={hero.build.date} />
      </section>

      <section className="wrap section" data-c="festivals">
        <div className="section-head">
          <h2 className="t-h2">The year in festivals</h2>
          <p className="t-body t-mute">
            Most festivals follow the harvest, so the second half of the year is the full one. Choose a month to see who is celebrating. <Link className="link" href="/festivals">All festivals</Link>
          </p>
        </div>
        <FestivalYear buildMonth={hero.build.month} months={monthFestivals.map((list) => list.map((f) => ({ name: f.name, href: hrefFor(f.id), where: shortTown(f.town), when: f.timingNote })))} />
      </section>
    </>
  );
}
