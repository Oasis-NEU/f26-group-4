// Run with: node --test tests/explore-tile-titles.test.cjs
//
// The words on the Explore tiles ("Skiing in France") and the collection
// sentences that come from the same rules (src/lib/collection-rules.ts), and
// how the tiles are built from places (src/lib/suggestions.ts).
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const ts = require('typescript');

// Loads a file from src/lib as CommonJS, resolving its "./x" imports the same
// way. Type-only imports ('@/types/...') are dropped by the compiler.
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

const { describeRules, describeRulesAsLimit } = load('collection-rules');
const { buildSuggestions } = load('suggestions');

// Only the fields the tiles look at.
function place(id, placeType, suitedFor, country, averageRating = 4) {
  return { id, placeType, suitedFor, country, city: '', averageRating, coverImage: `${id}.jpg` };
}

test('a tag says who a place suits, but a tile says what you would do there', () => {
  assert.equal(describeRules({ vibes: ['skiers'], countries: ['France'] }), 'Skiing in France');
  assert.equal(describeRules({ vibes: ['solo'], countries: ['Italy'] }), 'Solo travel in Italy');
  assert.equal(describeRules({ vibes: ['families'], countries: ['Italy'] }), 'Family trips in Italy');
  assert.equal(describeRules({ vibes: ['couples'], countries: ['Italy'] }), 'Date spots in Italy');
  assert.equal(describeRules({ vibes: ['groups'], countries: ['Italy'] }), 'Group trips in Italy');
  assert.equal(describeRules({ vibes: ['friends'], countries: ['Spain'] }), 'Friend trips in Spain');
  assert.equal(describeRules({ vibes: ['budget'], countries: ['Germany'] }), 'Budget travel in Germany');
  assert.equal(describeRules({ vibes: ['remote work'], countries: ['Switzerland'] }), 'Remote work in Switzerland');
  assert.equal(describeRules({ vibes: ['adventure'], countries: ['France'] }), 'Adventure in France');
  assert.equal(describeRules({ vibes: ['photography'], countries: ['France'] }), 'Photography in France');
});

test('a tag nobody has given words to still reads as itself', () => {
  // People add their own tags, and most of them are already activities.
  assert.equal(describeRules({ vibes: ['surfing'], countries: ['Portugal'] }), 'Surfing in Portugal');
  assert.equal(describeRules({ vibes: ['Skiers'], countries: ['France'] }), 'Skiing in France');
});

test('kinds of place are plural, and "other" is still English', () => {
  assert.equal(describeRules({ placeTypes: ['cafe'], countries: ['France'] }), 'Cafes in France');
  assert.equal(describeRules({ placeTypes: ['other'], countries: ['France'] }), 'Other places in France');
  assert.equal(describeRules({ placeTypes: ['bar'], countries: ['Japan'] }), 'Bars in Japan');
  assert.equal(describeRules({ placeTypes: ['cafe', 'bar'], countries: ['Japan'] }), 'Cafes · Bars in Japan');
  assert.equal(describeRules({ regions: ['Europe'] }), 'Anything in Europe');
  assert.equal(describeRules({ vibes: ['skiers'] }), 'Skiing anywhere');
  assert.equal(describeRules({}), '');
});

test('countries and regions that take "the" get it', () => {
  assert.equal(describeRules({ placeTypes: ['cafe'], countries: ['United States'] }), 'Cafes in the United States');
  assert.equal(describeRules({ countries: ['United Kingdom'] }), 'Anything in the United Kingdom');
  assert.equal(describeRules({ vibes: ['budget'], regions: ['Middle East'] }), 'Budget travel in the Middle East');
  assert.equal(describeRules({ placeTypes: ['cafe'], countries: ['France'] }), 'Cafes in France');
  assert.equal(describeRulesAsLimit({ countries: ['Netherlands'] }), 'in the Netherlands');
});

test('the sub-collection sentence uses the tag itself', () => {
  // "Only places ___ can land in here."
  assert.equal(describeRulesAsLimit({ countries: ['France'] }), 'in France');
  assert.equal(describeRulesAsLimit({ placeTypes: ['cafe'] }), 'that are Cafes');
  assert.equal(describeRulesAsLimit({ placeTypes: ['cafe'], countries: ['Japan'] }), 'that are Cafes in Japan');
  assert.equal(describeRulesAsLimit({ vibes: ['skiers'], countries: ['France'] }), 'suited for skiers in France');
  assert.equal(
    describeRulesAsLimit({ placeTypes: ['cafe'], vibes: ['remote work'] }),
    'that are Cafes suited for remote work',
  );
  assert.equal(describeRulesAsLimit({}), '');
});

test('two tags that read the same make one tile with the places from both', () => {
  const places = [
    place('chamonix', 'cafe', ['skiers'], 'France', 4),
    place('tignes', 'sport', ['skiing'], 'France', 5),
    place('both', 'excursion', ['skiers', 'skiing'], 'France', 3),
  ];
  const skiing = buildSuggestions(places).filter((s) => s.title === 'Skiing in France');

  assert.equal(skiing.length, 1);
  assert.equal(skiing[0].placeCount, 3); // the place with both tags counts once
  assert.deepEqual([...skiing[0].rules.vibes].sort(), ['skiers', 'skiing']);
  assert.equal(skiing[0].coverImage, 'tignes.jpg'); // the best-rated of all three
});

test('a kind of place and a vibe with the same words are not merged', () => {
  // Their rules narrow each other, so a merged tile would match nothing.
  const places = [place('louvre', 'museum', [], 'France'), place('orsay', 'garden', ['museums'], 'France')];
  const museums = buildSuggestions(places).filter((s) => s.title === 'Museums in France');

  assert.equal(museums.length, 1);
  assert.deepEqual(museums[0].rules, { placeTypes: ['museum'], countries: ['France'] });
});
