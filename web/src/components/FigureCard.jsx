"use client";

import { useEffect, useState } from "react";

/**
 * Shows a real public-domain portrait + short bio for a historical figure by
 * fetching the Wikipedia REST summary. Falls back gracefully to a monogram if
 * the network is unavailable or no thumbnail exists.
 */
export default function FigureCard({ title, fallbackLabel }) {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ok | error

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        title.replace(/ /g, "_")
      )}`
    )
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => {
        if (cancelled) return;
        setData(j);
        setStatus("ok");
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
  }, [title]);

  const initial = (fallbackLabel || title).trim().charAt(0).toUpperCase();

  return (
    <div className="overflow-hidden rounded-lg border border-ink-200 bg-surface shadow-sm">
      <div className="flex">
        <div className="grid h-24 w-20 shrink-0 place-items-center overflow-hidden bg-ink-100">
          {status === "ok" && data?.thumbnail?.source ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={data.thumbnail.source}
              alt={data?.title || title}
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <span className="font-serif text-3xl font-bold text-ink-300">{initial}</span>
          )}
        </div>
        <div className="p-2.5">
          <h4 className="font-serif text-sm font-bold leading-tight text-ink-900">
            {data?.title || fallbackLabel || title}
          </h4>
          {status === "ok" && data?.extract && (
            <p className="mt-0.5 line-clamp-3 text-xs leading-snug text-ink-600">
              {data.extract}
            </p>
          )}
          {status === "loading" && (
            <p className="mt-0.5 text-xs text-ink-400">Loading…</p>
          )}
          {status === "error" && (
            <p className="mt-0.5 text-xs text-ink-400">{fallbackLabel || title}</p>
          )}
        </div>
      </div>
    </div>
  );
}
