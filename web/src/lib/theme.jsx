"use client";

import { createContext, useContext, useEffect, useState } from "react";

// Site-wide themes. The active theme is mirrored to <html data-theme="…"> so
// the CSS variable blocks in globals.css drive every color.
export const THEMES = [
  { key: "parchment", label: "Parchment", desc: "default · warm light" },
  { key: "midnight", label: "Midnight", desc: "dark" },
  { key: "academic", label: "Academic", desc: "cool blue" },
  { key: "sepia", label: "Sepia", desc: "warm paper" },
];

const KEY = "apush-theme";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState("parchment");

  // Sync from localStorage on mount (the inline head script already applied it
  // before paint to avoid a flash).
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(KEY);
      if (saved) setThemeState(saved);
    } catch {
      /* ignore */
    }
  }, []);

  const setTheme = (t) => {
    setThemeState(t);
    try {
      window.localStorage.setItem(KEY, t);
      document.documentElement.dataset.theme = t;
    } catch {
      /* ignore */
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes: THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) return { theme: "parchment", setTheme: () => {}, themes: THEMES };
  return ctx;
}
