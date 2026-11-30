// Plain helpers for searching places by country and by who posted about them. No backend:
// the feed and the Map both call these on places they've already loaded.

import type { Place } from '@/types/place';

// If the search text is a country (an exact name first, then the start of one), every place in
// that country. Otherwise null. `places` should be searched WITHOUT the text, because place
// search only matches names and cities.
export function placesInSearchedCountry(places: Place[], query: string): Place[] | null {
  const text = query.trim().toLowerCase();
  if (text.length < 2) return null;
  const countries = [...new Set(places.map((p) => p.country))].filter(Boolean);
  const match =
    countries.find((c) => c.toLowerCase() === text) ?? countries.find((c) => c.toLowerCase().startsWith(text));
  return match ? places.filter((p) => p.country === match) : null;
}

// The places a search should show: the ones the text matches by name or city, then any other
// place in a country the text names. Either part can be empty.
export function mergeSearchResults(textMatches: Place[], countryPlaces: Place[] | null): Place[] {
  if (!countryPlaces) return textMatches;
  const seen = new Set(textMatches.map((p) => p.id));
  return [...textMatches, ...countryPlaces.filter((p) => !seen.has(p.id))];
}

// Whether someone in `friendIds` has reviewed (posted about) this place.
export function hasFriendPost(place: Place, friendIds: ReadonlySet<string>): boolean {
  return !!place.reviews?.some((r) => r.authorId !== undefined && friendIds.has(r.authorId));
}

// How many different people in `friendIds` have reviewed (posted about) this place, for
// "2 friends here" on a feed card.
export function countFriendPosts(place: Place, friendIds: ReadonlySet<string>): number {
  const authors = new Set<string>();
  for (const review of place.reviews ?? []) {
    if (review.authorId !== undefined && friendIds.has(review.authorId)) authors.add(review.authorId);
  }
  return authors.size;
}
