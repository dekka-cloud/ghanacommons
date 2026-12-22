"use client";

import { useEffect, useState } from "react";
import { MEDIA_URL } from "@/lib/photo";

/** The daily check of the Data collection, written by jobs/data-check to the bucket. */
export const STATUS_URL = `${MEDIA_URL}/status/data.json`;

type Check = { ok?: boolean; status?: number; updated?: string; query?: string; error?: string };
type Report = { checkedAt: string; records: Record<string, Check | null> };

const long = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Rows for the "Get the data" list: when the link was last checked, when the source last changed, and its live query. */
export function DataStatus({ id }: { id: string }) {
  const [report, setReport] = useState<Report | null>(null);
  useEffect(() => {
    let live = true;
    fetch(STATUS_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: Report | null) => live && setReport(j))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  const c = report?.records[id];
  if (!report || !c) return null;
  return (
    <>
      <div>
        <dt>Checked</dt>
        <dd className="t-mute">
          {long(report.checkedAt)}, {c.ok ? "and the link works" : "and the link did not answer, so the source may have moved it"}
        </dd>
      </div>
      {c.updated ? (
        <div>
          <dt>Source updated</dt>
          <dd className="t-mute">{long(c.updated)}</dd>
        </div>
      ) : null}
      {c.query ? (
        <div>
          <dt>Live query</dt>
          <dd>
            <a className="link ext" href={c.query} rel="noreferrer">
              The source&rsquo;s own API
            </a>
          </dd>
        </div>
      ) : null}
    </>
  );
}
