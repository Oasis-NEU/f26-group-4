// What the Map is focused on, and the rules for its two levels of focus:
//   - an area: a group of places as a row of cards, one of them picked;
//   - a place: one place with the screen to itself, and its preview.
// The screen keeps a Focus in state and asks these what to show and where
// Back goes. No React, so it runs on its own in tests/map-focus.test.cjs.

import { coordinatesOf, isNearRegion, longitudeOffset, type LatLng, type MapRegion } from '@/lib/map-geo';
import type { Place } from '@/types/place';

export type Focus =
  | { kind: 'none' }
  // A group was opened: its places (or, once you move the map, the ones on
  // screen) as a row of cards, one of them picked.
  | { kind: 'area'; cardIds: string[]; selectedId: string }
  // One place has the screen to itself, with its preview.
  | { kind: 'place'; placeId: string };

export const NO_FOCUS: Focus = { kind: 'none' };

// What a focus shows, given the places that match the search and filters
// now. If its place has been filtered out it shows nothing (and the search
// comes back), but the focus stays, so Back still knows the way.
export type Shown =
  | { kind: 'none' }
  | { kind: 'area'; place: Place; cards: Place[] }
  | { kind: 'place'; place: Place };

export function shownFocus(focus: Focus, placesById: ReadonlyMap<string, Place>): Shown {
  if (focus.kind === 'none') return { kind: 'none' };
  const place = placesById.get(focus.kind === 'area' ? focus.selectedId : focus.placeId);
  if (!place || !coordinatesOf(place)) return { kind: 'none' };
  if (focus.kind === 'place') return { kind: 'place', place };
  const cards = focus.cardIds.flatMap((id) => placesById.get(id) ?? []);
  return { kind: 'area', place, cards: cards.includes(place) ? cards : [...cards, place] };
}

// Opening a group: a card for each of its places that's on the map, west to
// east, with the first of `ids` picked (they come heaviest first: a friend's
// place, then the best rated). Null if none of them is on the map.
export function areaFocus(ids: string[], placesById: ReadonlyMap<string, Place>, middleLongitude: number): Focus | null {
  const members = ids.flatMap((id) => {
    const at = coordinatesOf(placesById.get(id));
    return at ? [{ id, at }] : [];
  });
  if (members.length === 0) return null;
  return { kind: 'area', cardIds: westToEast(members, middleLongitude), selectedId: members[0].id };
}

// Where Back lands: the focus it remembered. Coming back to the cards from
// one of their places keeps that place picked.
export function focusAfterBack(remembered: Focus, current: Focus): Focus {
  if (remembered.kind === 'area' && current.kind === 'place' && remembered.cardIds.includes(current.placeId)) {
    return { ...remembered, selectedId: current.placeId };
  }
  return remembered;
}

// The cards once you've moved the map yourself: the places on screen or
// within `margin` of it (a share of the screen past each edge), plus the
// picked one wherever it is, west to east.
export function cardsAround(places: Place[], region: MapRegion, keepId: string, margin: number): string[] {
  const near: { id: string; at: LatLng }[] = [];
  for (const place of places) {
    const at = coordinatesOf(place);
    if (at && (place.id === keepId || isNearRegion(at, region, margin))) near.push({ id: place.id, at });
  }
  return westToEast(near, region.longitude);
}

// Ids from west to east of `middle` (then north to south), so swiping the
// cards right moves right across the map, the short way round the world.
export function westToEast(points: { id: string; at: LatLng }[], middle: number): string[] {
  return [...points]
    .sort(
      (a, b) =>
        longitudeOffset(a.at.longitude, middle) - longitudeOffset(b.at.longitude, middle) || b.at.latitude - a.at.latitude,
    )
    .map((point) => point.id);
}

// Whether two rows of cards are the same places in the same order, so moving
// the map without changing what's near doesn't redraw the cards.
export function sameCards(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}
