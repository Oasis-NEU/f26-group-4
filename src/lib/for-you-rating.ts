import type { Place } from '@/types/place';

// The "For you" rating: what we think YOU would rate this place, out of 5.
//
// WHAT THE NUMBER MEANS
//
// It's a guess at the rating you'd give, not a "how well does this match you"
// percentage. That's the same thing Beli does, and it's what the design asks
// for: docs/design/reference/components/ratings.png shows all three badges the
// same shape, and RatingBadge draws a star and one decimal place. A percentage
// would need a different badge and would break the set of three.
//
// HOW IT'S WORKED OUT
//
// Everyone's average rating is the starting point, because it's the best
// information we have about a place. Then it gets nudged up or down depending
// on how much the place's "suited for" tags overlap with the interests on your
// profile. Those two lists are one shared vocabulary -- see the comment at the
// top of src/services/tags.ts -- which is what makes comparing them fair.
//
//   a place tagged with nothing you like   -> average - 0.6
//   half its tags are things you like      -> average, unchanged
//   everything it's tagged with is you     -> average + 0.6
//
// WHY THE NUDGE IS SMALL
//
// 0.6 of a star, at most. A place 200 people rated 4.8 is probably good even
// if its tags aren't your usual thing, and tags are a thin signal -- a place
// has maybe three of them. A bigger nudge would mean the badge disagreeing
// loudly with the average on weak evidence, which reads as broken rather than
// personal.
//
// WHAT IT DOESN'T USE YET
//
// Your saves, who you follow, and how you've rated places with these tags
// before. All of those are better signals than a list of interests you picked
// once at sign-up, but they live in the database and this runs on the phone.
// If this turns out to be worth keeping, the honest home for it is a
// for_you_rating(place) function next to average_rating and friends_rating --
// which is a migration, so it's the tech lead's call.

// At most this much of a star away from the average, in either direction.
const MOST_IT_CAN_MOVE = 0.6;

// The two tag lists don't spell things the same way: a profile's interests use
// dashes ('street-food') and a place's tags use spaces ('remote work'). Both
// go through this before they're compared, so the spelling stops mattering.
// There's a note about joining the two tables in docs/data-layer.md.
export function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/[\s_]+/g, '-');
}

// What you'd probably rate this place, or undefined when we can't honestly
// say. Returning undefined hides the badge, which is the right outcome: a made
// up number next to two real ones is worse than one fewer number.
export function forYouRating(place: Place, myTagSlugs: string[]): number | undefined {
  // Nothing to go on. Someone who skipped interests at sign-up gets no badge
  // rather than a fake one.
  if (myTagSlugs.length === 0) {
    return undefined;
  }

  // A place nobody has rated has no starting point.
  if (!place.averageRating) {
    return undefined;
  }

  // A place with no tags can't be compared to your interests at all. This is
  // most places right now, which is why the badge will be rare until people
  // start tagging posts.
  if (place.suitedFor.length === 0) {
    return undefined;
  }

  const mine: string[] = [];
  for (const slug of myTagSlugs) {
    mine.push(normalizeTag(slug));
  }

  // How many of THIS PLACE'S tags are things you're into. Counted this way
  // round on purpose: a place tagged "hiking" shouldn't be punished for not
  // also being every other interest you have.
  let shared = 0;
  for (const tag of place.suitedFor) {
    if (mine.includes(normalizeTag(tag))) {
      shared += 1;
    }
  }

  const share = shared / place.suitedFor.length; // 0 to 1

  // 0 share pushes down by the full amount, 0.5 leaves it alone, 1 pushes up.
  const nudge = (share - 0.5) * 2 * MOST_IT_CAN_MOVE;

  const guess = place.averageRating + nudge;

  // Ratings are 1 to 5, so the guess has to be too.
  if (guess < 1) return 1;
  if (guess > 5) return 5;
  return guess;
}
