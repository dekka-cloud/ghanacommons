"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export interface MarketRow {
  market: string;
  region: string;
  schedule: string;
  note: string;
  href?: string;
  source: string;
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Whether a market that keeps to the weekdays meets on this one. "Daily" markets meet every day. */
const meetsOn = (schedule: string, day: string) => /^daily/i.test(schedule) || new RegExp(`\\b${day}s?\\b`, "i").test(schedule.replace(/\(.*?\)/g, ""));
const weekly = (schedule: string) => DAYS.some((d) => meetsOn(schedule, d)) && !/cycle|every \w+ days/i.test(schedule);

function Name({ m }: { m: MarketRow }) {
  return m.href ? (
    <Link className="link" href={m.href}>
      {m.market}
    </Link>
  ) : (
    <span>{m.market}</span>
  );
}

/** The markets that meet on a chosen day of the week, opening on today, and the rounds that do not keep to the week at all. */
export function MarketWeek({ rows }: { rows: MarketRow[] }) {
  const [day, setDay] = useState(1);
  // The page is built once, so today is found in the reader's browser.
  useEffect(() => setDay(new Date().getDay()), []);
  const today = rows.filter((m) => weekly(m.schedule) && meetsOn(m.schedule, DAYS[day]));
  const regions = [...new Set(today.map((m) => m.region))].sort();
  const six = rows.filter((m) => /six-day/i.test(m.schedule));
  const slots = [1, 2, 3, 4, 5, 6].map((n) => six.filter((m) => new RegExp(`day ${n}\\b`).test(m.schedule)));
  const loose = six.filter((m) => !/day \d/.test(m.schedule));
  const rounds = [
    { title: "Every three days", note: "The Upper East's round, which links Bolgatanga, Navrongo, Sandema and Bawku.", list: rows.filter((m) => /three-day/i.test(m.schedule)) },
    { title: "Every four days", note: "", list: rows.filter((m) => /every four days/i.test(m.schedule)) },
    { title: "Every five days", note: "", list: rows.filter((m) => /every five days/i.test(m.schedule)) },
  ].filter((r) => r.list.length);
  return (
    <>
      <section className="part" data-c="markets">
        <h2 className="t-h2">On a day of the week</h2>
        <div className="picks" role="group" aria-label="Day of the week" style={{ marginTop: 24 }}>
          {DAYS.map((d, i) => (
            <button key={d} type="button" className="pick" aria-pressed={i === day} onClick={() => setDay(i)}>
              {d}
            </button>
          ))}
        </div>
        <div className="market-days swap" key={day}>
          {regions.map((r) => (
            <div key={r}>
              <h3 className="t-small t-mute">{r}</h3>
              <ul>
                {today
                  .filter((m) => m.region === r)
                  .map((m) => (
                    <li key={m.market} title={m.schedule}>
                      <Name m={m} />
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <section className="part" data-c="markets">
        <h2 className="t-h2">Markets that keep their own count</h2>
        <p className="t-body" style={{ maxWidth: "40em", marginTop: 16 }}>
          In Dagbon the markets go round in six days, so each one falls on a different weekday from one week to the next. Tamale opens the round and each market after it meets a day later.
        </p>
        <div className="cycle">
          <svg viewBox="-180 -180 360 360" aria-hidden="true">
            <circle r="150" fill="none" stroke="var(--line)" />
            {slots.map((_, i) => {
              const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
              return <circle key={i} cx={150 * Math.cos(a)} cy={150 * Math.sin(a)} r="5" fill="var(--accent)" />;
            })}
          </svg>
          {slots.map((list, i) => {
            const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
            return (
              <div key={i} className="cycle-slot" style={{ left: `${50 + 40 * Math.cos(a)}%`, top: `${50 + 40 * Math.sin(a)}%` }}>
                <span className="t-small t-mute">Day {i + 1}</span>
                {list.map((m) => (
                  <Name key={m.market} m={m} />
                ))}
              </div>
            );
          })}
        </div>
        {loose.length ? (
          <p className="t-small t-mute" style={{ marginTop: 20 }}>
            Also on a six-day round: {loose.map((m) => m.market).join(", ")}.
          </p>
        ) : null}
        <div className="rounds">
          {rounds.map((r) => (
            <div key={r.title}>
              <h3 className="t-h3">{r.title}</h3>
              {r.note ? <p className="t-small t-mute">{r.note}</p> : null}
              <ul className="plain" style={{ marginTop: 12 }}>
                {r.list.map((m) => (
                  <li key={m.market}>
                    <Name m={m} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
