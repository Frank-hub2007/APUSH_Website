"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackPageView, trackSessionStart } from "@/lib/stats";

// Mount once in the root layout. Records a page view on every route change and
// a single session_start per browser session.
export default function StatsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    try {
      if (!window.sessionStorage.getItem("apush_session_started")) {
        window.sessionStorage.setItem("apush_session_started", "1");
        trackSessionStart();
      }
    } catch {
      /* sessionStorage may be unavailable */
    }
  }, []);

  useEffect(() => {
    if (pathname) trackPageView(pathname);
  }, [pathname]);

  return null;
}
