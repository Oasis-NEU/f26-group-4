import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Alert, Keyboard, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// THEME CODE -- design system. See the note above the styles at the bottom.
import { borderWidth, colors, motion, radius, spacing, TOP_BUFFER, type } from '@/theme';

import { MAP_BUTTON_HEIGHT, MapBackButton } from '@/components/map-back-button';
import { MapPlaceCarousel } from '@/components/map-place-carousel';
import { MapPlaceSheet, PLACE_SHEET_HEIGHT_GUESS } from '@/components/map-place-sheet';
import { PlacesMap, WORLD_CAMERA, type MapGroup, type MapInsets, type PlacesMapHandle } from '@/components/places-map';
import { SearchFilterBar } from '@/components/search-filter-bar';
import { FilterPill, IconButton } from '@/components/ui';
import { useCameraChange } from '@/components/use-camera-change';
import { useMapTrail } from '@/components/use-map-trail';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useFollowingIds } from '@/hooks/use-follows';
import { useFilterOptions, usePlaces } from '@/hooks/use-places';
import { useReviewsByUser } from '@/hooks/use-reviews';
import { useUserId } from '@/hooks/use-session';
import { useUserLocation } from '@/hooks/use-user-location';
import { countryBounds, countryNamed, countryStartingWith, withThe } from '@/lib/countries';
import { cameraForBounds } from '@/lib/map-camera';
import { areaFocus, cardsAround, focusAfterBack, NO_FOCUS, sameCards, shownFocus, type Focus } from '@/lib/map-focus';
import { cameraToFit, coordinatesOf, distanceMeters, type MapCamera, type MapRegion } from '@/lib/map-geo';
import { EASE_OUT } from '@/lib/motion';
import { hasFriendPost, placesInSearchedCountry } from '@/lib/place-search';
import type { Place } from '@/types/place';
import { toggle } from '@/utils/toggle';

// Map: the map fills the screen and the search floats on top of it. Each place
// is a stack of photos, friends' first; places close together share a pin with
// a count.
//
// There are two ways in, one level deeper than the other:
//   - Tap a group: the map zooms in until its places come apart, as far as
//     they all fit, and a row of cards comes up for them, west to east, to
//     swipe through.
//   - Tap a place (or the middle card): the map zooms into its city and a
//     preview of it comes up. The preview opens Place details.
// Each zoom-in remembers where the map was, and Back returns there.
//
// This screen decides what happens; the pieces carry it out. The rules for the
// two levels are in src/lib/map-focus.ts (with tests), the Back trail is
// use-map-trail.ts, and the map moves through PlacesMap's handle.
// See the Map page in the docs (docs/pages/03-map.md).

const NO_PLACES: Place[] = [];

// How far in the locate button zooms: a city and what's around it.
const LOCATE_ZOOM = 12;
// How far in a search for a place or city goes.
const SEARCH_ZOOM = 10;
// How long typing has to pause before a search runs and moves the map.
const SEARCH_SETTLE_MS = 450;
// What the cards are assumed to measure until they've measured themselves.
const CARDS_HEIGHT_GUESS = 140;
// Places this far off screen (a share of the screen) still get a card.
const CARD_MARGIN = 0.2;
// The row of floating buttons (Back, locate) and the gap above it.
const FLOATING_ROW = MAP_BUTTON_HEIGHT + spacing.md;

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<PlacesMapHandle>(null);

  // Search text and filters; changing any of them loads the matching places,
  // which hides pins that don't match. The text searches once typing pauses.
  const [query, setQuery] = useState('');
  const search = useDebouncedValue(query, SEARCH_SETTLE_MS);
  const [placeTypes, setPlaceTypes] = useState<string[]>([]);
  const [suitedFor, setSuitedFor] = useState<string[]>([]);
  const filterOptions = useFilterOptions();

  const [onlyMine, setOnlyMine] = useState(false);
  const [onlyFriends, setOnlyFriends] = useState(false);

  const placesQuery = usePlaces({ query: search, placeTypes, suitedFor });
  // Same filters without the search text. Place search only matches names and cities, so this is
  // how a typed country is found.
  const allPlacesQuery = usePlaces({ placeTypes, suitedFor });
  const allPlaces = allPlacesQuery.data ?? NO_PLACES;

  // "my posts": the places the signed-in user has reviewed.
  const userId = useUserId();
  const myReviews = useReviewsByUser(userId).data;
  const myPlaceIds = useMemo(() => new Set((myReviews ?? []).map((r) => r.placeID)), [myReviews]);

  // If the search text is a country (exact name first, then a start of one), show that country's places.
  const searchedCountryPlaces = useMemo(() => placesInSearchedCountry(allPlaces, search), [allPlaces, search]);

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
  const placesById = useMemo(() => new Map(places.map((place) => [place.id, place])), [places]);

  // What the map is focused on, and the trail of where it was that Back returns to.
  const [focus, setFocus] = useState<Focus>(NO_FOCUS);
  const trail = useMapTrail<Focus>(mapRef);
  // What that focus shows now. It closes by itself if its place is filtered out.
  // (Kept with useMemo: everything drawn below depends on it, and the compiler
  // doesn't cache it on its own here, so without it the whole screen redraws.)
  const shown = useMemo(() => shownFocus(focus, placesById), [focus, placesById]);

  // How much of the map the floating controls cover, so the map can keep places clear of them.
  const [topChromeHeight, setTopChromeHeight] = useState(insets.top + 110);
  // The map's own size, for fitting a searched country into what's left of it.
  const [mapSize, setMapSize] = useState<{ width: number; height: number } | null>(null);
  const [cardsHeight, setCardsHeight] = useState(CARDS_HEIGHT_GUESS);
  const [previewHeight, setPreviewHeight] = useState(PLACE_SHEET_HEIGHT_GUESS);

  // When the keyboard opens it covers the bottom of the map, so the cards and the
  // floating buttons are lifted by however much of the map the keyboard covers.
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

  // The cards or the preview along the bottom, with the gap above them.
  function panelHeight(kind: Focus['kind']) {
    if (kind === 'area') return cardsHeight + spacing.md;
    if (kind === 'place') return previewHeight + spacing.md;
    return 0;
  }

  // What the screen covers in each kind of focus. A place with the screen to
  // itself hides the search, so only the status bar is covered at the top.
  // `keyboard` is how much of the map the keyboard covers: 0 for a tap that
  // puts the keyboard away, so the map aims for how the screen will look.
  function insetsFor(kind: Focus['kind'], keyboard = keyboardLift): MapInsets {
    return {
      top: kind === 'place' ? insets.top + TOP_BUFFER : topChromeHeight,
      bottom: spacing.md + FLOATING_ROW + panelHeight(kind) + keyboard,
    };
  }

  // Where a search wants the map, and the country it went to if that country
  // has no places yet (for the note under the search). In this order:
  //   1. a country with places: fit its places
  //   2. a country's full name, places or not: the whole country
  //   3. any other search: the first place it matches
  //   4. the start of a country's name, when no place matches ("per" -> Peru)
  //   5. no search: the whole world
  // Full names come before place matches, so "Peru" shows Peru, not a cafe
  // called Peru. A country is fitted into the part of the map the search and
  // the buttons leave showing once the keyboard is put away.
  const searchView = useMemo((): { camera: MapCamera; emptyCountry?: string } => {
    const text = search.trim();
    if (!text) return { camera: WORLD_CAMERA };

    const countryCamera =
      searchedCountryPlaces && cameraToFit(searchedCountryPlaces.flatMap((place) => coordinatesOf(place) ?? []));
    if (countryCamera) return { camera: countryCamera };

    const toCountry = (name: string) => {
      const bounds = countryBounds(name);
      if (!bounds || !mapSize) return null;
      const viewport = {
        width: mapSize.width,
        height: Math.max(1, mapSize.height - topChromeHeight - spacing.md - FLOATING_ROW),
      };
      return { camera: cameraForBounds(bounds, viewport), emptyCountry: name };
    };

    const named = countryNamed(text);
    const namedView = named ? toCountry(named.name) : null;
    if (namedView) return namedView;

    const firstMatch = places.map(coordinatesOf).find((at) => at !== null);
    if (firstMatch) return { camera: { ...firstMatch, zoom: SEARCH_ZOOM } };

    const partial = countryStartingWith(text);
    return (partial ? toCountry(partial.name) : null) ?? { camera: WORLD_CAMERA };
  }, [search, searchedCountryPlaces, places, mapSize, topChromeHeight]);
  const searchCamera = searchView.camera;

  // A search that finds somewhere new is a fresh start: nothing focused, and
  // nothing to go Back to.
  useCameraChange(searchCamera, (camera) => {
    trail.clear();
    setFocus(NO_FOCUS);
    mapRef.current?.show(camera, { zoom: camera.zoom, insets: insetsFor('none') });
  });

  // Where you are. Nothing is asked until the locate button is tapped.
  const location = useUserLocation();

  // Metres from you to each place, once your location is known.
  const distances = useMemo(() => {
    if (!location.coords) return undefined;
    const byId = new Map<string, number>();
    for (const place of places) {
      const at = coordinatesOf(place);
      if (at) byId.set(place.id, distanceMeters(location.coords, at));
    }
    return byId;
  }, [places, location.coords]);

  // A place on its own (or the middle card): zoom into its city and show its
  // preview. Moving between places from there doesn't add to Back.
  function focusPlace(placeId: string) {
    if (!coordinatesOf(placesById.get(placeId))) return;
    Keyboard.dismiss();
    if (focus.kind !== 'place') trail.remember(focus);
    setFocus({ kind: 'place', placeId });
    mapRef.current?.showPlace(placeId, { insets: insetsFor('place', 0) });
  }

  // A group: zoom in until its places come apart, as far as they all fit,
  // with a card for each, the heaviest picked first (a friend's, then the
  // best rated).
  function focusGroup(group: MapGroup) {
    const next = areaFocus(group.ids, placesById, group.longitude);
    if (!next) return;
    Keyboard.dismiss();
    trail.remember(focus);
    setFocus(next);
    mapRef.current?.showGroup(group, { insets: insetsFor('area', 0) });
  }

  // A swipe or a side card picked another place in the row. The map only
  // moves if that place is out of view, and then brings it to the middle.
  function pickCard(placeId: string) {
    if (focus.kind !== 'area') return;
    setFocus({ ...focus, selectedId: placeId });
    const at = coordinatesOf(placesById.get(placeId));
    if (at) mapRef.current?.reveal(at, { insets: insetsFor('area') });
  }

  // Back to where the map was before it last zoomed in.
  function goBack() {
    const remembered = trail.back();
    setFocus(remembered ? focusAfterBack(remembered, focus) : NO_FOCUS);
  }

  function mapSettled(region: MapRegion, { byUser, zoom }: { byUser: boolean; zoom: number }) {
    trail.settled(zoom, byUser);
    // The cards follow the map when you move it yourself, and stay put while you swipe.
    if (!byUser || focus.kind !== 'area') return;
    const cardIds = cardsAround(places, region, focus.selectedId, CARD_MARGIN);
    if (!sameCards(cardIds, focus.cardIds)) setFocus({ ...focus, cardIds });
  }

  async function locateMe() {
    const result = await location.locate();
    if (result.kind === 'found') {
      trail.remember(focus);
      setFocus(NO_FOCUS);
      mapRef.current?.show(result.coords, { zoom: LOCATE_ZOOM, insets: insetsFor('none') });
    } else if (result.kind === 'denied') {
      Alert.alert('Location is off', 'Turn on location for Oasis in Settings to see places near you and how far away they are.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ]);
    } else {
      Alert.alert("Couldn't find you", 'Check that location services are on, then try again.');
    }
  }

  function openDetails(placeId: string) {
    router.push({ pathname: '/place/[id]', params: { id: placeId } });
  }

  // A place with the screen to itself hides the search, so there's more map around it.
  const showingPreview = shown.kind === 'place';
  const topStyle = useAnimatedStyle(() => ({
    opacity: withTiming(showingPreview ? 0 : 1, { duration: motion.duration.fast, easing: EASE_OUT }),
  }));

  // Back and locate sit just above the cards or the preview, and move up with them.
  const floatingLift = panelHeight(shown.kind) + keyboardLift;
  const floatingStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: withTiming(-floatingLift, { duration: motion.duration.base, easing: EASE_OUT }) }],
  }));
  const canGoBack = trail.canGoBack || focus.kind !== 'none';

  return (
    <View
      ref={mapAreaRef}
      style={styles.screen}
      collapsable={false}
      onLayout={(event) => setMapSize({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })}
    >
      {/* The map shows right away; pins are added when they arrive */}
      <PlacesMap
        ref={mapRef}
        places={places}
        initialCamera={WORLD_CAMERA}
        selectedId={shown.kind === 'none' ? null : shown.place.id}
        focused={showingPreview}
        onPressPlace={focusPlace}
        onPressGroup={focusGroup}
        // Tapping the map closes the cards or the preview, and puts the
        // keyboard away: tapping off the search is how you change your mind.
        onPressMap={() => {
          Keyboard.dismiss();
          setFocus(NO_FOCUS);
        }}
        onViewDetails={openDetails}
        onRegionSettled={mapSettled}
        insets={insetsFor(shown.kind)}
        fullScreen
        showsUserLocation={location.coords !== null}
      />

      {/* Search, filters and place-type pills, floating over the top of the map. Taps between them reach the map. */}
      <Animated.View
        style={[styles.top, { paddingTop: insets.top + TOP_BUFFER }, topStyle]}
        pointerEvents={showingPreview ? 'none' : 'box-none'}
      >
        <SearchFilterBar
          floating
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

        {/* The same place types as the filters sheet, one tap away. "All" clears them.
            Where they end is where the map's own view starts; the "No places match"
            note below comes and goes, so the camera doesn't aim around it. */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.pillsRow}
          contentContainerStyle={styles.pills}
          onLayout={(event) => setTopChromeHeight(event.nativeEvent.layout.y + event.nativeEvent.layout.height)}
        >
          <FilterPill surface label="All" selected={placeTypes.length === 0} onPress={() => setPlaceTypes([])} />
          {filterOptions.placeTypes.map((option) => (
            <FilterPill
              surface
              key={option}
              label={option}
              selected={placeTypes.includes(option)}
              onPress={() => setPlaceTypes(toggle(placeTypes, option))}
            />
          ))}
        </ScrollView>

        {!placesQuery.isPending && places.length === 0 && (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              {searchView.emptyCountry ? `No places in ${withThe(searchView.emptyCountry)} yet` : 'No places match'}
            </Text>
          </View>
        )}
      </Animated.View>

      {/* On web the map is a list, so there's nowhere to go back to or centre on. */}
      {Platform.OS !== 'web' && (
        <Animated.View style={[styles.floating, floatingStyle]} pointerEvents="box-none">
          {canGoBack ? <MapBackButton onPress={goBack} /> : <View />}
          <IconButton name="locate" variant="floating" accessibilityLabel="Show where I am" onPress={locateMe} />
        </Animated.View>
      )}

      {shown.kind === 'area' && (
        <View style={[styles.panel, { bottom: spacing.md + keyboardLift }]} pointerEvents="box-none">
          <MapPlaceCarousel
            places={shown.cards}
            selectedId={shown.place.id}
            distances={distances}
            onSelect={pickCard}
            onOpen={focusPlace}
            onHeight={setCardsHeight}
          />
        </View>
      )}

      {shown.kind === 'place' && (
        <View style={[styles.panel, styles.preview]} pointerEvents="box-none">
          <MapPlaceSheet
            place={shown.place}
            distance={distances?.get(shown.place.id)}
            onOpen={() => openDetails(shown.place.id)}
            onHeight={setPreviewHeight}
          />
        </View>
      )}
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
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    gap: spacing.sm,
  },
  pillsRow: {
    flexGrow: 0,
  },
  pills: {
    paddingHorizontal: spacing.page,
    gap: spacing.sm,
  },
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
  floating: {
    position: 'absolute',
    left: spacing.page,
    right: spacing.page,
    bottom: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  // The preview has the screen to itself, so the keyboard is never up under it.
  preview: {
    bottom: spacing.md,
    paddingHorizontal: spacing.page,
  },
});
