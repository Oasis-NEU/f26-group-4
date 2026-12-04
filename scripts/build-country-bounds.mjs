// Builds src/lib/country-bounds.ts: a box around every country in
// src/lib/countries.ts, so the Map can zoom to a country that has no posts.
//
//   node scripts/build-country-bounds.mjs
//
// The shapes come from Natural Earth (naturalearthdata.com), which is public
// domain: the 1:50m "Admin 0 - Countries" layer, pinned to a release so
// running this again gives the same file. It's only needed when the country
// list changes. The app never downloads anything: the result is a plain table.
//
// A country's box is its main landmass plus the islands near it, not every
// territory it has. Otherwise France's would stretch to French Guiana and the
// United States' to Alaska and Hawaii, and "zoom to France" would show half
// the world. How it decides:
//   1. Start from the country's biggest piece of land.
//   2. Add any other piece within reach of the box so far: 10% of the biggest
//      piece's size, and at least 150 km. Repeat until nothing else is close.
//      Chains of islands (Indonesia, the Philippines, Greece) join up this way,
//      while far-off ones (the Canaries, Svalbard, Okinawa) stay out.
//   3. Countries that cross the date line (Fiji, Russia) are measured the
//      short way round, so their east edge can be past 180.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SOURCE =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson';

const projectDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const countriesFile = join(projectDir, 'src/lib/countries.ts');
const outputFile = join(projectDir, 'src/lib/country-bounds.ts');

const KM_PER_DEGREE = 111.32;

// Every code the app knows, in the order countries.ts lists them.
const wantedCodes = [...readFileSync(countriesFile, 'utf8').matchAll(/code: '([A-Z]{2})'/g)].map((m) => m[1]);

const response = await fetch(SOURCE);
if (!response.ok) {
  throw new Error(`Couldn't download the Natural Earth shapes: ${response.status}`);
}
const shapes = await response.json();

// Natural Earth's ISO_A2 is -99 for a few countries with overseas territories
// (France, Norway); ISO_A2_EH has the code anyway.
function codeOf(properties) {
  for (const value of [properties.ISO_A2_EH, properties.ISO_A2]) {
    if (/^[A-Z]{2}$/.test(value ?? '')) return value;
  }
  return null;
}

// The outer edge of every piece of land, as [lng, lat] points, by country code.
const piecesByCode = new Map();
for (const feature of shapes.features) {
  const code = codeOf(feature.properties);
  if (code === null || feature.geometry === null) continue;
  const polygons = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  const pieces = piecesByCode.get(code) ?? [];
  for (const polygon of polygons) pieces.push(polygon[0]);
  piecesByCode.set(code, pieces);
}

function boxOf(points) {
  const box = { s: 90, w: Infinity, n: -90, e: -Infinity };
  for (const [lng, lat] of points) {
    box.s = Math.min(box.s, lat);
    box.n = Math.max(box.n, lat);
    box.w = Math.min(box.w, lng);
    box.e = Math.max(box.e, lng);
  }
  return box;
}

// Roughly how much land a box covers, only for picking the biggest piece.
function roughArea(box) {
  return (box.e - box.w) * (box.n - box.s) * Math.cos((((box.n + box.s) / 2) * Math.PI) / 180);
}

// The distance between two boxes, in km (0 when they overlap).
function gapKm(a, b) {
  const dLat = Math.max(0, a.s - b.n, b.s - a.n);
  const dLng = Math.max(0, a.w - b.e, b.w - a.e);
  const midLat = (Math.max(a.s, b.s) + Math.min(a.n, b.n)) / 2;
  return KM_PER_DEGREE * Math.hypot(dLat, dLng * Math.cos((midLat * Math.PI) / 180));
}

function diagonalKm(box) {
  const midLat = (box.s + box.n) / 2;
  return KM_PER_DEGREE * Math.hypot(box.n - box.s, (box.e - box.w) * Math.cos((midLat * Math.PI) / 180));
}

function boundsFor(pieces) {
  // The biggest piece, and every longitude moved to within 180 of it, so a
  // country across the date line is one box instead of two at opposite ends.
  const biggest = pieces.map(boxOf).reduce((best, box) => (roughArea(box) > roughArea(best) ? box : best));
  const reference = (biggest.w + biggest.e) / 2;
  const unwrap = (lng) => lng + 360 * Math.round((reference - lng) / 360);
  const boxes = pieces.map((points) => boxOf(points.map(([lng, lat]) => [unwrap(lng), lat])));

  const start = boxes.reduce((best, box) => (roughArea(box) > roughArea(best) ? box : best));
  const reach = Math.max(150, diagonalKm(start) * 0.1);
  const region = { ...start };
  const left = new Set(boxes.filter((box) => box !== start));

  let added = true;
  while (added) {
    added = false;
    for (const box of left) {
      if (gapKm(box, region) <= reach) {
        region.s = Math.min(region.s, box.s);
        region.n = Math.max(region.n, box.n);
        region.w = Math.min(region.w, box.w);
        region.e = Math.max(region.e, box.e);
        left.delete(box);
        added = true;
      }
    }
  }

  // West edge back between -180 and 180; the east edge follows it.
  const shift = region.w < -180 ? 360 : region.w >= 180 ? -360 : 0;
  const round = (value) => Math.round(value * 100) / 100;
  return [round(region.s), round(region.w + shift), round(region.n), round(region.e + shift)];
}

const lines = [];
const missing = [];
for (const code of wantedCodes) {
  const pieces = piecesByCode.get(code);
  if (pieces === undefined) {
    missing.push(code);
    continue;
  }
  lines.push(`  ${code}: [${boundsFor(pieces).join(', ')}],`);
}

const output = `// GENERATED by scripts/build-country-bounds.mjs. Don't edit by hand: change
// the script, or the country list in countries.ts, and run it again.
//
// A box around each country's main landmass and the islands near it, as
// [south, west, north, east] in degrees, by two-letter code. The Map uses it
// to zoom to a searched country that has no posts yet. An east edge past 180
// means the country crosses the date line.
//
// Shapes: Natural Earth 1:50m Admin 0 - Countries, v5.1.2 (public domain).
${missing.length > 0 ? `// Not in Natural Earth at this scale, so not here: ${missing.join(', ')}.\n` : ''}
export const COUNTRY_BOUNDS: Record<string, [number, number, number, number]> = {
${lines.join('\n')}
};
`;

writeFileSync(outputFile, output);
console.log(`Wrote ${lines.length} countries to src/lib/country-bounds.ts.`);
if (missing.length > 0) console.log(`Missing: ${missing.join(', ')}`);
