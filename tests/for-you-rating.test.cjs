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

// Only the fields the rating looks at.
function place(averageRating, suitedFor) {
  return { averageRating, suitedFor };
}

// Enough interests to clear the bar, none of which match anything below.
const ENOUGH = ['reading', 'knitting', 'chess'];

// The guess, or null if it said it needs more info.
function guess(result) {
  return result.kind === 'rating' ? result.value : null;
}

test('says it needs more info rather than hiding, and says why', () => {
  // Fewer than three interests doesn't describe anyone's taste.
  const noInterests = forYouRating(place(4, ['hiking', 'solo']), ['hiking']);
  assert.equal(noInterests.kind, 'needsMoreInfo');
  assert.match(noInterests.reason, /interests/i);

  // Nobody has rated it, so there's no starting point.
  const noRatings = forYouRating(place(0, ['hiking', 'solo']), ENOUGH);
  assert.equal(noRatings.kind, 'needsMoreInfo');
  assert.match(noRatings.reason, /no ratings/i);

  // One tag is close to a coin flip, so it isn't enough either.
  const thinPlace = forYouRating(place(4, ['hiking']), ENOUGH);
  assert.equal(thinPlace.kind, 'needsMoreInfo');
  assert.match(thinPlace.reason, /this place/i);

  // No tags at all, same answer.
  assert.equal(forYouRating(place(4, []), ENOUGH).kind, 'needsMoreInfo');
});

test('every reason is a sentence worth reading out', () => {
  const results = [
    forYouRating(place(4, ['hiking', 'solo']), []),
    forYouRating(place(0, ['hiking', 'solo']), ENOUGH),
    forYouRating(place(4, ['hiking']), ENOUGH),
  ];
  for (const result of results) {
    assert.equal(result.kind, 'needsMoreInfo');
    assert.ok(result.reason.length > 10, 'reason should explain itself');
    assert.ok(result.reason.endsWith('.'), 'reason should be a sentence');
  }
});

test('everything it is tagged with is you: average plus the full nudge', () => {
  assert.equal(guess(forYouRating(place(4, ['hiking', 'solo']), ['hiking', 'solo', 'chess'])), 4.6);
});

test('none of its tags are you: average minus the full nudge', () => {
  assert.equal(guess(forYouRating(place(4, ['nightlife', 'bars']), ENOUGH)), 3.4);
});

test('half its tags are you: the average, unchanged', () => {
  assert.equal(guess(forYouRating(place(4, ['hiking', 'bars']), ['hiking', 'chess', 'reading'])), 4);
});

test("counts the share of THE PLACE'S tags, not of your interests", () => {
  // Ten interests, and the place's two tags are both among them. That's a full
  // match -- the place shouldn't be marked down for not being all ten.
  const many = ['hiking', 'solo', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  assert.equal(guess(forYouRating(place(4, ['hiking', 'solo']), many)), 4.6);
});

test('the two tag lists spelling things differently does not break matching', () => {
  // interests use dashes ('remote-work'), suited_for_tags use spaces
  // ('remote work'). See docs/tags-and-filters.md, "Two slug styles".
  assert.equal(guess(forYouRating(place(4, ['remote work', 'Street Food']), ['remote-work', 'street-food', 'chess'])), 4.6);
});

test('stays inside 1 to 5', () => {
  assert.equal(guess(forYouRating(place(4.8, ['hiking', 'solo']), ['hiking', 'solo', 'chess'])), 5);
  assert.equal(guess(forYouRating(place(1.2, ['bars', 'nightlife']), ENOUGH)), 1);
});
