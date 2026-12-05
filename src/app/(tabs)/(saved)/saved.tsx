import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CollectionCard } from '@/components/collection-card';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SavedPlaceRow } from '@/components/saved-place-row';
import { FilterPill, Icon } from '@/components/ui';
import { ALL_SAVED_ID, useCollections } from '@/hooks/use-collections';
import { useAllSavedPlaces, useLooseSavedPlaces } from '@/hooks/use-saves';
import { everyPlaceIn } from '@/lib/collection-tree';
import { colors, radius, spacing, TOP_BUFFER, type } from '@/theme';
import { Collection } from '@/types/collection';

// The Saved tab: the user's collections, and the places they've saved
// but not put in a collection yet.
//
// NOTE: docs/pages/05-saved-collections.md asks for a search box and a sort
// control at the top. This uses filter pills instead for now.

export default function SavedPage() {
  // The three lists come from the shared cache. Saving or unsaving anywhere,
  // or making a collection on the New collection screen, refreshes them, so
  // this tab is up to date whenever you come back to it.
  const collectionsQuery = useCollections();
  const looseQuery = useLooseSavedPlaces();
  const allSavedQuery = useAllSavedPlaces();
  const isLoading = collectionsQuery.isPending || looseQuery.isPending || allSavedQuery.isPending;
  const collections = collectionsQuery.data ?? [];
  const savedPlaces = looseQuery.data ?? [];
  const allSavedPlaces = allSavedQuery.data ?? [];

  // Which filter pill is selected. 'All' means don't filter anything out.
  const [selectedFilter, setSelectedFilter] = useState('All');

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
      </View>
    );
  }

  // Build the filter pills: "All", then one per country we actually have places in.
  const countries: string[] = [];
  for (const place of allSavedPlaces) {
    if (!countries.includes(place.country)) {
      countries.push(place.country);
    }
  }
  const filters = ['All', ...countries];

  // Does this collection have any place from the selected country?
  function collectionMatchesFilter(collection: Collection) {
    if (selectedFilter === 'All') {
      return true;
    }

    // Looks inside its sub-collections too, all three levels.
    for (const place of everyPlaceIn(collection)) {
      if (place.country === selectedFilter) {
        return true;
      }
    }

    return false;
  }

  const visibleCollections = collections.filter(collectionMatchesFilter);

  const visiblePlaces = savedPlaces.filter((place) => {
    if (selectedFilter === 'All') {
      return true;
    }
    return place.country === selectedFilter;
  });

  // "Other Saved" is always the first card. It isn't a real collection the user made,
  // so it gets built here out of every saved place.
  // allSavedPlaces comes back NEWEST first, but a real collection's places come
  // back oldest first. The card takes its picture from the last place in the
  // list, so this is flipped to match. Only the card uses it -- opening it
  // loads the places again in their own order.
  const allSavedCard: Collection = {
    id: ALL_SAVED_ID,
    name: 'Other Saved',
    places: [...allSavedPlaces].reverse(),
  };

  // Expo Router checks these paths, so the route is named with [id] in it and the
  // real id is passed separately as a param.
  function openCollection(collectionId: string) {
    router.push({ pathname: '/collection/[id]', params: { id: collectionId } });
  }

  function openPlace(placeId: string) {
    router.push({ pathname: '/place/[id]', params: { id: placeId } });
  }

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <Text style={styles.pageTitle}>Saved</Text>

      {/* Filter pills. Tapping one stores its name, and the lists below get filtered. */}
      <ScrollView
        horizontal
        style={styles.filterRow}
        contentContainerStyle={styles.filterRowContent}
        showsHorizontalScrollIndicator={false}
      >
        {filters.map((filter) => (
          <FilterPill
            key={filter}
            label={filter}
            selected={selectedFilter === filter}
            onPress={() => setSelectedFilter(filter)}
          />
        ))}
      </ScrollView>

      {/* The heading and the + that makes a new collection sit on one line */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionHeading}>Collections</Text>
        <Pressable
          onPress={() => router.push('/new-collection')}
          accessibilityRole="button"
          accessibilityLabel="New collection"
          style={styles.addPill}
        >
          <Icon name="add" size={16} color={colors.secondaryText} />
          <Text style={styles.addPillText}>New</Text>
        </Pressable>
      </View>

      {/* The "Other Saved" card only makes sense when nothing is filtered out */}
      {selectedFilter === 'All' && (
        <CollectionCard
          collection={allSavedCard}
          index={0}
          onPress={() => openCollection(allSavedCard.id)}
        />
      )}

      {visibleCollections.length === 0 && selectedFilter !== 'All' ? (
        <Text style={styles.emptyText}>No collections in {selectedFilter}.</Text>
      ) : (
        // `index` here is the position in the list -- it picks which of the
        // three gradients the tile uses, so neighbouring tiles don't match.
        visibleCollections.map((collection, index) => (
          <CollectionCard
            key={collection.id}
            collection={collection}
            index={index + 1}
            onPress={() => openCollection(collection.id)}
          />
        ))
      )}

      <Text style={styles.sectionHeading}>Saved places</Text>

      {visiblePlaces.length === 0 ? (
        <Text style={styles.emptyText}>
          Saved places that aren&apos;t in a collection will show up here. Try saving a place from the map or the
          explore page!
        </Text>
      ) : (
        visiblePlaces.map((place) => (
          <SavedPlaceRow key={place.id} place={place} onPress={() => openPlace(place.id)} />
        ))
      )}
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    paddingTop: TOP_BUFFER,
    flex: 1,
    backgroundColor: colors.background,
  },
  pageContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: {
    fontWeight: 'bold',
    fontSize: type.screenTitle,
    letterSpacing: -1,
    color: colors.text,
  },
  filterRow: {
    // A horizontal list inside a vertical one. marginHorizontal cancels out the
    // page padding so the pills can scroll all the way to the screen edge.
    marginHorizontal: -spacing.lg,
  },
  filterRowContent: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  sectionHeading: {
    fontWeight: 'bold',
    fontSize: type.heading,
    letterSpacing: -0.5,
    paddingTop: spacing.sm,
    color: colors.text,
  },
  // Heading on the left, + on the right. The space on top keeps it clear of
  // the filter pills above.
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
  },
  // A pill, the same shape and colours as the secondary Button in the design
  // system -- it isn't <Button /> itself only because that doesn't take an icon.
  addPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 36,
    backgroundColor: colors.secondaryFill,
    borderRadius: radius.round,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  addPillText: {
    fontWeight: '600',
    fontSize: type.label,
    color: colors.secondaryText,
  },
  emptyText: {
    fontSize: type.body,
    color: colors.textMuted,
  },
});
