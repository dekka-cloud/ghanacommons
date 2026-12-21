"use client";

import { useEffect, useRef, useState } from "react";

const clock = (s: number) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");

/**
 * Sound from an open archive, played here. Where the holder's server lets the browser read the sound, the ribbon is the
 * sound itself: the last few seconds of loudness, moving like water from right to left. Where it does not, the ribbon is
 * left out and the line and the clock do the work, because a drawn wave that is not the recording would be decoration.
 */
function Sound({ urls, title }: { urls: string[]; title: string }) {
  const src = useSource(urls, "audio");
  const audio = useRef<HTMLAudioElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const graph = useRef<{ ctx: AudioContext; analyser: AnalyserNode } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [length, setLength] = useState(NaN);
  /** "live" reads the sound, "plain" plays it without reading it, "failed" could not play it at all. */
  const [mode, setMode] = useState<"live" | "plain" | "failed">("live");

  // On a phone the sound goes straight to the speaker, unread, because a phone stops sound that passes through the
  // page's own audio graph when the screen locks. Played plain, it carries on in a pocket.
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) setMode((m) => (m === "live" ? "plain" : m));
  }, []);

  useEffect(() => {
    const el = audio.current;
    const cv = canvas.current;
    if (!el || !cv || mode !== "live") return;
    const g = cv.getContext("2d");
    if (!g) return;
    const N = 150;
    const trace = new Float32Array(N);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = 0;
    let level = 0;
    const bins = new Uint8Array(1024);
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const a = graph.current?.analyser;
      if (a && !el.paused) {
        a.getByteTimeDomainData(bins);
        let sum = 0;
        for (let i = 0; i < bins.length; i++) sum += ((bins[i] - 128) / 128) ** 2;
        level += (Math.min(1, Math.sqrt(sum / bins.length) * 3.2) - level) * 0.35;
      } else level *= 0.9;
      if (now - last > 34) {
        last = now;
        trace.copyWithin(0, 1);
        trace[N - 1] = level;
      }
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const style = getComputedStyle(cv);
      const accent = style.getPropertyValue("--accent").trim() || "#2a6";
      const t = still ? 0 : now / 1000;
      const half = (i: number, k: number) => {
        const u = i / (N - 1);
        const ends = Math.pow(Math.sin(Math.PI * u), 0.5);
        const soft = (trace[Math.max(0, i - 1)] + trace[i] * 2 + trace[Math.min(N - 1, i + 1)]) / 4;
        const drift = 0.045 * Math.sin(u * 9 + t * 1.3 + k) + 0.03 * Math.sin(u * 17 - t * 0.9 + k * 2.1);
        return (0.035 + soft * 0.9 + drift * (0.4 + soft)) * ends * (h / 2 - 2);
      };
      const path = (scale: number, k: number, sign: 1 | -1) => {
        for (let i = 0; i < N; i++) {
          const x = (i / (N - 1)) * w;
          const y = h / 2 + sign * half(i, k) * scale;
          if (i === 0 && sign === -1) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
      };
      g.beginPath();
      path(1, 0, -1);
      for (let i = N - 1; i >= 0; i--) g.lineTo((i / (N - 1)) * w, h / 2 + half(i, 1.7));
      g.closePath();
      g.globalAlpha = 0.16;
      g.fillStyle = accent;
      g.fill();
      g.globalAlpha = 0.9;
      g.lineWidth = 1;
      g.strokeStyle = accent;
      g.stroke();
      for (const [scale, k, alpha] of [[0.6, 3.1, 0.45], [0.28, 5.2, 0.3]] as const) {
        g.beginPath();
        path(scale, k, -1);
        g.globalAlpha = alpha;
        g.stroke();
        g.beginPath();
        g.moveTo(0, h / 2 + half(0, k + 1) * scale);
        for (let i = 1; i < N; i++) g.lineTo((i / (N - 1)) * w, h / 2 + half(i, k + 1) * scale);
        g.stroke();
      }
      g.globalAlpha = 1;
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [mode]);

  useEffect(
    () => () => {
      graph.current?.ctx.close().catch(() => {});
    },
    [],
  );

  const toggle = async () => {
    const el = audio.current;
    if (!el) return;
    if (!el.paused) return el.pause();
    if (mode === "live" && !graph.current) {
      try {
        const ctx = new AudioContext();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;
        ctx.createMediaElementSource(el).connect(analyser);
        analyser.connect(ctx.destination);
        graph.current = { ctx, analyser };
      } catch {
        setMode("plain");
      }
    }
    await graph.current?.ctx.resume().catch(() => {});
    el.play().catch(() => {});
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title, artist: "Ghana Commons", album: "Recordings" });
      navigator.mediaSession.setActionHandler("play", () => void el.play());
      navigator.mediaSession.setActionHandler("pause", () => el.pause());
    }
  };

  return (
    <div className="player" data-mode={mode}>
      {/* The first try asks the holder's server for leave to read the sound; if it refuses, the second plays it unread. */}
      <audio
        key={`${mode} ${src}`}
        ref={audio}
        src={src}
        preload="none"
        crossOrigin={mode === "live" ? "anonymous" : undefined}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setLength(e.currentTarget.duration)}
        onDurationChange={(e) => setLength(e.currentTarget.duration)}
        onError={() => {
          graph.current?.ctx.close().catch(() => {});
          graph.current = null;
          setPlaying(false);
          setMode((m) => (m === "live" ? "plain" : "failed"));
        }}
      />
      <button type="button" className="player-go" onClick={toggle} aria-label={playing ? `Pause ${title}` : `Play ${title}`} disabled={mode === "failed"}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          {playing ? <path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z" fill="currentColor" /> : <path d="M8 4.8v14.4L19.5 12z" fill="currentColor" />}
        </svg>
      </button>
      <div className="player-body">
        {mode === "live" ? <canvas ref={canvas} className="player-water" aria-hidden="true" /> : null}
        <input
          className="player-seek"
          type="range"
          min={0}
          max={Number.isFinite(length) ? length : 0}
          step={0.1}
          value={at}
          aria-label="Position in the recording"
          aria-valuetext={`${clock(at)} of ${clock(length)}`}
          style={{ "--at": Number.isFinite(length) && length > 0 ? at / length : 0 } as React.CSSProperties}
          onChange={(e) => {
            const el = audio.current;
            if (el) el.currentTime = Number(e.target.value);
            setAt(Number(e.target.value));
          }}
        />
      </div>
      <span className="player-clock">{mode === "failed" ? "Could not load" : `${clock(at)}${Number.isFinite(length) ? ` / ${clock(length)}` : ""}`}</span>
    </div>
  );
}

/** A player that belongs to the archive. It is fetched only when someone asks for it, so opening the page tells the archive nothing. */
function Embedded({ src, title, holder, medium }: { src: string; title: string; holder: string; medium: "audio" | "video" }) {
  const [on, setOn] = useState(false);
  return (
    <div className={`embed ${medium}`}>
      {on ? (
        <iframe src={src} title={title} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
      ) : (
        <button type="button" className="embed-go" onClick={() => setOn(true)}>
          <span className="player-go" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22">
              <path d="M8 4.8v14.4L19.5 12z" fill="currentColor" />
            </svg>
          </span>
          <span>
            {medium === "video" ? "Watch" : "Listen"} here
            <small>The player comes from {holder}.</small>
          </span>
        </button>
      )}
    </div>
  );
}

const TYPES: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  ogg: 'audio/ogg; codecs="vorbis"',
  oga: 'audio/ogg; codecs="vorbis"',
  opus: 'audio/ogg; codecs="opus"',
  wav: "audio/wav",
  flac: "audio/flac",
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  ogv: 'video/ogg; codecs="theora"',
  mov: "video/quicktime",
  mpg: "video/mpeg",
};

/** The first of a recording's encodings this browser says it can play, or the first of them if it will not say. */
function useSource(urls: string[], tag: "audio" | "video"): string {
  const [src, setSrc] = useState(urls[0]);
  useEffect(() => {
    const probe = document.createElement(tag);
    const ok = urls.find((u) => {
      const type = TYPES[/\.([a-z0-9]+)(?:\?|$)/i.exec(u)?.[1].toLowerCase() ?? ""];
      return type ? probe.canPlayType(type) !== "" : false;
    });
    setSrc(ok ?? urls[0]);
    // The list is fixed for a page, so its first address stands for it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urls[0], tag]);
  return src;
}

function Film({ urls, title }: { urls: string[]; title: string }) {
  const src = useSource(urls, "video");
  return <video className="heard-film" key={src} src={src} controls preload="none" playsInline aria-label={title} />;
}

const FILM = /\.(mp4|m4v|webm|ogv|mov|mpg)(\?|$)/i;
const SOUND = /\.(mp3|ogg|oga|opus|wav|flac|m4a)(\?|$)/i;

/** The recording itself: played here when its holder allows it, and always with a way through to the holder's own page. */
export function Player({ title, medium, mediaUrl, mediaAlt = [], embedUrl, canEmbed, pageUrl, holder }: { title: string; medium: "audio" | "video"; mediaUrl?: string; mediaAlt?: string[]; embedUrl?: string; canEmbed?: boolean; pageUrl: string; holder: string }) {
  const film = mediaUrl && (FILM.test(mediaUrl) || (medium === "video" && !SOUND.test(mediaUrl)));
  const here = Boolean(mediaUrl) || Boolean(embedUrl && canEmbed);
  return (
    <div className="heard">
      {mediaUrl ? (
        film ? (
          <Film urls={[...mediaAlt, mediaUrl]} title={title} />
        ) : (
          <Sound urls={[...mediaAlt, mediaUrl]} title={title} />
        )
      ) : embedUrl && canEmbed ? (
        <Embedded src={embedUrl} title={title} holder={holder} medium={medium} />
      ) : null}
      <a className={here ? "link ext t-small" : "btn"} href={pageUrl} rel="noreferrer">
        {here ? `Open it at ${holder}` : `${medium === "video" ? "Watch" : "Listen"} at ${holder}`}
      </a>
    </div>
  );
}
