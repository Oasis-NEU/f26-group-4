import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Alert, Keyboard, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// THEME CODE -- design system. See the note above the styles at the bottom.
import { borderWidth, colors, motion, radius, spacing, TOP_BUFFER, type } from '@/theme';

import { MapPlaceCarousel } from '@/components/map-place-carousel';
import { PlacesMap, WORLD_CAMERA } from '@/components/places-map';
import { SearchFilterBar } from '@/components/search-filter-bar';
import { FilterPill, IconButton } from '@/components/ui';
import { useFollowingIds, useFriendUsernames } from '@/hooks/use-follows';
import { useMyTagSlugs } from '@/hooks/use-for-you';
import { useFilterOptions, usePlaces } from '@/hooks/use-places';
import { useReviewsByUser } from '@/hooks/use-reviews';
import { useUserId } from '@/hooks/use-session';
import { useUserLocation } from '@/hooks/use-user-location';
import { forYouRating } from '@/lib/for-you-rating';
import { cameraToFit, distanceMeters, type LatLng, type MapCamera } from '@/lib/map-geo';
import { hasFriendPost, placesInSearchedCountry } from '@/lib/place-search';
import type { Place } from '@/types/place';

// Map: the map fills the screen and the search floats on top of it. Each place
// is a stack of photos, friends' first; places close together share a pin with
// a count. Tapping a pin brings up a row of place cards along the bottom, which
// can be swiped through, and tapping a card opens Place details.
// See the Map page in the docs (docs/pages/03-map.md).

const NO_PLACES: Place[] = [];
const NO_USERNAMES: string[] = [];

// How far in the locate button zooms: a city and what's around it.
const LOCATE_ZOOM = 12;
// What the cards are assumed to measure until they've measured themselves.
const CARDS_HEIGHT_GUESS = 140;

// Adds the value if it's missing, removes it if it's there
function toggle(list: string[], value: string) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

function coordinatesOf(place: Place): LatLng | null {
  return place.latitude !== undefined && place.longitude !== undefined
    ? { latitude: place.latitude, longitude: place.longitude }
    : null;
}

export default function MapScreen() {
  const insets = useSafeAreaInsets();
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

  // Searching a country zooms to it; any other search moves the map to the first match;
  // clearing the search zooms back out.
  const searchCamera = useMemo<MapCamera>(() => {
    if (query.trim() && searchedCountryPlaces) {
      const country = cameraToFit(searchedCountryPlaces.flatMap((p) => coordinatesOf(p) ?? []));
      if (country) return country;
    }
    const first = places[0] ? coordinatesOf(places[0]) : null;
    return query.trim() && first ? { ...first, zoom: 10 } : WORLD_CAMERA;
  }, [places, query, searchedCountryPlaces]);

  // The locate button takes over the camera until the next search.
  const [locatedCamera, setLocatedCamera] = useState<MapCamera | null>(null);
  const camera = locatedCamera ?? searchCamera;

  function changeQuery(text: string) {
    setQuery(text);
    setLocatedCamera(null);
  }

  // Where you are. Nothing is asked until the locate button is tapped.
  const location = useUserLocation();

  async function locateMe() {
    const result = await location.locate();
    if (result.kind === 'found') {
      setLocatedCamera({ ...result.coords, zoom: LOCATE_ZOOM });
    } else if (result.kind === 'denied') {
      Alert.alert('Location is off', 'Turn on location for Oasis in Settings to see places near you and how far away they are.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ]);
    } else {
      Alert.alert("Couldn't find you", 'Check that location services are on, then try again.');
    }
  }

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

  // The cards, in swiping order: nearest first once we know where you are,
  // otherwise the best For you guess first (the average when there isn't one).
  // Only places that are on the map get a card.
  const myTagSlugs = useMyTagSlugs();
  const cardPlaces = useMemo(() => {
    const onMap = places.filter((place) => coordinatesOf(place) !== null);
    if (distances) return onMap.sort((a, b) => (distances.get(a.id) ?? 0) - (distances.get(b.id) ?? 0));
    const score = (place: Place) => {
      const guess = forYouRating(place, myTagSlugs);
      return guess.kind === 'rating' ? guess.value : place.averageRating;
    };
    return onMap.sort((a, b) => score(b) - score(a));
  }, [places, distances, myTagSlugs]);

  // The cards close by themselves if their place was filtered out.
  const selected = cardPlaces.find((p) => p.id === selectedId);

  // How much of the map the floating controls cover, so the map can keep pins clear of them.
  const [topChromeHeight, setTopChromeHeight] = useState(insets.top + 110);
  const [cardsHeight, setCardsHeight] = useState(CARDS_HEIGHT_GUESS);
  const bottomInset = selected ? cardsHeight + spacing.md * 2 : spacing.md;

  // When the keyboard opens it covers the bottom of the map, so the cards and the
  // locate button are lifted by however much of the map the keyboard covers.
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

  // The locate button rides up on top of the cards when they're showing.
  const locateLift = (selected ? cardsHeight + spacing.md : 0) + keyboardLift;
  const locateStyle = useAnimatedStyle(
    () => ({ transform: [{ translateY: withSpring(-locateLift, motion.spring.soft) }] }),
    [locateLift],
  );

  function openDetails(placeId: string) {
    router.push({ pathname: '/place/[id]', params: { id: placeId } });
  }

  return (
    <View ref={mapAreaRef} style={styles.screen} collapsable={false}>
      {/* The map shows right away; pins are added when they arrive */}
      <PlacesMap
        places={places}
        friendUsernames={friendUsernames}
        camera={camera}
        selectedId={selected?.id ?? null}
        onSelectPlace={setSelectedId}
        onViewDetails={openDetails}
        insets={{ top: topChromeHeight, bottom: bottomInset }}
        showsUserLocation={location.coords !== null}
      />

      {/* Search, filters and place-type pills, floating over the top of the map. Taps between them reach the map. */}
      <View
        style={[styles.top, { paddingTop: insets.top + TOP_BUFFER }]}
        pointerEvents="box-none"
        onLayout={(event) => setTopChromeHeight(event.nativeEvent.layout.height)}
      >
        <SearchFilterBar
          floating
          query={query}
          onChangeQuery={changeQuery}
          placeholder="Search places or cities"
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

        {/* The same place types as the filters sheet, one tap away. "All" clears them. */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.pillsRow}
          contentContainerStyle={styles.pills}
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
            <Text style={styles.bannerText}>No places match</Text>
          </View>
        )}
      </View>

      {/* On web the map is a list, so there's nothing to centre on. */}
      {Platform.OS !== 'web' && (
        <Animated.View style={[styles.locate, locateStyle]}>
          <View style={styles.floatingButton}>
            <IconButton name="locate" accessibilityLabel="Show where I am" onPress={locateMe} />
          </View>
        </Animated.View>
      )}

      {selected && (
        <View style={[styles.cards, { bottom: spacing.md + keyboardLift }]} pointerEvents="box-none">
          <MapPlaceCarousel
            places={cardPlaces}
            selectedId={selected.id}
            friendUsernames={friendUsernames}
            distances={distances}
            onSelect={setSelectedId}
            onOpen={openDetails}
            onHeight={setCardsHeight}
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
    fontWeight: '600',
    color: colors.text,
  },
  locate: {
    position: 'absolute',
    right: spacing.page,
    bottom: spacing.lg,
  },
  // The white button gets the search field's hairline, so it stands out on a pale map.
  floatingButton: {
    borderRadius: radius.round,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
    backgroundColor: colors.card,
  },
  cards: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
});
