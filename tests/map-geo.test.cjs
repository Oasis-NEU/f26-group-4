// Run with: node --test tests/map-geo.test.cjs
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const ts = require('typescript');
const source = ts.transpileModule(readFileSync('src/lib/map-geo.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const compiled = { exports: {} };
new Function('exports', 'module', source)(compiled.exports, compiled);
const {
  cameraToFit,
  centerToShowPointAt,
  clusterPoints,
  distanceMeters,
  formatDistance,
  latitudeFromMercatorY,
  mercatorY,
  pixelsPerWorld,
  pixelsPerWorldAtZoom,
  spanMeters,
} = compiled.exports;

const GENEVA = { latitude: 46.2044, longitude: 6.1432 };
const LAUSANNE = { latitude: 46.5197, longitude: 6.6323 };

test('measures the distance between two cities', () => {
  const km = distanceMeters(GENEVA, LAUSANNE) / 1000;
  assert.ok(km > 49 && km < 53, `Geneva to Lausanne should be about 51 km, got ${km}`);
  assert.equal(distanceMeters(GENEVA, GENEVA), 0);
});

test('formats distances the way the cards show them', () => {
  assert.equal(formatDistance(4), '10 m away');
  assert.equal(formatDistance(846), '850 m away');
  assert.equal(formatDistance(1234), '1.2 km away');
  assert.equal(formatDistance(68_400), '68 km away');
});

test('spans a group of points corner to corner', () => {
  assert.equal(spanMeters([GENEVA]), 0);
  assert.ok(spanMeters([GENEVA, LAUSANNE]) > 49_000);
});

test('turns Mercator y back into the same latitude', () => {
  for (const latitude of [-60, -12.5, 0, 46.2, 78]) {
    assert.ok(Math.abs(latitudeFromMercatorY(mercatorY(latitude)) - latitude) < 1e-9);
  }
});

test('works out the zoom from the region the map reports', () => {
  // A 390pt-wide map showing 1.4 degrees of longitude.
  const region = { ...GENEVA, latitudeDelta: 1, longitudeDelta: 1.4 };
  assert.ok(Math.abs(pixelsPerWorld(region, 390) - (390 * 360) / 1.4) < 1e-6);
  // Zoomed out past the whole world, it stops at one world per screen.
  assert.equal(pixelsPerWorld({ ...GENEVA, latitudeDelta: 170, longitudeDelta: 720 }, 390), 390);
  assert.equal(pixelsPerWorldAtZoom(1), 512);
});

test('clusters places that would overlap, and splits them when zoomed in', () => {
  const points = [
    { id: 'cafe', latitude: 46.208, longitude: 6.147, weight: 4.1 },
    { id: 'friends-cafe', latitude: 46.214, longitude: 6.156, weight: 104.7 },
    { id: 'lausanne', ...LAUSANNE, weight: 4.4 },
  ];
  // Zoomed out to the region: the two Geneva places share a pin, Lausanne has its own.
  const region = pixelsPerWorldAtZoom(9);
  const far = clusterPoints(points, region, 56);
  assert.equal(far.length, 2);
  const geneva = far.find((c) => c.ids.length === 2);
  // The friend's place is the face of the group, and the pin sits on it.
  assert.deepEqual(geneva.ids, ['friends-cafe', 'cafe']);
  assert.equal(geneva.latitude, 46.214);
  // At street level everything has room.
  assert.equal(clusterPoints(points, pixelsPerWorldAtZoom(17), 56).length, 3);
  assert.deepEqual(clusterPoints([], region, 56), []);
});

test('moves the camera so a point lands above the cards', () => {
  const mapHeight = 700;
  const region = { latitude: 46, longitude: 6.5, latitudeDelta: 2, longitudeDelta: 2 };
  const target = { latitude: 46.3, longitude: 6.2 };
  const center = centerToShowPointAt(target, region, mapHeight, 260);
  assert.equal(center.longitude, 6.2);
  // Project the target with the new centre: it should sit 260pt from the top.
  const top = mercatorY(region.latitude + 1);
  const bottom = mercatorY(region.latitude - 1);
  const pointsPerWorld = mapHeight / (bottom - top);
  const y = mapHeight / 2 + (mercatorY(target.latitude) - mercatorY(center.latitude)) * pointsPerWorld;
  assert.ok(Math.abs(y - 260) < 0.01, `expected 260, got ${y}`);
});

test('fits the camera to a set of places', () => {
  assert.equal(cameraToFit([]), null);
  assert.deepEqual(cameraToFit([GENEVA]), { ...GENEVA, zoom: 5 });
  assert.equal(cameraToFit([GENEVA], { tightZoom: 9 }).zoom, 9);
  const wide = cameraToFit([GENEVA, { latitude: 35.68, longitude: 139.65 }], { minZoom: 1, maxZoom: 9 });
  assert.ok(wide.zoom >= 1 && wide.zoom < 3);
  assert.ok(Math.abs(wide.longitude - (6.1432 + 139.65) / 2) < 1e-9);
});
