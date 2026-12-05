import { useState, type ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, FilterPill, IconButton, SearchField, SectionHeading } from '@/components/ui';
import { colors, letterSpacing, radius, spacing, type } from '@/theme';
import { toggle } from '@/utils/toggle';

// The search field with a round filters button beside it. The button opens a
// sheet of filters (countries, place type and suited for).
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
  // Optional Countries section: one pill per country that has places in it.
  // Only screens that pass onChangeCountries show it (Explore).
  countries?: string[];
  onChangeCountries?: (values: string[]) => void;
  countryOptions?: string[];
  // Optional 'My posts' switch. Only screens that pass onChangeOnlyMine show the Posts section (the Map).
  onlyMine?: boolean;
  onChangeOnlyMine?: (value: boolean) => void;
  // Optional "friends' posts" switch: only places a friend has reviewed. Shown in the Posts section
  // on screens that pass onChangeOnlyFriends (Explore).
  onlyFriends?: boolean;
  onChangeOnlyFriends?: (value: boolean) => void;
  right?: ReactNode; // optional extra button after the filters button, e.g. the Upload `+`
  // Floating over the Map: the white filters button gets the same hairline as the
  // search field (IconButton's `floating` look), so it doesn't melt into a pale map. Off on Explore.
  floating?: boolean;
};

// One section's pills, laid out in three rows that you swipe sideways. The
// lists keep growing -- anyone posting can add a new "suited for" tag -- so a
// block that wrapped downwards would push the Done button off the bottom of
// the sheet. Three rows is a compromise: you see plenty at once, and the
// sheet's height never changes however many tags there are.
//
// The pills are dealt out across the rows like cards (first, second, third,
// first, ...), which keeps the three rows roughly the same length. A section
// with one or two pills only draws the rows it needs.
//
// The negative margin cancels the sheet's padding so the pills can scroll all
// the way to the screen's edge, and the padding on the content puts the first
// one back where it belongs.

const PILL_ROWS = 3;

type PillGridProps = {
  options: string[];
  isSelected: (option: string) => boolean;
  onToggle: (option: string) => void;
};

function PillGrid({ options, isSelected, onToggle }: PillGridProps) {
  // Deal the options into three rows.
  const rows: string[][] = [];
  for (let i = 0; i < PILL_ROWS; i++) {
    rows.push([]);
  }
  for (let i = 0; i < options.length; i++) {
    rows[i % PILL_ROWS].push(options[i]);
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.chipScroller}
      contentContainerStyle={styles.chipRows}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.chipRowsInner}>
        {rows.map((row, rowIndex) =>
          // An empty row would still take up space, so it isn't drawn.
          row.length === 0 ? null : (
            <View key={rowIndex} style={styles.chipRow}>
              {row.map((option) => (
                <FilterPill
                  surface
                  key={option}
                  label={option}
                  selected={isSelected(option)}
                  onPress={() => onToggle(option)}
                />
              ))}
            </View>
          ),
        )}
      </View>
    </ScrollView>
  );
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
  countries = [],
  onChangeCountries,
  countryOptions = [],
  onlyMine,
  onChangeOnlyMine,
  onlyFriends,
  onChangeOnlyFriends,
  right,
  floating = false,
}: SearchFilterBarProps) {
  const [open, setOpen] = useState(false);
  const activeCount =
    placeTypes.length + suitedFor.length + countries.length + (onlyMine ? 1 : 0) + (onlyFriends ? 1 : 0);

  return (
    <View style={styles.bar}>
      <View style={styles.search}>
        <SearchField value={query} onChangeText={onChangeQuery} placeholder={placeholder} />
      </View>

      <View>
        <IconButton
          name="filter"
          variant={floating ? 'floating' : 'surface'}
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
              <View style={styles.chipRow}>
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

          {onChangeCountries && countryOptions.length > 0 && (
            <View style={styles.section}>
              <SectionHeading>Countries</SectionHeading>
              <PillGrid
                options={countryOptions}
                isSelected={(option) => countries.includes(option)}
                onToggle={(option) => onChangeCountries(toggle(countries, option))}
              />
            </View>
          )}

          <View style={styles.section}>
            <SectionHeading>Place type</SectionHeading>
            <PillGrid
              options={placeTypeOptions}
              isSelected={(option) => placeTypes.includes(option)}
              onToggle={(option) => onChangePlaceTypes(toggle(placeTypes, option))}
            />
          </View>

          <View style={styles.section}>
            <SectionHeading>Suited for</SectionHeading>
            <PillGrid
              options={suitedForOptions}
              isSelected={(option) => suitedFor.includes(option)}
              onToggle={(option) => onChangeSuitedFor(toggle(suitedFor, option))}
            />
          </View>

          <View style={styles.sheetButtons}>
            <Button
              label="Clear"
              variant="secondary"
              onPress={() => {
                onChangePlaceTypes([]);
                onChangeSuitedFor([]);
                onChangeCountries?.([]);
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
  // The scroller itself, pulled out to the edges of the sheet.
  chipScroller: {
    marginHorizontal: -spacing.page,
    // Without this a horizontal ScrollView inside a column tries to be as tall
    // as the sheet.
    flexGrow: 0,
  },
  chipRows: {
    paddingHorizontal: spacing.page,
  },
  // The three rows, stacked.
  chipRowsInner: {
    gap: spacing.sm,
  },
  // One row of pills.
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
