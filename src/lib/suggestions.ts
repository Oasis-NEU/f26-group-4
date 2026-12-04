// The tiles across the top of Explore: "Hikes in France", "Food in Japan",
// "Adventure in Spain".
//
// A tile is a SHORTCUT, not a page. Tapping one filters the feed underneath to
// the places it stands for; tapping it again clears it.
//
// Each tile is a set of CollectionRules -- the same type a collection uses to
// decide what belongs in it. That's deliberate: a tile and a collection are
// both answering "which places does this stand for?", so they share one
// matching function (src/lib/collection-rules.ts) and one way of writing
// themselves out in words. It's also what lets a tile say "in Europe" without
// anything here knowing which countries those are.
//
// RIGHT NOW the tiles are worked out from the places we have: every
// combination of a kind of place (or a vibe) with a country that has at least
// one of them, most places first. So they're always worth tapping -- a tile
// never leads to an empty feed.
//
// LATER they should be picked for the person looking at them. See
// buildSuggestions() at the bottom for what that needs.
//
// Plain functions, no network: useSuggestions() in src/hooks/use-places.ts
// loads the places and hands them to buildSuggestions().

import { describeRules } from './collection-rules';

import type { CollectionRules } from '@/types/collection';
import type { Place } from '@/types/place';

// One tile. Nothing stores these -- they're worked out from the places.
export type Suggestion = {
  id: string;
  title: string; // "Hikes in France" -- written from the rules, not typed in
  rules: CollectionRules; // what tapping it filters the feed to
  coverImage: string;
  placeCount: number;

  // What the theme is built on. Only used for ordering: a kind of place
  // ("Cafes in France") wins a tie against a vibe ("Skiing in France"), since
  // it's the more concrete thing to tap.
  kind: 'place-type' | 'vibe';
};

// How many tiles to show. The row scrolls sideways, but a row that never ends
// is its own kind of useless.
const MAX_SUGGESTIONS = 12;

// A group of places that share a theme, while it's being built up.
type Group = {
  rules: CollectionRules;
  kind: 'place-type' | 'vibe';
  places: Place[];
};

// Adds a place to the group with this key, starting the group if it's new.
function addToGroup(
  groups: Map<string, Group>,
  key: string,
  rules: CollectionRules,
  kind: 'place-type' | 'vibe',
  place: Place,
) {
  const existing = groups.get(key);

  if (existing === undefined) {
    groups.set(key, { rules, kind, places: [place] });
    return;
  }

  existing.places.push(place);
}

// Every theme the places suggest, as groups.
function buildGroups(places: Place[]): Map<string, Group> {
  const groups = new Map<string, Group>();

  for (const place of places) {
    // "Cafes in France" -- a kind of place, somewhere.
    addToGroup(
      groups,
      `type:${place.placeType}:${place.country}`,
      { placeTypes: [place.placeType], countries: [place.country] },
      'place-type',
      place,
    );

    // "Skiing in France" -- a vibe, somewhere (describeRules turns the tag
    // "skiers" into "Skiing"). A place has several of
    // these, so it can turn up under more than one tile. That's fine: they're
    // shortcuts, not folders.
    for (const tag of place.suitedFor) {
      addToGroup(
        groups,
        `vibe:${tag}:${place.country}`,
        { vibes: [tag], countries: [place.country] },
        'vibe',
        place,
      );
    }
  }

  return groups;
}

// Adds what's in `extra` to `list`, without repeats.
function union(list: string[] | undefined, extra: string[] | undefined): string[] {
  return [...new Set([...(list ?? []), ...(extra ?? [])])];
}

// The groups by title, since a row with the same words on two tiles just looks
// broken.
//
// Two tags that mean the same thing describe themselves the same way on
// purpose: "skiers" and "skiing" both read "Skiing in France". Those become one
// tile with the places from both, and its rules list both tags, which the feed
// treats as "either" (see the matching rule in collection-rules.ts).
//
// A kind of place and a vibe can't be merged like that, because those two
// groups narrow each other instead of adding up: "museum" AND "museums" would
// only match places that are both. So if one of each ends up with the same
// words, the first is kept, as before.
function mergeSameTitles(groups: Map<string, Group>): Map<string, { key: string; group: Group }> {
  const byTitle = new Map<string, { key: string; group: Group }>();

  for (const [key, group] of groups) {
    // Worked out from this group's own rules, before any merging: describing
    // the merged rules would say "Skiing · Skiing in France".
    const title = describeRules(group.rules);
    const existing = byTitle.get(title);

    if (existing === undefined) {
      byTitle.set(title, { key, group: { ...group, places: [...group.places] } });
      continue;
    }

    if (existing.group.kind !== group.kind) {
      continue;
    }

    existing.group.rules = {
      ...existing.group.rules,
      placeTypes: union(existing.group.rules.placeTypes, group.rules.placeTypes),
      vibes: union(existing.group.rules.vibes, group.rules.vibes),
    };

    // A place tagged with both only counts once.
    for (const place of group.places) {
      if (!existing.group.places.some((already) => already.id === place.id)) {
        existing.group.places.push(place);
      }
    }
  }

  return byTitle;
}

// The best-rated place in a group, whose photo the tile uses -- so a tile
// always shows the theme at its best rather than whichever place happened to
// be added first.
function bestRated(places: Place[]): Place {
  let best = places[0];

  for (const place of places) {
    if (place.averageRating > best.averageRating) {
      best = place;
    }
  }

  return best;
}

// The tiles, best first.
//
// TODO: PERSONALISE THIS. The order is "most places first", which is the best
// we can do without knowing who's looking. There's a signed-in user now, so it
// should rank by what they're into:
//
//   - A profile's interests and a place's `suitedFor` tags should be compared
//     -- someone whose interests include Hiking should see "Hikes in ..." near
//     the front. They're two lists in the database today (`interests`, and
//     `suited_for_tags`), so that needs a mapping between them or one shared
//     list.
//   - Their saved places say where they're interested in, so countries they've
//     saved from should come first.
//   - `profiles.current_country` and their trip goals in settings are worth
//     weighting too.
//
// Only this function changes when that happens. The tile, the row and the feed
// don't care how the order was decided.
export function buildSuggestions(places: Place[]): Suggestion[] {
  const suggestions: Suggestion[] = [];

  for (const [title, { key, group }] of mergeSameTitles(buildGroups(places))) {
    suggestions.push({
      id: key,
      title,
      rules: group.rules,
      coverImage: bestRated(group.places).coverImage,
      placeCount: group.places.length,
      kind: group.kind,
    });
  }

  // Most places first; a kind of place beats a vibe when they tie; then
  // alphabetical, so the row doesn't shuffle itself between loads.
  suggestions.sort((a, b) => {
    if (b.placeCount !== a.placeCount) {
      return b.placeCount - a.placeCount;
    }

    if (a.kind !== b.kind) {
      return a.kind === 'place-type' ? -1 : 1;
    }

    return a.title.localeCompare(b.title);
  });

  return suggestions.slice(0, MAX_SUGGESTIONS);
}
