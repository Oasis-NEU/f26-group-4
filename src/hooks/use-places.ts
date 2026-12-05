// Places: Explore (the feed), the Map, Place details, the Explore tiles, and the filter options.
import { keepPreviousData, queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query-keys';
import { buildSuggestions } from '@/lib/suggestions';
import { getPlace, getPlaces, getPlacesByIds, getPlaceTypes, getSuitedForTags, type PlaceFilters } from '@/services/places';
import type { Place } from '@/types/place';

// Places that match the filters. While new results load, the old ones stay on
// screen instead of a spinner.
export function usePlaces(filters: PlaceFilters) {
  return useQuery({
    queryKey: queryKeys.places.list(filters),
    queryFn: () => getPlaces(filters),
    placeholderData: keepPreviousData,
  });
}

// The Explore tiles ("Hikes in France", "Food in Japan"), worked out from every
// place. They come from the unfiltered list, so they don't change as people
// type in the search box or tap a tile.
export function useSuggestions() {
  return useQuery({
    queryKey: queryKeys.places.list({}),
    queryFn: () => getPlaces({}),
    select: buildSuggestions,
  });
}

// One place, with all its reviews. Waits while there's no id yet.
export function usePlace(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.places.detail(id ?? ''),
    queryFn: id ? () => getPlace(id) : skipToken,
  });
}

// Several places by id in one request, e.g. a profile's Map tab.
export function usePlacesByIds(ids: string[]) {
  return useQuery({
    queryKey: queryKeys.places.byIds(ids),
    queryFn: () => getPlacesByIds(ids),
  });
}

// The place types and suited-for tags only change with a migration, so they're
// fetched once and kept.
const placeTypesQuery = queryOptions({
  queryKey: queryKeys.places.types,
  queryFn: getPlaceTypes,
  staleTime: Infinity,
});

const suitedForQuery = queryOptions({
  queryKey: queryKeys.places.tags,
  queryFn: getSuitedForTags,
  staleTime: Infinity,
});

// Every country that has at least one place in it, A to Z. There's no table of
// countries, so this reads the ones the places themselves are in -- the same
// unfiltered list the Explore tiles use, so asking for it twice costs nothing.
const countriesQuery = queryOptions({
  queryKey: queryKeys.places.list({}),
  queryFn: () => getPlaces({}),
  select: (places: Place[]) => {
    const names = new Set<string>();
    for (const place of places) {
      if (place.country) names.add(place.country);
    }
    return [...names].sort();
  },
});

// The options for the filter pills on Feed, Map and Explore. Empty until they
// load; the page still works without them.
export function useFilterOptions(): { placeTypes: string[]; suitedFor: string[]; countries: string[] } {
  const placeTypes = useQuery(placeTypesQuery);
  const suitedFor = useQuery(suitedForQuery);
  const countries = useQuery(countriesQuery);
  return {
    placeTypes: placeTypes.data ?? [],
    suitedFor: suitedFor.data ?? [],
    countries: countries.data ?? [],
  };
}
