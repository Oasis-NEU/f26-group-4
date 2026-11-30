// Run with: node --test tests/for-you-rating.test.cjs
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const ts = require('typescript');
const source = ts.transpileModule(readFileSync('src/lib/for-you-rating.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const compiled = { exports: {} };
new Function('exports', 'module', source)(compiled.exports, compiled);
const { forYouRating } = compiled.exports;

// Only the three fields the rating looks at.
function place(averageRating, suitedFor) {
  return { averageRating, suitedFor };
}

test('hides the badge when there is nothing honest to say', () => {
  // You picked no interests.
  assert.equal(forYouRating(place(4, ['hiking']), []), undefined);
  // Nobody has rated the place, so there's no starting point.
  assert.equal(forYouRating(place(0, ['hiking']), ['hiking']), undefined);
  // The place has no tags, so it can't be compared to you at all.
  assert.equal(forYouRating(place(4, []), ['hiking']), undefined);
});

test('everything it is tagged with is you: average plus the full nudge', () => {
  assert.equal(forYouRating(place(4, ['hiking', 'solo']), ['hiking', 'solo']), 4.6);
});

test('none of its tags are you: average minus the full nudge', () => {
  assert.equal(forYouRating(place(4, ['nightlife', 'bars']), ['hiking']), 3.4);
});

test('half its tags are you: the average, unchanged', () => {
  assert.equal(forYouRating(place(4, ['hiking', 'bars']), ['hiking']), 4);
});

test('counts the share of THE PLACE\'S tags, not of your interests', () => {
  // You have ten interests and the place matches its one tag. That's a full
  // match -- the place shouldn't be marked down for not being all ten.
  const many = ['hiking', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
  assert.equal(forYouRating(place(4, ['hiking']), many), 4.6);
});

test('the two tag lists spelling things differently does not break matching', () => {
  // interests use dashes ('remote-work'), suited_for_tags use spaces
  // ('remote work'). See docs/tags-and-filters.md, "Two slug styles".
  assert.equal(forYouRating(place(4, ['remote work']), ['remote-work']), 4.6);
  assert.equal(forYouRating(place(4, ['Street Food']), ['street-food']), 4.6);
});

test('stays inside 1 to 5', () => {
  assert.equal(forYouRating(place(4.8, ['hiking']), ['hiking']), 5);
  assert.equal(forYouRating(place(1.2, ['bars']), ['hiking']), 1);
});
