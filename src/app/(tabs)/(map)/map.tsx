import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

// THEME CODE -- design system. See the note above the styles at the bottom.
import { borderWidth, colors, radius, spacing, TOP_BUFFER, type } from '@/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MapPlacePreview } from '@/components/map-place-preview';
import { PlacesMap, WORLD_CAMERA, type MapCamera } from '@/components/places-map';
import { SearchFilterBar } from '@/components/search-filter-bar';
import { useFollowingIds, useFriendUsernames } from '@/hooks/use-follows';
import { useFilterOptions, usePlaces } from '@/hooks/use-places';
import { useReviewsByUser } from '@/hooks/use-reviews';
import { useUserId } from '@/hooks/use-session';
import { countryBounds, countryNamed, countryStartingWith, withThe } from '@/lib/countries';
import { cameraForBounds } from '@/lib/map-camera';
import { hasFriendPost, placesInSearchedCountry } from '@/lib/place-search';
import type { Place } from '@/types/place';

// Map: one photo-stack marker per place. Tapping a marker shows a preview card on this page, and the card's
// "View details" button opens Place details. See the Map page in the docs.

const NO_PLACES: Place[] = [];
const NO_USERNAMES: string[] = [];

// Where the map looks when a country is searched: the middle of that country's places,
// zoomed so they all fit (a single place gets a fixed country-sized zoom).
function countryCamera(places: Place[]): MapCamera | null {
  const located = places.filter((p) => p.latitude !== undefined && p.longitude !== undefined);
  if (located.length === 0) return null;
  const lats = located.map((p) => p.latitude!);
  const lngs = located.map((p) => p.longitude!);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const span = Math.max(maxLat - minLat, maxLng - minLng) * 1.6;
  const zoom = span < 1 ? 5 : Math.min(7, Math.max(3, Math.log2(360 / span)));
  return { latitude: (minLat + maxLat) / 2, longitude: (minLng + maxLng) / 2, zoom };
}

export default function MapScreen() {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Search text and filters; changing any of them loads the matching places, which hides pins that don't match
  const [query, setQuery] = useState('');
  const [placeTypes, setPlaceTypes] = useState<string[]>([]);
  const [suitedFor, setSuitedFor] = useState<string[]>([]);
  const filterOptions = useFilterOptions();

  const [onlyMine, setOnlyMine] = useState(false);
  const [onlyFriends, setOnlyFriends] = useState(false);

  const placesQuery = usePlaces({ query, placeTypes, suitedFor });
  // Same filters without the search text. Place search only matches names and cities, so this is
  // how a typed country is found.
  const allPlacesQuery = usePlaces({ placeTypes, suitedFor });
  const allPlaces = allPlacesQuery.data ?? NO_PLACES;

  // "my posts": the places the signed-in user has reviewed.
  const userId = useUserId();
  const myReviews = useReviewsByUser(userId).data;
  const myPlaceIds = useMemo(() => new Set((myReviews ?? []).map((r) => r.placeID)), [myReviews]);

  // If the search text is a country (exact name first, then a start of one), show that country's places.
  const searchedCountryPlaces = useMemo(() => placesInSearchedCountry(allPlaces, query), [allPlaces, query]);

  // "friends' posts": the places someone the signed-in user follows has reviewed.
  const followingIds = useFollowingIds(userId).data;
  const friendIds = useMemo(() => new Set(followingIds ?? []), [followingIds]);

  const matched = searchedCountryPlaces ?? placesQuery.data ?? NO_PLACES;
  const places = useMemo(
    () =>
      matched.filter(
        (p) => (!onlyMine || myPlaceIds.has(p.id)) && (!onlyFriends || hasFriendPost(p, friendIds)),
      ),
    [matched, onlyMine, myPlaceIds, onlyFriends, friendIds],
  );
  // The people the signed-in user follows, so their photos come first on the pins.
  const friendUsernames = useFriendUsernames().data ?? NO_USERNAMES;

  // The search bar floats over the map, so the map (and the fallback list) needs to know how
  // much of its top is covered.
  const insets = useSafeAreaInsets();
  const [overlayHeight, setOverlayHeight] = useState(0);
  const topInset = insets.top + TOP_BUFFER + overlayHeight;

  // The part of the map that isn't under the search bar, for fitting a country into it.
  // The window until the map has been measured.
  const window = useWindowDimensions();
  const [mapSize, setMapSize] = useState<{ width: number; height: number } | null>(null);
  const viewportWidth = mapSize?.width ?? window.width;
  const viewportHeight = Math.max(1, (mapSize?.height ?? window.height) - topInset);

  // Where the map looks for the search, and the country it zoomed to if that country has no
  // places (for the note at the top). In this order:
  //   1. a country with places: fit its places
  //   2. a country's full name, places or not: the country itself
  //   3. any other search: the first place it matches
  //   4. the start of a country's name, when no place matches ("per" -> Peru)
  //   5. no search: the whole world
  // Full names come before place matches so "Peru" shows Peru, not a cafe called Peru.
  const searchView = useMemo<{ camera: MapCamera; emptyCountry?: string }>(() => {
    const text = query.trim();
    if (!text) return { camera: WORLD_CAMERA };

    if (searchedCountryPlaces) {
      const camera = countryCamera(searchedCountryPlaces);
      if (camera) return { camera };
    }

    const viewport = { width: viewportWidth, height: viewportHeight };
    const zoomToCountry = (name: string) => {
      const bounds = countryBounds(name);
      return bounds ? { camera: cameraForBounds(bounds, viewport), emptyCountry: name } : null;
    };

    const named = countryNamed(text);
    const namedView = named && zoomToCountry(named.name);
    if (namedView) return namedView;

    const first = places[0];
    if (first?.latitude !== undefined && first?.longitude !== undefined) {
      return { camera: { latitude: first.latitude, longitude: first.longitude, zoom: 10 } };
    }

    const partial = countryStartingWith(text);
    const partialView = partial && zoomToCountry(partial.name);
    if (partialView) return partialView;

    return { camera: WORLD_CAMERA };
  }, [places, query, searchedCountryPlaces, viewportWidth, viewportHeight]);
  const camera = searchView.camera;

  // When the keyboard opens it covers the bottom of the map, so the preview card is lifted by
  // however much of the map area the keyboard covers.
  const mapAreaRef = useRef<ComponentRef<typeof View>>(null);
  const [keyboardLift, setKeyboardLift] = useState(0);
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, (e) => {
      mapAreaRef.current?.measureInWindow((_x, y, _w, height) => {
        setKeyboardLift(Math.max(0, y + height - e.endCoordinates.screenY));
      });
    });
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardLift(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // The card closes by itself if its place was filtered out.
  const selected = places.find((p) => p.id === selectedId);

  function openDetails(placeId: string) {
    router.push({ pathname: '/place/[id]', params: { id: placeId } });
  }

  // Tapping the map (to close the card) or a pin (to open one). Either way you've moved on
  // from the search box, so the keyboard goes away: tapping outside it is how you change
  // your mind about searching.
  function selectPlace(placeId: string | null) {
    Keyboard.dismiss();
    setSelectedId(placeId);
  }

  return (
    <View style={styles.screen}>
      {/* The map shows right away, full-bleed under the status bar; pins are added when they arrive */}
      <View
        ref={mapAreaRef}
        style={styles.mapArea}
        collapsable={false}
        onLayout={(e) => setMapSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      >
        <PlacesMap
          places={places}
          friendUsernames={friendUsernames}
          camera={camera}
          topInset={topInset}
          onSelectPlace={selectPlace}
          onViewDetails={openDetails}
        />

        {/* The search field floats at the top (docs/design/screens.md, Map). box-none lets taps
            between the controls reach the map. */}
        <View style={[styles.overlay, { top: insets.top + TOP_BUFFER }]} pointerEvents="box-none">
          <View onLayout={(e) => setOverlayHeight(e.nativeEvent.layout.height)} pointerEvents="box-none">
            <SearchFilterBar
              query={query}
              onChangeQuery={setQuery}
              placeholder="Search places or countries"
              placeTypes={placeTypes}
              suitedFor={suitedFor}
              onChangePlaceTypes={setPlaceTypes}
              onChangeSuitedFor={setSuitedFor}
              onlyMine={onlyMine}
              onChangeOnlyMine={setOnlyMine}
              onlyFriends={onlyFriends}
              onChangeOnlyFriends={setOnlyFriends}
              placeTypeOptions={filterOptions.placeTypes}
              suitedForOptions={filterOptions.suitedFor}
            />
          </View>

          {!placesQuery.isPending && places.length === 0 && (
            <View style={styles.banner}>
              <Text style={styles.bannerText}>
                {searchView.emptyCountry ? `No places in ${withThe(searchView.emptyCountry)} yet` : 'No places match'}
              </Text>
            </View>
          )}
        </View>

        {selected && (
          <View style={[styles.preview, { bottom: spacing.md + keyboardLift }]}>
            <MapPlacePreview
              place={selected}
              onViewDetails={() => openDetails(selected.id)}
              onClose={() => setSelectedId(null)}
            />
          </View>
        )}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// THEME CODE (design system) -- Ruby
//
// Colours, corner radius and spacing now come from src/theme.ts instead of
// being typed in here. These are LOOKS ONLY -- no logic changed, nothing moved,
// no props changed. Anything marked THEME CODE is safe to ignore while you work.
//
// To change a colour, change it in src/theme.ts so every screen updates, rather
// than putting a hex code back in here.
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  // Canvas shows only where there's no map (the fallback list, or before the map draws).
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  mapArea: {
    flex: 1,
  },
  // The floating controls. The search bar brings its own page margins.
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    gap: spacing.md,
  },
  // A white pill with a hairline, like the search field above it: information, not a button.
  banner: {
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.round,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
    backgroundColor: colors.card,
  },
  bannerText: {
    fontSize: type.label,
    fontWeight: '500',
    color: colors.text,
  },
  // Inside the page margins, like everything else that isn't the map.
  preview: {
    position: 'absolute',
    left: spacing.page,
    right: spacing.page,
  },
});
