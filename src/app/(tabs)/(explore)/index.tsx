import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { PlaceCard } from '@/components/place-card';
import { SearchFilterBar } from '@/components/search-filter-bar';
import { SuggestionStrip } from '@/components/suggestion-strip';
import { Button, Icon, SectionHeading } from '@/components/ui';
import { useCitySearch } from '@/hooks/use-cities';
import { useFilterOptions, usePlaces } from '@/hooks/use-places';
import { useFollowingIds } from '@/hooks/use-follows';
import { useSearchProfiles } from '@/hooks/use-profiles';
import { useSession } from '@/hooks/use-session';
import { hasFriendPost, mergeSearchResults, placesInSearchedCountry } from '@/lib/place-search';
import type { Suggestion } from '@/lib/suggestions';
import type { ProfileCity } from '@/services/profile-cities';
import { colors, letterSpacing, lineHeight, spacing, TOP_BUFFER, type } from '@/theme';

// Explore: the app's home screen. A row of tiles across the top, then one
// place card per place in a vertical list underneath.
//
// This used to be two tabs. "Explore" was a separate page of big city tiles,
// and tapping one opened a third screen listing that city's places -- the same
// places as the feed, reached a different way. They're one screen now: the
// tiles filter the list underneath instead of going anywhere.
//
// A tile is a theme like "Hikes in France", not just a city. What it stands
// for is a set of CollectionRules, the same type collections use, which the
// feed passes straight to usePlaces().

// How many city suggestions to offer at once. Any more and they push the
// places off the screen.
const MAX_CITY_SUGGESTIONS = 5;

// The cities whose name or country contains what's been typed, so "france"
// offers Paris and Nice, and "par" offers Paris.
function matchCities(cities: ProfileCity[], query: string): ProfileCity[] {
  const text = query.trim().toLowerCase();
  return cities.filter(
    (city) => city.name.toLowerCase().includes(text) || city.country.toLowerCase().includes(text),
  );
}

export default function ExploreScreen() {
  const { user } = useSession();

  if (!user) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <View style={styles.center}>
          <Text accessibilityRole="header" style={styles.emptyTitle}>
            Feed preview
          </Text>
          <Text style={styles.message}>Tap New post in the bottom bar to try the form.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return <SignedInExplore />;
}

function SignedInExplore() {
  const { width } = useWindowDimensions();

  // Search text and filters; changing any of them loads the matching places.
  // The tile at the top is a filter like the others -- the whole Suggestion is
  // kept rather than just its rules, so the row knows which one to light up
  // and the empty state can say which one found nothing.
  const [query, setQuery] = useState('');
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [placeTypes, setPlaceTypes] = useState<string[]>([]);
  const [suitedFor, setSuitedFor] = useState<string[]>([]);
  // The countries filter. Done here rather than in the query because the
  // country is already on every place that comes back.
  const [countries, setCountries] = useState<string[]>([]);
  const [onlyFriends, setOnlyFriends] = useState(false);
  const filterOptions = useFilterOptions();

  const places = usePlaces({ query, rules: suggestion?.rules, placeTypes, suitedFor });
  // Same filters without the search text. Place search only matches names and cities, so this is
  // how a typed country is found.
  const withoutText = usePlaces({ rules: suggestion?.rules, placeTypes, suitedFor });
  // People whose name or username matches the same text.
  const people = useSearchProfiles(query).data;
  const searching = query.trim().length >= 2;

  // Every city, fetched once and kept, so the suggestions under the search box
  // appear as you type without asking the server again on every letter.
  const allCities = useCitySearch('').data ?? [];
  const citySuggestions = searching ? matchCities(allCities, query).slice(0, MAX_CITY_SUGGESTIONS) : [];

  // "friends' posts": only places that someone the signed-in user follows has reviewed.
  const { user } = useSession();
  const followingIds = useFollowingIds(user?.id).data;
  const visiblePlaces = useMemo(() => {
    if (!places.data) return places.data;
    // Searching a country adds every place in it; the places the text matches by name stay too.
    const found = mergeSearchResults(
      places.data,
      placesInSearchedCountry(withoutText.data ?? [], query),
    );
    // Keep only the chosen countries, if any are on.
    const inCountry =
      countries.length === 0 ? found : found.filter((place) => countries.includes(place.country));
    if (!onlyFriends) return inCountry;
    const friends = new Set(followingIds ?? []);
    return inCountry.filter((place) => hasFriendPost(place, friends));
  }, [places.data, withoutText.data, query, countries, onlyFriends, followingIds]);

  // Pull to refresh. A local flag, because isRefetching is also true during
  // background refetches (docs/data-layer.md, "Showing states").
  const [refreshing, setRefreshing] = useState(false);
  async function handleRefresh() {
    setRefreshing(true);
    await places.refetch();
    setRefreshing(false);
  }

  function clearFilters() {
    setQuery('');
    setSuggestion(null);
    setPlaceTypes([]);
    setSuitedFor([]);
    setCountries([]);
    setOnlyFriends(false);
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* The large-title header (docs/design/components.md#headers): the title,
          then the search field 16pt below it. It stays put while the list
          scrolls, so search is always in reach. */}
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          Explore
        </Text>
        <SearchFilterBar
          query={query}
          onChangeQuery={setQuery}
          placeholder="Search places and people"
          placeTypes={placeTypes}
          suitedFor={suitedFor}
          onChangePlaceTypes={setPlaceTypes}
          onChangeSuitedFor={setSuitedFor}
          placeTypeOptions={filterOptions.placeTypes}
          suitedForOptions={filterOptions.suitedFor}
          countries={countries}
          onChangeCountries={setCountries}
          countryOptions={filterOptions.countries}
          onlyFriends={onlyFriends}
          onChangeOnlyFriends={setOnlyFriends}
        />
      </View>

      {places.isPending ? (
        <ActivityIndicator style={styles.center} color={colors.textMuted} />
      ) : places.isError ? (
        <View style={styles.center}>
          <Text style={styles.message}>Something went wrong loading places.</Text>
          <Button label="Try again" variant="secondary" onPress={() => places.refetch()} />
        </View>
      ) : (
        <FlatList
          data={visiblePlaces}
          keyExtractor={(place) => place.id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          // In the header rather than above the list, so the tiles scroll
          // away as you read instead of taking up the top of the screen the
          // whole time.
          ListHeaderComponent={
            <View style={styles.listHeader}>
              {/* Cities you might mean. Tapping one puts its name in the search
                  box, which filters the places below to that city. */}
              {citySuggestions.length > 0 && (
                <View style={styles.people}>
                  <SectionHeading>Cities</SectionHeading>
                  {citySuggestions.map((city) => (
                    <Pressable
                      key={city.id}
                      style={({ pressed }) => [styles.person, pressed && styles.pressed]}
                      accessibilityRole="button"
                      accessibilityLabel={`Search ${city.name}, ${city.country}`}
                      onPress={() => setQuery(city.name)}
                    >
                      <Icon name="map" size={20} color={colors.textMuted} />
                      <View style={styles.personText}>
                        <Text style={styles.personName} numberOfLines={1}>
                          {city.name}
                        </Text>
                        <Text style={styles.personUsername} numberOfLines={1}>
                          {city.country}
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              )}

              {searching && people && people.length > 0 && (
                <View style={styles.people}>
                  <SectionHeading>People</SectionHeading>
                  {people.map((person) => (
                    <Pressable
                      key={person.id}
                      style={({ pressed }) => [styles.person, pressed && styles.pressed]}
                      accessibilityRole="button"
                      accessibilityLabel={`${person.name}, @${person.username}`}
                      onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } })}
                    >
                      <Avatar
                        name={person.name}
                        username={person.username}
                        uri={person.profilePicture}
                        userId={person.id}
                        avatarHue={person.avatarHue}
                        size={44}
                      />
                      <View style={styles.personText}>
                        <Text style={styles.personName} numberOfLines={1}>
                          {person.name}
                        </Text>
                        <Text style={styles.personUsername} numberOfLines={1}>
                          @{person.username}
                        </Text>
                      </View>
                      <Icon name="forward" size={20} color={colors.textMuted} />
                    </Pressable>
                  ))}
                </View>
              )}
              <SuggestionStrip selectedId={suggestion?.id ?? null} onSelect={setSuggestion} />
            </View>
          }
          renderItem={({ item }) => (
            <PlaceCard
              place={item}
              // PlaceCard sits inside the page margins, so its photo is the
              // screen minus those, not the whole screen.
              width={width - spacing.page * 2}
              onPress={() => router.push({ pathname: '/place/[id]', params: { id: item.id } })}
            />
          )}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>Nothing here yet</Text>
              <Text style={styles.message}>
                {suggestion === null
                  ? 'No places match your search.'
                  : `Nothing under ${suggestion.title} matches your search.`}
              </Text>
              <Button label="Clear filters" variant="secondary" onPress={clearFilters} />
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // The warm paper canvas. White things (the search field, the cards' chips)
  // sit on it.
  screen: {
    flex: 1,
    paddingTop: TOP_BUFFER,
    backgroundColor: colors.canvas,
  },
  // Title, then 16pt to the search field. The bar brings its own page margins.
  // The extra space on top is on top of the screen's TOP_BUFFER, so the big
  // title isn't crowded up against the status bar.
  header: {
    gap: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
  },
  title: {
    paddingHorizontal: spacing.page,
    fontSize: type.largeTitle,
    lineHeight: lineHeight.largeTitle,
    fontWeight: '800',
    letterSpacing: letterSpacing.largeTitle,
    color: colors.text,
  },
  list: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  // 24pt between the header sections and down to the first card.
  listHeader: {
    gap: spacing.xl,
    paddingBottom: spacing.xl,
  },
  people: {
    paddingHorizontal: spacing.page,
    gap: spacing.md,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.7,
  },
  // flex: 1 so a long name stops at the chevron instead of pushing it off.
  personText: {
    flex: 1,
    gap: 2,
  },
  personName: {
    fontSize: type.heading,
    fontWeight: '700',
    color: colors.text,
  },
  personUsername: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.page,
    paddingVertical: spacing.section,
  },
  emptyTitle: {
    fontSize: type.heading,
    fontWeight: '700',
    color: colors.text,
  },
  message: {
    fontSize: type.body,
    lineHeight: lineHeight.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
});
