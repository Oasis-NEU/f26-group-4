// Run with: node --test tests/map-country-zoom.test.cjs
//
// Searching a country on the Map zooms to it even when it has no posts:
// finding the country from the search (src/lib/countries.ts), its box
// (src/lib/country-bounds.ts) and the camera that fits it (src/lib/map-camera.ts).
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const ts = require('typescript');

// Loads a file from src/lib as CommonJS, resolving its "./x" imports the same way.
const loaded = {};
function load(name) {
  if (loaded[name]) return loaded[name].exports;
  const file = path.join('src/lib', `${name}.ts`);
  const source = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const compiled = { exports: {} };
  loaded[name] = compiled;
  const localRequire = (request) => {
    if (request.startsWith('./')) return load(request.slice(2));
    throw new Error(`Unexpected import in ${file}: ${request}`);
  };
  new Function('exports', 'module', 'require', source)(compiled.exports, compiled, localRequire);
  return compiled.exports;
}

const { COUNTRIES, countryBounds, countryNamed, countryStartingWith, withThe } = load('countries');
const { cameraForBounds } = load('map-camera');

// An iPhone's map area, below the search bar and above the tab bar.
const PHONE = { width: 390, height: 600 };

function inside(camera, [south, west, north, east]) {
  const lng = camera.longitude < west ? camera.longitude + 360 : camera.longitude;
  return camera.latitude >= south && camera.latitude <= north && lng >= west && lng <= east;
}

test('every country the app knows has a box', () => {
  const missing = COUNTRIES.filter((country) => countryBounds(country.name) === undefined);
  assert.deepEqual(missing.map((country) => country.name), []);
});

test('the boxes are where the countries are', () => {
  // [south, west, north, east] -- a point well inside each country should be in its box.
  const inland = {
    Albania: [41.3, 19.8], // Tirana
    'United States': [39.1, -94.6], // Kansas City, not Alaska
    France: [46.6, 2.4],
    Peru: [-12.0, -77.0], // Lima
    Japan: [35.7, 139.7], // Tokyo
    Australia: [-25.3, 131.0],
  };
  for (const [name, [lat, lng]] of Object.entries(inland)) {
    const [south, west, north, east] = countryBounds(name);
    assert.ok(lat > south && lat < north && lng > west && lng < east, `${name} box misses ${lat}, ${lng}`);
  }

  // Far-off territories don't stretch the box: France stops before French
  // Guiana, the United States before Alaska, Spain before the Canaries.
  assert.ok(countryBounds('France')[1] > -6);
  assert.ok(countryBounds('United States')[2] < 50);
  assert.ok(countryBounds('Spain')[0] > 35);
});

test('a search names a country in full, ignoring case, spaces and accents', () => {
  assert.equal(countryNamed('peru')?.name, 'Peru');
  assert.equal(countryNamed('  New Zealand ')?.name, 'New Zealand');
  assert.equal(countryNamed('Paris'), undefined);
  assert.equal(countryNamed(''), undefined);
});

test('the start of a name only counts from three letters', () => {
  assert.equal(countryStartingWith('per')?.name, 'Peru');
  assert.equal(countryStartingWith('pa'), undefined); // you might be typing "Paris"
  assert.equal(countryStartingWith('zzz'), undefined);
});

test('the camera fits the country and looks at its middle', () => {
  const france = cameraForBounds(countryBounds('France'), PHONE);
  assert.ok(inside(france, countryBounds('France')));
  assert.ok(france.zoom > 4 && france.zoom < 6.5, `France at zoom ${france.zoom}`);

  // Bigger countries zoom out further; tiny ones in, up to a limit.
  const russia = cameraForBounds(countryBounds('Russia'), PHONE);
  const malta = cameraForBounds(countryBounds('Malta'), PHONE);
  const vatican = cameraForBounds(countryBounds('Vatican City'), PHONE);
  assert.ok(russia.zoom < france.zoom && france.zoom < malta.zoom);
  assert.ok(vatican.zoom <= 10);
});

test('a country across the date line is looked at the short way round', () => {
  const fiji = cameraForBounds(countryBounds('Fiji'), PHONE);
  // Fiji is around 178-180 east, not somewhere in the middle of the Atlantic.
  assert.ok(Math.abs(fiji.longitude) > 170, `Fiji at longitude ${fiji.longitude}`);
  assert.ok(fiji.latitude < -15 && fiji.latitude > -20);
});

test('the note says "the" where English does', () => {
  assert.equal(withThe('Netherlands'), 'the Netherlands');
  assert.equal(withThe('Peru'), 'Peru');
});
