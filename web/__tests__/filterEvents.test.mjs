// filterEvents.test.mjs  —  run with: npm run test:filters
// Pure-logic tests for the Atlas filtering that acceptance criterion #4 relies
// on (timeline + period + search must combine without contradictions).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  filterEvents,
  datasetYearBounds,
  MIN_YEAR,
  MAX_YEAR,
} from "../src/lib/filterEvents.js";

// ---- representative fixtures covering all three filter dimensions -----------
const EVENTS = [
  { id: "a", period: 3, year: 1776, title: "Declaration of Independence",
    city: "Philadelphia", description: "declares independence", significance: "founding",
    apTheme: ["POL", "NAT"], keywords: ["jefferson", "independence", "revolution"] },
  { id: "b", period: 2, year: 1619, title: "First Africans at Jamestown",
    city: "Jamestown", description: "origins of slavery", significance: "slavery begins",
    apTheme: ["MIG", "WXT"], keywords: ["slavery", "1619", "virginia"] },
  { id: "c", period: 5, year: 1863, title: "Battle of Gettysburg",
    city: "Gettysburg", description: "civil war turning point", significance: "turning point",
    apTheme: ["POL", "NAT"], keywords: ["civil war", "gettysburg", "lee"] },
  { id: "d", period: 8, year: 1969, title: "Moon Landing",
    city: "Cape Canaveral", description: "apollo eleven", significance: "cold war tech",
    apTheme: ["WXT", "WOR"], keywords: ["apollo", "space race", "cold war"] },
];

test("no filters returns everything", () => {
  assert.equal(filterEvents(EVENTS).length, EVENTS.length);
  assert.equal(filterEvents(EVENTS, {}).length, EVENTS.length);
});

test("period filter is exclusive", () => {
  const r = filterEvents(EVENTS, { period: 3 });
  assert.deepEqual(r.map((e) => e.id), ["a"]);
});

test('period "all" returns everything', () => {
  assert.equal(filterEvents(EVENTS, { period: "all" }).length, EVENTS.length);
});

test("year range filters inclusively", () => {
  assert.deepEqual(
    filterEvents(EVENTS, { startYear: 1600, endYear: 1800 }).map((e) => e.id),
    ["a", "b"]
  );
  assert.equal(filterEvents(EVENTS, { startYear: 1900, endYear: 1950 }).length, 0);
});

test("search matches title, city, keyword, and theme", () => {
  assert.equal(filterEvents(EVENTS, { query: "Philadelphia" })[0].id, "a");
  assert.equal(filterEvents(EVENTS, { query: "apollo" })[0].id, "d");
  assert.equal(filterEvents(EVENTS, { query: "WXT" }).length, 2); // b, d
  assert.equal(filterEvents(EVENTS, { query: "civil war" })[0].id, "c");
});

test("search is case-insensitive and ignores surrounding whitespace", () => {
  assert.equal(filterEvents(EVENTS, { query: "  JEFFERSON  " }).length, 1);
  assert.equal(filterEvents(EVENTS, { query: "civil WAR" })[0].id, "c");
});

test("theme filter intersects event themes (OR within selection)", () => {
  const r = filterEvents(EVENTS, { themes: ["MIG"] });
  assert.deepEqual(r.map((e) => e.id), ["b"]);
  // multiple themes = union
  assert.equal(filterEvents(EVENTS, { themes: ["MIG", "WOR"] }).length, 2);
});

test("combined filters are consistent (AND across dimensions)", () => {
  // period 3 + keyword jefferson + within 1700-1800 -> only "a"
  const r = filterEvents(EVENTS, {
    period: 3, query: "jefferson", startYear: 1700, endYear: 1800,
  });
  assert.deepEqual(r.map((e) => e.id), ["a"]);
  // period 3 but search that only matches period 5 -> empty, no contradiction
  assert.equal(filterEvents(EVENTS, { period: 3, query: "gettysburg" }).length, 0);
});

test("non-array input is safe", () => {
  assert.deepEqual(filterEvents(null), []);
  assert.deepEqual(filterEvents(undefined, { query: "x" }), []);
});

test("datasetYearBounds reflects data", () => {
  assert.deepEqual(datasetYearBounds(EVENTS), { min: 1619, max: 1969 });
  assert.deepEqual(datasetYearBounds([]), { min: MIN_YEAR, max: MAX_YEAR });
});
