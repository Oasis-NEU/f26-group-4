import type { Place } from '@/types/place';

// The "For you" rating: what we think YOU would rate this place, out of 5.
//
// WHAT THE NUMBER MEANS
//
// It's a guess at the rating you'd give, not a "how well does this match you"
// percentage. That's the same thing Beli does, and it's what the design asks
// for: docs/design/reference/components/ratings.png shows all three badges the
// same shape, and RatingBadge draws a star and one decimal place.
//
// THREE OUTCOMES, NOT TWO
//
// A guess, OR "not enough info yet", OR nothing at all. The middle one matters.
// Hiding the badge when we can't work out a number was the first version, and
// it's the wrong behaviour twice over: you can't tell a missing badge from a
// broken one, and it hides the fact that the app would tell you if it knew you
// better. A greyed-out badge says "ask me later" instead of pretending the
// feature doesn't exist. Beli does this too -- it won't predict for you until
// you've rated enough places.
//
// HOW THE GUESS IS WORKED OUT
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
// if its tags aren't your usual thing, and tags are a thin signal. A bigger
// nudge would mean the badge disagreeing loudly with the average on weak
// evidence, which reads as broken rather than personal.
//
// WHY TAGS ALONE AREN'T REALLY ENOUGH
//
// They aren't, and that's the honest reason the bar below is set where it is.
// A real prediction would use how you've rated places LIKE this one before,
// which is what Beli has and we don't. Things that would make this worth
// trusting, roughly in order of how much they'd help:
//
//   - your own past ratings, especially of places sharing these tags
//   - what you save, which is a stronger signal than what you tick at sign-up
//   - how people you follow rated it (friends_rating already exists)
//   - how much you usually like this kind of place, or this city
//
// All of those live in the database, and this runs on the phone. If this turns
// out to be worth keeping, the honest home for it is a for_you_rating(place)
// function next to average_rating and friends_rating -- a migration, so it's
// the tech lead's call. Until then the bar stays high and most places say
// "not enough info yet", which is the truth.

// At most this much of a star away from the average, in either direction.
const MOST_IT_CAN_MOVE = 0.6;

// How much has to be known before a number is worth showing.
//
// One or two interests don't describe anyone's taste, and a place with a
// single tag is close to a coin flip -- "cafe" alone tells you almost nothing
// about whether YOU would like it. These are deliberately strict: a wrong
// number is worse than no number, because people believe numbers.
const ENOUGH_INTERESTS = 3;
const ENOUGH_TAGS = 2;

// Either a guess, or why there isn't one.
export type ForYouRating =
  | { kind: 'rating'; value: number }
  | { kind: 'needsMoreInfo'; reason: string };

// The two tag lists don't spell things the same way: a profile's interests use
// dashes ('street-food') and a place's tags use spaces ('remote work'). Both
// go through this before they're compared, so the spelling stops mattering.
// There's a note about joining the two tables in docs/data-layer.md.
export function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/[\s_]+/g, '-');
}

export function forYouRating(place: Place, myTagSlugs: string[]): ForYouRating {
  // Nothing about you. This one is worth saying out loud, because it's the
  // only reason on this list the person can actually do something about.
  if (myTagSlugs.length < ENOUGH_INTERESTS) {
    return { kind: 'needsMoreInfo', reason: 'Add a few interests to your profile.' };
  }

  // Nobody has rated the place, so there's no starting point to adjust.
  if (!place.averageRating) {
    return { kind: 'needsMoreInfo', reason: 'No ratings yet.' };
  }

  // Too little known about the place to say whether it's your sort of thing.
  if (place.suitedFor.length < ENOUGH_TAGS) {
    return { kind: 'needsMoreInfo', reason: 'Not enough known about this place yet.' };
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

  let guess = place.averageRating + nudge;

  // Ratings are 1 to 5, so the guess has to be too.
  if (guess < 1) guess = 1;
  if (guess > 5) guess = 5;

  return { kind: 'rating', value: guess };
}
