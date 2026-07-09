// stats.js — computes "hotspot" statistics from the real dataset and tracks
// per-event clicks in localStorage (lightweight, client-side analytics for v1).

import eventsData from "@/data/events.json";
import flashcardsData from "@/data/flashcards.json";
import quizzesData from "@/data/quizzes.json";
import frqData from "@/data/frq.json";
import periodsData from "@/data/periods.json";

const CLICK_KEY = "apush-atlas-clicks";

export function recordClick(id) {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.parse(window.localStorage.getItem(CLICK_KEY) || "{}");
    raw[id] = (raw[id] || 0) + 1;
    window.localStorage.setItem(CLICK_KEY, JSON.stringify(raw));
  } catch {
    /* ignore */
  }
}

export function readClicks() {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(CLICK_KEY) || "{}");
  } catch {
    return {};
  }
}

// events per AP period (1-9)
export function eventsPerPeriod() {
  const counts = {};
  for (let p = 1; p <= 9; p++) counts[p] = 0;
  eventsData.forEach((e) => (counts[e.period] = (counts[e.period] || 0) + 1));
  return counts;
}

// events per AP theme code
export function eventsPerTheme() {
  const counts = {};
  eventsData.forEach((e) => {
    (e.apTheme || []).forEach((t) => (counts[t] = (counts[t] || 0) + 1));
  });
  return counts;
}

// content per "part" of the site, per period
export function contentPerPart() {
  const rows = periodsData.periods.map((p) => ({
    period: p.num,
    label: `P${p.num}`,
    events: eventsData.filter((e) => e.period === p.num).length,
    flashcards: flashcardsData.filter((f) => f.period === p.num).length,
    quizzes: quizzesData.filter((q) => q.period === p.num).length,
    frq: frqData.filter((f) => f.period === p.num).length,
  }));
  return rows;
}

// top events by tracked clicks (per-event hotspots)
export function topEventsByClicks(limit = 8) {
  const clicks = readClicks();
  return Object.entries(clicks)
    .map(([id, n]) => {
      const ev = eventsData.find((e) => e.id === id);
      return ev ? { id, title: ev.title, period: ev.period, clicks: n } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, limit);
}

// review-status breakdown (data-quality view)
export function reviewBreakdown() {
  const counts = {};
  eventsData.forEach((e) => (counts[e.reviewStatus] = (counts[e.reviewStatus] || 0) + 1));
  return counts;
}

export const PERMISSION_MATRIX = [
  { capability: "View atlas & study content", roles: { reader: true, contributor: true, admin: true } },
  { capability: "Take quizzes & use flashcards", roles: { reader: true, contributor: true, admin: true } },
  { capability: "Edit event / term content", roles: { reader: false, contributor: true, admin: true } },
  { capability: "Publish new content", roles: { reader: false, contributor: true, admin: true } },
  { capability: "Delete content", roles: { reader: false, contributor: false, admin: true } },
  { capability: "Manage users & invites", roles: { reader: false, contributor: false, admin: true } },
  { capability: "Access admin panel", roles: { reader: false, contributor: false, admin: true } },
];
