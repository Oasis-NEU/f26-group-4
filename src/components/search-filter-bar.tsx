import { useState, type ReactNode } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { Button, FilterPill, IconButton, SearchField, SectionHeading } from '@/components/ui';
import { borderWidth, colors, letterSpacing, radius, spacing, type } from '@/theme';

// The search field with a round filters button beside it. The button opens a
// sheet of filters (place type and suited for).
// Used by Explore and the Map. It holds no data itself: the screen owns the text and the
// chosen filters and passes them in, then re-fetches when they change.
//
// It draws no background of its own, so it works sitting on the page (Explore)
// and floating over the map.

type SearchFilterBarProps = {
  query: string;
  onChangeQuery: (text: string) => void;
  placeholder?: string; // says what's being searched, e.g. "Search places or cities"
  placeTypes: string[]; // the chosen place types
  suitedFor: string[]; // the chosen suited-for tags
  onChangePlaceTypes: (values: string[]) => void;
  onChangeSuitedFor: (values: string[]) => void;
  placeTypeOptions: string[]; // every place type to choose from
  suitedForOptions: string[]; // every suited-for tag to choose from
  // Optional 'My posts' switch. Only screens that pass onChangeOnlyMine show the Posts section (the Map).
  onlyMine?: boolean;
  onChangeOnlyMine?: (value: boolean) => void;
  // Optional "friends' posts" switch: only places a friend has reviewed. Shown in the Posts section
  // on screens that pass onChangeOnlyFriends (Explore).
  onlyFriends?: boolean;
  onChangeOnlyFriends?: (value: boolean) => void;
  right?: ReactNode; // optional extra button after the filters button, e.g. the Upload `+`
  // Floating over the Map: the white filters button gets the same hairline as the
  // search field, so it doesn't melt into a pale map. Off on Explore.
  floating?: boolean;
};

// Adds the value if it's missing, removes it if it's there
function toggle(list: string[], value: string) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function SearchFilterBar({
  query,
  onChangeQuery,
  placeholder = 'Search places',
  placeTypes,
  suitedFor,
  onChangePlaceTypes,
  onChangeSuitedFor,
  placeTypeOptions,
  suitedForOptions,
  onlyMine,
  onChangeOnlyMine,
  onlyFriends,
  onChangeOnlyFriends,
  right,
  floating = false,
}: SearchFilterBarProps) {
  const [open, setOpen] = useState(false);
  const activeCount = placeTypes.length + suitedFor.length + (onlyMine ? 1 : 0) + (onlyFriends ? 1 : 0);

  return (
    <View style={styles.bar}>
      <View style={styles.search}>
        <SearchField value={query} onChangeText={onChangeQuery} placeholder={placeholder} />
      </View>

      <View style={floating && styles.floatingButton}>
        <IconButton
          name="filter"
          accessibilityLabel={activeCount > 0 ? `Filters, ${activeCount} on` : 'Filters'}
          onPress={() => setOpen(true)}
        />
        {/* How many filters are on, as a black dot on the button: black means on. */}
        {activeCount > 0 && (
          <View style={styles.count} pointerEvents="none">
            <Text style={styles.countText}>{activeCount}</Text>
          </View>
        )}
      </View>
      {right}

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <View style={styles.sheet}>
          <Text accessibilityRole="header" style={styles.sheetTitle}>
            Filters
          </Text>

          {(onChangeOnlyMine || onChangeOnlyFriends) && (
            <View style={styles.section}>
              <SectionHeading>Posts</SectionHeading>
              <View style={styles.chips}>
                {onChangeOnlyMine && (
                  <FilterPill surface label="my posts" selected={!!onlyMine} onPress={() => onChangeOnlyMine(!onlyMine)} />
                )}
                {onChangeOnlyFriends && (
                  <FilterPill
                    surface
                    label="friends' posts"
                    selected={!!onlyFriends}
                    onPress={() => onChangeOnlyFriends(!onlyFriends)}
                  />
                )}
              </View>
            </View>
          )}

          <View style={styles.section}>
            <SectionHeading>Place type</SectionHeading>
            <View style={styles.chips}>
              {placeTypeOptions.map((option) => (
                <FilterPill
                  surface
                  key={option}
                  label={option}
                  selected={placeTypes.includes(option)}
                  onPress={() => onChangePlaceTypes(toggle(placeTypes, option))}
                />
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeading>Suited for</SectionHeading>
            <View style={styles.chips}>
              {suitedForOptions.map((option) => (
                <FilterPill
                  surface
                  key={option}
                  label={option}
                  selected={suitedFor.includes(option)}
                  onPress={() => onChangeSuitedFor(toggle(suitedFor, option))}
                />
              ))}
            </View>
          </View>

          <View style={styles.sheetButtons}>
            <Button
              label="Clear"
              variant="secondary"
              onPress={() => {
                onChangePlaceTypes([]);
                onChangeSuitedFor([]);
                onChangeOnlyMine?.(false);
                onChangeOnlyFriends?.(false);
              }}
            />
            {/* Done is the sheet's one main action, so it takes the rest of the row. */}
            <View style={styles.done}>
              <Button label="Done" align="stretch" onPress={() => setOpen(false)} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.page,
  },
  search: {
    flex: 1,
  },
  floatingButton: {
    borderRadius: radius.round,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
  },
  count: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
  },
  countText: {
    fontSize: type.tiny,
    fontWeight: '600',
    color: colors.textOnDark,
  },
  sheet: {
    flex: 1,
    padding: spacing.page,
    gap: spacing.xl,
    backgroundColor: colors.canvas,
  },
  sheetTitle: {
    fontSize: type.title,
    fontWeight: '800',
    letterSpacing: letterSpacing.title,
    color: colors.text,
  },
  section: {
    gap: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  sheetButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  done: {
    flex: 1,
  },
});
