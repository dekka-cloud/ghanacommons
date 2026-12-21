import Link from "next/link";
import { collections } from "@/lib/site";

export default function NotFound() {
  return (
    <div className="wrap" style={{ paddingBlock: "clamp(56px, 10vw, 144px) 0" }}>
      <h1 className="t-title" style={{ maxWidth: "12em" }}>
        This page is not in the archive
      </h1>
      <p className="t-lede t-mute" style={{ marginTop: 24 }}>
        The address may have changed when the site was rebuilt. Every record is still reachable from its collection, or you can press / to search.
      </p>
      <div className="chips" style={{ marginTop: 32 }}>
        {collections.map((c) => (
          <Link key={c.key} href={`/${c.key}`} className="chip">
            {c.title}
          </Link>
        ))}
      </div>
    </div>
  );
}
