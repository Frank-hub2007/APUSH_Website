import Link from "next/link";
import AtlasApp from "@/components/AtlasApp";
import events from "@/data/events.json";

export default function HomePage() {
  return (
    <div className="space-y-6">
      {/* Hero — purpose in one glance (acceptance criterion #1) */}
      <section className="overflow-hidden rounded-xl border border-ink-200 bg-gradient-to-br from-navy to-ink-800 text-parchment shadow-sm">
        <div className="grid items-center gap-6 p-6 md:grid-cols-5 md:p-8">
          <div className="md:col-span-3">
            <p className="mb-2 inline-block rounded-full bg-gold/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gold">
              Interactive Atlas · AP U.S. History
            </p>
            <h1 className="font-serif text-3xl font-bold leading-tight md:text-4xl">
              See American history unfold across time and place.
            </h1>
            <p className="mt-3 max-w-2xl text-parchment/80">
              Explore every APUSH period on an interactive map. Drag the timeline,
              filter by period and College Board theme, and search for events,
              people, and places-each with a clear explanation of what happened and
              why it matters. Built to help students earn a 5.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/periods"
                className="rounded-md bg-gold px-4 py-2 text-sm font-semibold text-navy hover:bg-gold/90"
              >
                Browse the 9 periods →
              </Link>
              <Link
                href="/flashcards"
                className="rounded-md border border-parchment/30 px-4 py-2 text-sm font-medium text-parchment hover:bg-parchment/10"
              >
                Flashcards
              </Link>
              <Link
                href="/frq"
                className="rounded-md border border-parchment/30 px-4 py-2 text-sm font-medium text-parchment hover:bg-parchment/10"
              >
                LEQ · DBQ · SAQ
              </Link>
              <Link
                href="/quiz"
                className="rounded-md border border-parchment/30 px-4 py-2 text-sm font-medium text-parchment hover:bg-parchment/10"
              >
                Quizzes
              </Link>
            </div>
          </div>
          <div className="md:col-span-2">
            <ul className="grid grid-cols-2 gap-2 text-sm">
              {[
                ["1", "Native Societies & Exploration", "1491–1607"],
                ["2", "Colonization", "1607–1754"],
                ["3", "Revolution & Early Republic", "1754–1800"],
                ["4", "Democracy & Expansion", "1800–1848"],
                ["5", "Civil War & Reconstruction", "1844–1877"],
                ["6", "Industrialization & Gilded Age", "1865–1898"],
                ["7", "Imperialism → WWII", "1890–1945"],
                ["8", "Cold War & Civil Rights", "1945–1980"],
                ["9", "Modern America", "1980–Present"],
              ].map(([n, name, yr]) => (
                <li key={n}>
                  <Link
                    href="/periods"
                    className="flex h-full items-start gap-2 rounded-lg border border-parchment/15 bg-parchment/5 p-2 transition-colors hover:bg-parchment/10"
                  >
                    <span className="font-serif text-lg font-bold text-gold">{n}</span>
                    <span>
                      <span className="block leading-tight">{name}</span>
                      <span className="text-xs text-parchment/60">{yr}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* The Atlas */}
      <section>
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="font-serif text-2xl font-bold text-ink-900">
              The Interactive Atlas
            </h2>
            <p className="text-sm text-ink-500">
              {events.length} historically placed events across all nine APUSH periods.
            </p>
          </div>
        </div>
        <AtlasApp />
      </section>
    </div>
  );
}
