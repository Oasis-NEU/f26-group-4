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
  apartZoom,
  buildClusterIndex,
  cameraFromRegion,
  cameraToFit,
  cameraToShowAll,
  clustersAt,
  coordinatesOf,
  distanceMeters,
  formatDistance,
  isNearRegion,
  latitudeFromMercatorY,
  longitudeOffset,
  MAX_CLUSTER_ZOOM,
  mercatorCenter,
  mercatorY,
  offsetByPixels,
  pixelsPerWorld,
  pixelsPerWorldAtZoom,
  regionForCamera,
  regionForZoom,
  screenPoint,
  stepsStillBehind,
  zoomFromRegion,
} = compiled.exports;

const GENEVA = { latitude: 46.2044, longitude: 6.1432 };
const LAUSANNE = { latitude: 46.5197, longitude: 6.6323 };

// The six places in the shared project's demo data (supabase/seed/20_places.sql).
const DEMO = [
  { id: 'chamonix', latitude: 45.9237, longitude: 6.8694, weight: 4.6 },
  { id: 'deux-alpes', latitude: 45.011, longitude: 6.122, weight: 4.7 },
  { id: 'geneva', latitude: 46.2093, longitude: 6.149, weight: 4.2 },
  { id: 'florence-trattoria', latitude: 43.7735, longitude: 11.244, weight: 4.3 },
  { id: 'florence-garden', latitude: 43.7637, longitude: 11.2582, weight: 4.4 },
  { id: 'berlin', latitude: 52.532, longitude: 13.383, weight: 3.5 },
];
// The part of an iPhone's Map left for places with the cards up: 402pt wide
// and about 386pt tall, less 56pt kept clear on every side.
const PHONE_AREA = { width: 290, height: 274 };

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

test('turns Mercator y back into the same latitude', () => {
  for (const latitude of [-60, -12.5, 0, 46.2, 78]) {
    assert.ok(Math.abs(latitudeFromMercatorY(mercatorY(latitude)) - latitude) < 1e-9);
  }
});

test('works out the zoom from the region the map reports, and back', () => {
  // A 390pt-wide map showing 1.4 degrees of longitude.
  const region = { ...GENEVA, latitudeDelta: 1, longitudeDelta: 1.4 };
  assert.ok(Math.abs(pixelsPerWorld(region, 390) - (390 * 360) / 1.4) < 1e-6);
  // Zoomed out past the whole world, it stops at one world per screen.
  assert.equal(pixelsPerWorld({ ...GENEVA, latitudeDelta: 170, longitudeDelta: 720 }, 390), 390);
  assert.equal(pixelsPerWorldAtZoom(1), 512);
  // A camera move to zoom 10.3 is read back as zoom 10.3.
  const target = regionForZoom(GENEVA, 10.3, 390);
  assert.ok(Math.abs(zoomFromRegion(target, 390) - 10.3) < 1e-9);
  assert.equal(target.latitude, GENEVA.latitude);
  // The latitude span stays small, so the width decides the zoom.
  assert.ok(target.latitudeDelta < target.longitudeDelta);
});

test('reads a camera back from the region it was asked for', () => {
  const camera = cameraFromRegion(regionForZoom(GENEVA, 13, 390), 390);
  assert.equal(camera.latitude, GENEVA.latitude);
  assert.equal(camera.longitude, GENEVA.longitude);
  assert.ok(Math.abs(camera.zoom - 13) < 1e-9);
});

test('works out the region a camera shows, for when the map never reports it', () => {
  const size = { width: 402, height: 791 };
  const camera = { ...GENEVA, zoom: 7 };
  const region = regionForCamera(camera, size);
  // The same middle, and read back as the same zoom.
  assert.equal(region.latitude, GENEVA.latitude);
  assert.equal(region.longitude, GENEVA.longitude);
  assert.ok(Math.abs(zoomFromRegion(region, size.width) - 7) < 1e-9);
  // As tall as the map: places near its top and bottom edges are on screen,
  // and one a screen further down isn't. (isNearRegion treats the region as
  // even above and below its middle, which Mercator isn't quite, hence the
  // 20pt in from each edge.)
  const world = pixelsPerWorldAtZoom(7);
  const down = (dy) => ({ latitude: latitudeFromMercatorY(mercatorY(GENEVA.latitude) + dy / world), longitude: GENEVA.longitude });
  assert.equal(isNearRegion(down(-size.height / 2 + 20), region, 0), true);
  assert.equal(isNearRegion(down(size.height / 2 - 20), region, 0), true);
  assert.equal(isNearRegion(down(size.height), region, 0), false);
});

test('finds where a place is drawn on screen', () => {
  const size = { width: 390, height: 760 };
  const camera = { ...GENEVA, zoom: 13 };
  assert.deepEqual(screenPoint(GENEVA, camera, size), { x: 195, y: 380 });
  // A tenth of a degree east is a tenth of a degree's share of the world to the right.
  const east = screenPoint({ ...GENEVA, longitude: GENEVA.longitude + 0.1 }, camera, size);
  assert.ok(Math.abs(east.x - (195 + (0.1 / 360) * pixelsPerWorldAtZoom(13))) < 1e-6);
  // North is up the screen; across the date line is the short way round.
  assert.ok(screenPoint({ ...GENEVA, latitude: GENEVA.latitude + 0.01 }, camera, size).y < 380);
  const pacific = { latitude: 0, longitude: 179.99, zoom: 10 };
  assert.ok(screenPoint({ latitude: 0, longitude: -179.99 }, pacific, size).x > 195);
});

test('aims the camera so a place lands in the middle of what the screen leaves showing', () => {
  const size = { width: 390, height: 760 };
  // The search covers 160pt at the top, the preview 400pt at the bottom: the
  // free middle is 120pt above the centre of the map.
  const dy = (400 - 160) / 2;
  for (const zoom of [3, 9.5, 13]) {
    const aim = offsetByPixels(GENEVA, dy, zoom);
    assert.equal(aim.longitude, GENEVA.longitude);
    const drawn = screenPoint(GENEVA, { ...aim, zoom }, size);
    assert.ok(Math.abs(drawn.y - (380 - dy)) < 1e-6, `zoom ${zoom}: drawn at ${drawn.y}`);
    assert.ok(Math.abs(drawn.x - 195) < 1e-9);
  }
  // Nothing covered, nothing moves.
  assert.ok(Math.abs(offsetByPixels(GENEVA, 0, 13).latitude - GENEVA.latitude) < 1e-9);
  // It never aims past the top or bottom of the world.
  assert.ok(offsetByPixels({ latitude: 84, longitude: 0 }, -1e9, 2).latitude <= 85.06);
});

test("finds the middle of a region the way Google Maps reports it", () => {
  // Google gives the average of the top and bottom latitudes. Zoomed far
  // out, the real middle of the screen is well north of that, because the
  // map stretches towards the pole: here the equator to 80°N centres near 57°N.
  const google = { latitude: 40, longitude: 0, latitudeDelta: 80, longitudeDelta: 200 };
  const middle = mercatorCenter(google);
  assert.ok(middle.latitude > 55 && middle.latitude < 59, `got ${middle.latitude}`);
  // It is halfway between the top and the bottom on the map itself.
  const top = mercatorY(80);
  const bottom = mercatorY(0);
  assert.ok(Math.abs(mercatorY(middle.latitude) - (top + bottom) / 2) < 1e-12);
  // Zoomed into a city, the two agree to well under a metre.
  const city = mercatorCenter({ ...GENEVA, latitudeDelta: 0.05, longitudeDelta: 0.05 });
  assert.ok(distanceMeters(city, GENEVA) < 1);
});

test('forgets the steps Back would have to zoom in to reach', () => {
  const steps = [3, 6, 10].map((zoom) => ({ camera: { ...GENEVA, zoom } }));
  // Still further in than every step: keep them all, the same list.
  assert.equal(stepsStillBehind(steps, 13), steps);
  // Zoomed out by hand to 8: the zoom-10 step would mean zooming back in.
  assert.deepEqual(stepsStillBehind(steps, 8).map((step) => step.camera.zoom), [3, 6]);
  // Out as far as the zoom-6 step (or nearly): it goes too.
  assert.deepEqual(stepsStillBehind(steps, 6.2).map((step) => step.camera.zoom), [3]);
  assert.deepEqual(stepsStillBehind(steps, 1), []);
});

test('measures longitude the short way round the world', () => {
  assert.equal(longitudeOffset(10, 0), 10);
  assert.equal(longitudeOffset(-170, 170), 20);
  assert.equal(longitudeOffset(170, -170), -20);
});

test('knows which places are on screen or just off it', () => {
  const region = { ...GENEVA, latitudeDelta: 1, longitudeDelta: 1 };
  const east = (degrees) => ({ latitude: GENEVA.latitude, longitude: GENEVA.longitude + degrees });
  assert.equal(isNearRegion(east(0.4), region, 0.2), true); // on screen
  assert.equal(isNearRegion(east(0.65), region, 0.2), true); // just off, within a fifth of a screen
  assert.equal(isNearRegion(east(0.8), region, 0.2), false); // too far
  assert.equal(isNearRegion({ latitude: GENEVA.latitude + 0.8, longitude: GENEVA.longitude }, region, 0.2), false);
  // Zoomed out to the whole world, every longitude counts.
  assert.equal(isNearRegion(east(170), { ...GENEVA, latitudeDelta: 140, longitudeDelta: 360 }, 0.2), true);
});

test('groups places that would overlap, and splits them as you zoom in', () => {
  const points = [
    { id: 'cafe', latitude: 46.208, longitude: 6.147, weight: 4.1 },
    { id: 'friends-cafe', latitude: 46.214, longitude: 6.156, weight: 104.7 },
    { id: 'lausanne', ...LAUSANNE, weight: 4.4 },
  ];
  const index = buildClusterIndex(points, 56);

  // Zoomed right out, all three share a pin, led by the friend's place.
  const all = clustersAt(index, 5);
  assert.equal(all.length, 1);
  assert.deepEqual(all[0].ids, ['friends-cafe', 'lausanne', 'cafe']);
  // The pin sits in the middle of its places.
  assert.ok(all[0].latitude > 46.208 && all[0].latitude < LAUSANNE.latitude);

  // Zooming to where the group splits shows the two smaller groups it was made of.
  const split = clustersAt(index, all[0].expansionZoom);
  assert.equal(split.length, 2);
  const geneva = split.find((group) => group.ids.length === 2);
  assert.deepEqual(geneva.ids, ['friends-cafe', 'cafe']);
  // One level further out, they were still together.
  assert.equal(clustersAt(index, all[0].expansionZoom - 1).length, 1);

  // The Geneva pair splits too, further in, and then everything has its own pin.
  assert.equal(clustersAt(index, geneva.expansionZoom).length, 3);
  assert.equal(clustersAt(index, geneva.expansionZoom - 1).length, 2);
  assert.equal(clustersAt(index, MAX_CLUSTER_ZOOM + 1).length, 3);

  // Pinching within a level doesn't change anything.
  assert.deepEqual(clustersAt(index, 9.9), clustersAt(index, 9));
  assert.deepEqual(clustersAt(buildClusterIndex([], 56), 9), []);
});

test('never moves a place to a different group when zooming in', () => {
  // 80 places scattered over a city-sized area, from a fixed seed.
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const points = Array.from({ length: 80 }, (_, i) => ({
    id: `p${i}`,
    latitude: 46.1 + random() * 0.4,
    longitude: 6.0 + random() * 0.6,
    weight: random() * 5,
  }));
  const index = buildClusterIndex(points, 56);

  for (let zoom = 0; zoom <= MAX_CLUSTER_ZOOM; zoom++) {
    const groupOf = new Map();
    clustersAt(index, zoom).forEach((group, i) => group.ids.forEach((id) => groupOf.set(id, i)));
    // Every group one level in sits wholly inside one group at this level.
    for (const inner of clustersAt(index, zoom + 1)) {
      const outer = new Set(inner.ids.map((id) => groupOf.get(id)));
      assert.equal(outer.size, 1, `zoom ${zoom + 1} group ${inner.ids.join(',')} came from more than one group`);
    }
  }
});

test('keeps places at the same spot together, however far in you zoom', () => {
  const points = [
    { id: 'cafe', latitude: 46.2093, longitude: 6.149, weight: 4.2 },
    { id: 'terrace', latitude: 46.2094, longitude: 6.1491, weight: 4.0 }, // about 14 m away
    { id: 'park', latitude: 46.2, longitude: 6.145, weight: 4.1 }, // about 1 km away
  ];
  const index = buildClusterIndex(points, 56, { sameSpotMeters: 30 });

  const deepest = clustersAt(index, MAX_CLUSTER_ZOOM + 1);
  assert.deepEqual(deepest.map((group) => group.ids), [['cafe', 'terrace'], ['park']]);
  // Nothing splits them, and nothing splits a place on its own.
  assert.equal(deepest[0].expansionZoom, null);
  assert.equal(deepest[1].expansionZoom, null);
  // Without the rule, zooming in far enough separates them.
  assert.equal(clustersAt(buildClusterIndex(points, 56), MAX_CLUSTER_ZOOM + 1).length, 3);

  // Zoomed out, all three share a pin; the park is the one that comes away,
  // and that's as far apart as the café and its terrace will get.
  const all = clustersAt(index, 8);
  assert.equal(all.length, 1);
  assert.deepEqual(clustersAt(index, all[0].expansionZoom).map((group) => group.ids), [['cafe', 'terrace'], ['park']]);
  assert.equal(apartZoom(index, ['cafe', 'terrace', 'park']), all[0].expansionZoom);
  assert.equal(apartZoom(index, ['terrace']), all[0].expansionZoom);
});

test('knows how far in places have to go to come apart', () => {
  const index = buildClusterIndex(DEMO, 56, { sameSpotMeters: 30 });
  // The two in Florence are 1.4 km apart, so they're the last to separate.
  assert.equal(apartZoom(index, ['florence-trattoria', 'florence-garden']), 12);
  assert.equal(apartZoom(index, DEMO.map((point) => point.id)), 12);
  // The three in the Alps are 66 to 135 km apart.
  assert.equal(apartZoom(index, ['deux-alpes', 'chamonix', 'geneva']), 7);
  // A place on its own: as soon as nothing shares its pin.
  assert.equal(apartZoom(index, ['berlin']), 3);
  assert.equal(apartZoom(index, ['deux-alpes']), 6);
});

test('fits places inside the part of the screen left for them', () => {
  assert.equal(cameraToShowAll([], PHONE_AREA), null);
  // One place fits at any zoom, so the caller decides how far in.
  const one = cameraToShowAll([GENEVA], PHONE_AREA);
  assert.equal(one.zoom, Infinity);
  assert.ok(distanceMeters(one, GENEVA) < 0.01);

  const alps = DEMO.filter((point) => ['deux-alpes', 'chamonix', 'geneva'].includes(point.id));
  const camera = cameraToShowAll(alps, PHONE_AREA);
  const drawn = alps.map((point) => screenPoint(point, camera, PHONE_AREA));
  // Every place is inside the area...
  for (const { x, y } of drawn) {
    assert.ok(x > -1e-6 && x < PHONE_AREA.width + 1e-6 && y > -1e-6 && y < PHONE_AREA.height + 1e-6, `drawn at ${x}, ${y}`);
  }
  // ...and they reach across it one way or the other, so it's as far in as they fit.
  const across = (values) => Math.max(...values) - Math.min(...values);
  const tall = Math.abs(across(drawn.map((point) => point.y)) - PHONE_AREA.height) < 1e-6;
  const wide = Math.abs(across(drawn.map((point) => point.x)) - PHONE_AREA.width) < 1e-6;
  assert.ok(tall || wide);

  // Either side of the 180th meridian, it fits them the short way round.
  const fiji = cameraToShowAll([{ latitude: -17, longitude: 179 }, { latitude: -18, longitude: -179 }], PHONE_AREA);
  assert.ok(Math.abs(Math.abs(fiji.longitude) - 180) < 1e-9);
  assert.ok(fiji.zoom > 6);
});

test('opening a group spread over several countries fits it, not just where it first splits', () => {
  // Zoomed out, the five places in the Alps and Florence share one pin.
  const index = buildClusterIndex(DEMO, 56, { sameSpotMeters: 30 });
  const five = clustersAt(index, 3).find((group) => group.ids.length === 5);
  const pinsAt = (zoom) =>
    clustersAt(index, zoom)
      .filter((group) => group.ids.some((id) => five.ids.includes(id)))
      .map((group) => group.ids.length)
      .sort();
  // Where it first splits, the three in the Alps still share a pin.
  assert.deepEqual(pinsAt(five.expansionZoom), [2, 3]);
  // All five fit on a phone two levels further in, where Les Deux Alpes
  // (the heaviest, so the one picked) has a pin of its own.
  const fitted = cameraToShowAll(DEMO.filter((point) => five.ids.includes(point.id)), PHONE_AREA);
  assert.ok(fitted.zoom > five.expansionZoom + 2, `fits at ${fitted.zoom}`);
  assert.deepEqual(pinsAt(fitted.zoom), [1, 2, 2]);
});

test('fits the camera to a set of places', () => {
  assert.equal(cameraToFit([]), null);
  assert.deepEqual(cameraToFit([GENEVA]), { ...GENEVA, zoom: 5 });
  assert.equal(cameraToFit([GENEVA], { tightZoom: 9 }).zoom, 9);
  const wide = cameraToFit([GENEVA, { latitude: 35.68, longitude: 139.65 }], { minZoom: 1, maxZoom: 9 });
  assert.ok(wide.zoom >= 1 && wide.zoom < 3);
  assert.ok(Math.abs(wide.longitude - (6.1432 + 139.65) / 2) < 1e-9);
});

test('finds where a place is, if it was posted with a location', () => {
  assert.deepEqual(coordinatesOf({ id: 'x', latitude: 46.2, longitude: 6.1 }), { latitude: 46.2, longitude: 6.1 });
  // 0, 0 is a real spot (in the Gulf of Guinea), not a missing one.
  assert.deepEqual(coordinatesOf({ latitude: 0, longitude: 0 }), { latitude: 0, longitude: 0 });
  assert.equal(coordinatesOf({ latitude: 46.2 }), null);
  assert.equal(coordinatesOf(undefined), null);
});
