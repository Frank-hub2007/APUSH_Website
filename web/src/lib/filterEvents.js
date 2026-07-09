// filterEvents.js
// The single source of truth for Atlas filtering logic. Kept pure (no React,
// no Leaflet) so it is reused by the UI and exercised by unit tests
// (npm run test:filters). Acceptance criterion #4 depends on this combining
// timeline + period + search consistently.
//
// Exposed as CommonJS (module.exports) so that BOTH the Next.js bundler AND
// the plain-Node unit tests can import the named exports without extra config.

const MIN_YEAR = 1400;
const MAX_YEAR = 2030;

const TEXT_FIELDS = ["title", "city", "description", "significance"];

function norm(s) {
  return String(s ?? "")
    .toLowerCase()
    .trim();
}

function matchesQuery(event, query) {
  if (!query) return true;
  const q = norm(query);
  if (!q) return true;
  // search across title, city, description, significance, AP theme codes,
  // and the curated keyword list (per Content Audit Guide: keep keywords
  // consistent across similar events so search is reliable).
  const haystack = [
    ...TEXT_FIELDS.map((f) => event[f]),
    ...(event.apTheme || []),
    ...(event.keywords || []),
  ]
    .map(norm)
    .join("  ");
  return haystack.includes(q);
}

function matchesPeriod(event, period) {
  if (!period || period === "all") return true;
  return Number(event.period) === Number(period);
}

function matchesThemes(event, themes) {
  if (!themes || themes.length === 0) return true;
  const ev = (event.apTheme || []).map(String);
  return themes.some((t) => ev.includes(String(t)));
}

function matchesYearRange(event, { startYear, endYear }) {
  const y = Number(event.year);
  const start = Number.isFinite(startYear) ? Number(startYear) : MIN_YEAR;
  const end = Number.isFinite(endYear) ? Number(endYear) : MAX_YEAR;
  return y >= start && y <= end;
}

/**
 * @param {Array} events
 * @param {object} filters
 * @param {number} [filters.startYear]
 * @param {number} [filters.endYear]
 * @param {number|string} [filters.period]   - 1-9 or "all"
 * @param {string} [filters.query]
 * @param {string[]} [filters.themes]        - AP theme codes e.g. ["POL","WXT"]
 * @returns {Array}
 */
function filterEvents(events, filters = {}) {
  if (!Array.isArray(events)) return [];
  const f = filters || {};
  return events.filter((e) => {
    return (
      matchesYearRange(e, f) &&
      matchesPeriod(e, f.period) &&
      matchesThemes(e, f.themes) &&
      matchesQuery(e, f.query)
    );
  });
}

/** Sorted, unique list of years present in the dataset (for the timeline). */
function datasetYearBounds(events) {
  if (!events || events.length === 0) return { min: MIN_YEAR, max: MAX_YEAR };
  const years = events.map((e) => Number(e.year)).filter((y) => Number.isFinite(y));
  return { min: Math.min(...years), max: Math.max(...years) };
}

module.exports = { filterEvents, datasetYearBounds, MIN_YEAR, MAX_YEAR };
