// Run with: node --test tests/map-focus.test.cjs
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const ts = require('typescript');

// Compiles one of the app's TypeScript files so it runs here. `modules` stands
// in for the app files it imports.
function load(path, modules = {}) {
  const source = ts.transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const compiled = { exports: {} };
  const requireApp = (name) => {
    if (name in modules) return modules[name];
    throw new Error(`${path} imports ${name}, which this test doesn't provide`);
  };
  new Function('exports', 'module', 'require', source)(compiled.exports, compiled, requireApp);
  return compiled.exports;
}

const geo = load('src/lib/map-geo.ts');
const { areaFocus, cardsAround, focusAfterBack, NO_FOCUS, sameCards, shownFocus, westToEast } = load(
  'src/lib/map-focus.ts',
  { '@/lib/map-geo': geo },
);

// Only the fields the focus rules look at.
function place(id, latitude, longitude) {
  return { id, latitude, longitude };
}

const GENEVA = place('geneva', 46.2044, 6.1432);
const LAUSANNE = place('lausanne', 46.5197, 6.6323);
const ANNECY = place('annecy', 45.8992, 6.1294);
const PARIS = place('paris', 48.8566, 2.3522);
const NOWHERE = { id: 'nowhere' }; // posted without a location

function byId(...places) {
  return new Map(places.map((p) => [p.id, p]));
}

test('shows nothing when nothing is focused, or when the focused place is filtered out', () => {
  assert.deepEqual(shownFocus(NO_FOCUS, byId(GENEVA)), { kind: 'none' });
  assert.deepEqual(shownFocus({ kind: 'place', placeId: 'geneva' }, byId(LAUSANNE)), { kind: 'none' });
  // A place with no location can't be shown on the map.
  assert.deepEqual(shownFocus({ kind: 'place', placeId: 'nowhere' }, byId(NOWHERE)), { kind: 'none' });
  const area = { kind: 'area', cardIds: ['geneva', 'lausanne'], selectedId: 'geneva' };
  assert.deepEqual(shownFocus(area, byId(LAUSANNE)), { kind: 'none' });
});

test('shows a focused place, and an area as its cards with the picked place always among them', () => {
  assert.deepEqual(shownFocus({ kind: 'place', placeId: 'geneva' }, byId(GENEVA)), { kind: 'place', place: GENEVA });

  // Cards whose places were filtered out drop out of the row, in order.
  const area = { kind: 'area', cardIds: ['annecy', 'geneva', 'lausanne'], selectedId: 'geneva' };
  assert.deepEqual(shownFocus(area, byId(GENEVA, LAUSANNE)), { kind: 'area', place: GENEVA, cards: [GENEVA, LAUSANNE] });

  // The picked place gets a card even if the row was worked out without it.
  const without = { kind: 'area', cardIds: ['lausanne'], selectedId: 'geneva' };
  assert.deepEqual(shownFocus(without, byId(GENEVA, LAUSANNE)).cards, [LAUSANNE, GENEVA]);
});

test("opening a group lists its places west to east and picks the first, the group's heaviest", () => {
  const places = byId(GENEVA, LAUSANNE, ANNECY, NOWHERE);
  // Groups list their places heaviest first; Lausanne leads this one.
  assert.deepEqual(areaFocus(['lausanne', 'annecy', 'geneva', 'nowhere'], places, 6.3), {
    kind: 'area',
    cardIds: ['annecy', 'geneva', 'lausanne'],
    selectedId: 'lausanne',
  });
  assert.equal(areaFocus(['nowhere'], places, 0), null);
});

test('Back to the cards keeps the place you were looking at picked', () => {
  const cards = { kind: 'area', cardIds: ['annecy', 'geneva', 'lausanne'], selectedId: 'lausanne' };
  assert.deepEqual(focusAfterBack(cards, { kind: 'place', placeId: 'geneva' }), { ...cards, selectedId: 'geneva' });
  // A place that isn't one of the cards (you tapped another pin) leaves the pick as it was.
  assert.equal(focusAfterBack(cards, { kind: 'place', placeId: 'paris' }), cards);
  assert.equal(focusAfterBack(NO_FOCUS, { kind: 'place', placeId: 'geneva' }), NO_FOCUS);
});

test('cards follow the map: the places on screen or near it, plus the picked one wherever it is', () => {
  // Half a degree each way around Geneva; a margin of 0.2 reaches 0.35 degrees from the middle.
  const region = { latitude: 46.2, longitude: 6.14, latitudeDelta: 0.5, longitudeDelta: 0.5 };
  const places = [GENEVA, LAUSANNE, ANNECY, PARIS, NOWHERE];
  assert.deepEqual(cardsAround(places, region, 'geneva', 0.2), ['annecy', 'geneva']);
  // Paris is far away, but it's the picked place, so its card stays.
  assert.deepEqual(cardsAround(places, region, 'paris', 0.2), ['paris', 'annecy', 'geneva']);
});

test('west to east goes the short way round, across the date line', () => {
  const at = (id, latitude, longitude) => ({ id, at: { latitude, longitude } });
  // Seen from 179.9°E, 178°E and 179.5°E are just west and 179.5°W is just east.
  assert.deepEqual(westToEast([at('samoa', -14, -179.5), at('fiji', -17, 178), at('reef', -16, 179.5)], 179.9), [
    'fiji',
    'reef',
    'samoa',
  ]);
  // Places in a line north to south read from the top.
  assert.deepEqual(westToEast([at('south', 45, 6), at('north', 47, 6)], 6), ['north', 'south']);
});

test('tells when a row of cards is unchanged', () => {
  assert.equal(sameCards(['a', 'b'], ['a', 'b']), true);
  assert.equal(sameCards(['a', 'b'], ['b', 'a']), false);
  assert.equal(sameCards(['a'], ['a', 'b']), false);
});
