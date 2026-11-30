import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Button, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { PlaceCard } from '@/components/place-card';
import { SearchFilterBar } from '@/components/search-filter-bar';
import { SuggestionStrip } from '@/components/suggestion-strip';
import { useFilterOptions, usePlaces } from '@/hooks/use-places';
import { useFollowingIds } from '@/hooks/use-follows';
import { useSearchProfiles } from '@/hooks/use-profiles';
import { useSession } from '@/hooks/use-session';
import { hasFriendPost, mergeSearchResults, placesInSearchedCountry } from '@/lib/place-search';
import type { Suggestion } from '@/lib/suggestions';
import { TOP_BUFFER } from '@/theme';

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

export default function ExploreScreen() {
  const { user } = useSession();

  if (!user) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <View style={styles.center}>
          <Text accessibilityRole="header">Feed preview</Text>
          <Text>Tap New post in the bottom bar to try the form.</Text>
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
  const [onlyFriends, setOnlyFriends] = useState(false);
  const filterOptions = useFilterOptions();

  const places = usePlaces({ query, rules: suggestion?.rules, placeTypes, suitedFor });
  // Same filters without the search text. Place search only matches names and cities, so this is
  // how a typed country is found.
  const withoutText = usePlaces({ rules: suggestion?.rules, placeTypes, suitedFor });
  // People whose name or username matches the same text.
  const people = useSearchProfiles(query).data;
  const searching = query.trim().length >= 2;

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
    if (!onlyFriends) return found;
    const friends = new Set(followingIds ?? []);
    return found.filter((place) => hasFriendPost(place, friends));
  }, [places.data, withoutText.data, query, onlyFriends, followingIds]);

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
    setOnlyFriends(false);
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <SearchFilterBar
        query={query}
        onChangeQuery={setQuery}
        placeTypes={placeTypes}
        suitedFor={suitedFor}
        onChangePlaceTypes={setPlaceTypes}
        onChangeSuitedFor={setSuitedFor}
        placeTypeOptions={filterOptions.placeTypes}
        suitedForOptions={filterOptions.suitedFor}
        onlyFriends={onlyFriends}
        onChangeOnlyFriends={setOnlyFriends}
      />

      {places.isPending ? (
        <ActivityIndicator style={styles.center} />
      ) : places.isError ? (
        <View style={styles.center}>
          <Text>Something went wrong loading places.</Text>
          <Button title="Try again" onPress={() => places.refetch()} />
        </View>
      ) : (
        <FlatList
          data={visiblePlaces}
          keyExtractor={(place) => place.id}
          // In the header rather than above the list, so the tiles scroll
          // away as you read instead of taking up the top of the screen the
          // whole time.
          ListHeaderComponent={
            <>
              {searching && people && people.length > 0 && (
                <View style={styles.people}>
                  <Text accessibilityRole="header" style={styles.peopleTitle}>
                    People
                  </Text>
                  {people.map((person) => (
                    <Pressable
                      key={person.id}
                      style={styles.person}
                      accessibilityRole="button"
                      onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } })}
                    >
                      <Avatar
                        name={person.name}
                        username={person.username}
                        uri={person.profilePicture}
                        userId={person.id}
                        avatarHue={person.avatarHue}
                        size={40}
                      />
                      <View>
                        <Text style={styles.personName}>{person.name}</Text>
                        <Text>@{person.username}</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              )}
              <SuggestionStrip selectedId={suggestion?.id ?? null} onSelect={setSuggestion} />
            </>
          }
          renderItem={({ item }) => (
            <PlaceCard
              place={item}
              width={width}
              onPress={() => router.push({ pathname: '/place/[id]', params: { id: item.id } })}
            />
          )}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text>
                {suggestion === null
                  ? 'No places match your search'
                  : `Nothing under ${suggestion.title} matches your search`}
              </Text>
              <Button title="Clear filters" onPress={clearFilters} />
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingTop: TOP_BUFFER,
    flex: 1,
  },
  people: {
    paddingHorizontal: 12,
    paddingBottom: 8,
    gap: 8,
  },
  peopleTitle: {
    fontWeight: '600',
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  personName: {
    fontWeight: 'bold',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 24,
  },
});
