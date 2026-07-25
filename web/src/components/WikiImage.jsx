"use client";

import { useEffect, useState } from "react";

/**
 * Fetches a Wikipedia article's lead image (public-domain / freely licensed)
 * via the REST summary endpoint and renders it. Falls back to a themed panel
 * with the given label if the network is unavailable or no image exists.
 *
 * Reused for period banners; FigureCard uses the same endpoint for portraits.
 */
export default function WikiImage({ title, label, className = "", height = "h-40" }) {
  const [src, setSrc] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        String(title || "").replace(/ /g, "_")
      )}`
    )
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => {
        if (cancelled) return;
        setSrc(j?.thumbnail?.source || j?.originalimage?.source || null);
        setStatus(j?.thumbnail?.source || j?.originalimage?.source ? "ok" : "error");
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
  }, [title]);

  return (
    <div className={`relative overflow-hidden bg-navy/10 ${height} ${className}`}>
      {status === "ok" && src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={label || title}
          className="h-full w-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = "none";
            setStatus("error");
          }}
        />
      ) : (
        <div className="grid h-full w-full place-items-center bg-gradient-to-br from-navy/15 to-gold/10">
          <span className="font-serif text-sm font-semibold text-ink-500">
            {label || title}
          </span>
        </div>
      )}
    </div>
  );
}
