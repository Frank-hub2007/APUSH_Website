"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { can, roleLabel } from "@/lib/permissions";

const links = [
  { href: "/", label: "Atlas" },
  { href: "/periods", label: "Periods" },
  { href: "/flashcards", label: "Flashcards" },
  { href: "/frq", label: "LEQ · DBQ · SAQ" },
  { href: "/quiz", label: "Quizzes" },
  { href: "/stats", label: "Statistics", adminOnly: true },
  { href: "/admin", label: "Admin", adminOnly: true },
];

export default function Navbar() {
  const pathname = usePathname();
  const { user, role, signOut } = useAuth();
  const { theme, setTheme, themes } = useTheme();

  return (
    <header className="sticky top-0 z-[1100] border-b border-ink-200 bg-navy/95 text-parchment backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-1 px-4">
        <Link href="/" className="mr-3 flex shrink-0 items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-gold font-serif text-navy">
            ★
          </span>
          <span className="hidden font-serif text-base font-semibold tracking-tight sm:block">
            APUSH Atlas
          </span>
        </Link>

        <nav className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto">
          {links.map((l) => {
            if (l.adminOnly && !can(role, "canAccessAdmin")) return null;
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm transition-colors ${
                  active
                    ? "bg-parchment/15 text-gold"
                    : "text-parchment/80 hover:bg-parchment/10 hover:text-parchment"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-2 flex shrink-0 items-center gap-2">
          <label className="relative hidden items-center sm:flex">
            <span className="sr-only">Theme</span>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              title="Change theme"
              className="appearance-none rounded-md border border-parchment/30 bg-navy/40 py-1 pl-2 pr-6 text-xs text-parchment hover:bg-parchment/10 focus:outline-none"
            >
              {themes.map((t) => (
                <option key={t.key} value={t.key} className="text-ink-900">
                  {t.label}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-1.5 text-[10px] text-parchment/70">▾</span>
          </label>
          {user ? (
            <>
              <Link
                href="/account"
                title="Account settings"
                className="hidden items-center rounded-md px-1.5 py-0.5 text-xs text-parchment/85 hover:bg-parchment/10 hover:text-parchment sm:flex"
              >
                <span className="max-w-[12rem] truncate">
                  {user.displayName || user.username || user.email}
                </span>
                <span className="ml-1 rounded bg-parchment/15 px-1.5 py-0.5 uppercase tracking-wide">
                  {roleLabel(role)}
                </span>
              </Link>
              <button
                onClick={signOut}
                className="rounded-md border border-parchment/30 px-2.5 py-1 text-xs hover:bg-parchment/10"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-md bg-gold px-3 py-1.5 text-xs font-medium text-navy hover:bg-gold/90"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
