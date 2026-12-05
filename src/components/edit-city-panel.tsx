import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { OnboardingDropdown } from '@/components/onboarding-dropdown';
import { COUNTRIES } from '@/lib/countries';
import { colors, spacing, type } from '@/theme';
import { EditPanelSheet } from '@/components/edit-panel-sheet';
import { textFieldStyles } from '@/components/text-field-styles';
import { Button, Icon, SearchField } from '@/components/ui';
import { useAddProfileCity, useCitySearch } from '@/hooks/use-cities';
import type { ProfileCity } from '@/services/profile-cities';
import { matchCities } from '@/utils/match-cities';

// Reused for both "Lives in" and "Dream trip" -- picked from the city list, not
// typed freely, because there's more than one city with a given name (e.g. more
// than one "Boston"), and the list tells them apart by country. Typing a city
// name that isn't in the list shows a Country field to add it -- the same
// thing that already happens behind the scenes when someone posts a review in
// a city the app doesn't know yet (see addProfileCity).
//
// The search box is the shared SearchField, the switch between searching and
// adding is a pale secondary button, the cities are plain rows with a black
// tick on the one that's picked, and Add is the black main button.

type EditCityPanelProps = {
  visible: boolean;
  title: string; // "Lives in" or "Dream trip"
  selectedCityId?: string;
  addLabel?: string;
  onSelect: (city: ProfileCity) => void; // the whole city, so callers don't look it up again
  onClose: () => void;
};

export function EditCityPanel({ visible, title, selectedCityId, onSelect, onClose, addLabel = 'Add destination' }: EditCityPanelProps) {
  const [query, setQuery] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [cityName, setCityName] = useState('');
  const [country, setCountry] = useState('');
  // The whole city list, fetched ONCE and kept. The matching happens here as
  // you type, so the results change with the keystroke instead of a round trip
  // later (see src/utils/match-cities.ts).
  const citySearch = useCitySearch('');
  const results = matchCities(citySearch.data ?? [], query);
  const addCity = useAddProfileCity();

  const trimmedName = cityName.trim();
  const trimmedCountry = country.trim();
  const canAdd = trimmedName.length > 0 && trimmedCountry.length > 0;

  function closePanel() {
    setQuery('');
    setCountry('');
    setCityName('');
    setIsAdding(false);
    Keyboard.dismiss();
    addCity.reset();
    onClose();
  }

  function selectCity(city: ProfileCity) {
    onSelect(city);
    onClose();
    setQuery('');
    setCountry('');
    setCityName('');
    setIsAdding(false);
    Keyboard.dismiss();
    addCity.reset();
  }

  function handleAdd() {
    if (!canAdd || addCity.isPending) return;
    addCity.mutate({ name: trimmedName, country: trimmedCountry }, { onSuccess: selectCity });
  }

  return (
    <EditPanelSheet
      visible={visible}
      title={title}
      onClose={closePanel}
      // A searchable list: the sheet keeps its size as the results change.
      fillHeight
      headerContent={
        <View style={styles.headerContent}>
          {/* 'words', because a city that isn't listed gets added under
              exactly what was typed here. Search dismisses the keyboard. */}
          <SearchField
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              setIsAdding(false);
              addCity.reset();
            }}
            placeholder="Search for a city"
            autoCapitalize="words"
            onSubmit={Keyboard.dismiss}
          />
          {isAdding && (
            <Button
              label="← Back to destinations"
              variant="secondary"
              size="large"
              onPress={() => {
                setIsAdding(false);
                setQuery('');
                addCity.reset();
                Keyboard.dismiss();
              }}
            />
          )}
          {!isAdding && (
            <Button
              label={`+ ${addLabel}`}
              variant="secondary"
              size="large"
              onPress={() => {
                setCityName(query.trim());
                setIsAdding(true);
                addCity.reset();
                Keyboard.dismiss();
              }}
            />
          )}
        </View>
      }
    >
      {!isAdding && (
        // A plain list of rows rather than a FlatList. A FlatList inside the
        // sheet's ScrollView is a scrolling list inside a scrolling list,
        // which React Native tells you not to do -- it only renders the first
        // handful of rows and never fills in the rest as you scroll, because
        // it never sees a scroll of its own. There are a few dozen cities, so
        // drawing them all costs nothing.
        <View>
          {results.length === 0 ? (
            citySearch.isPending ? (
              <Text style={styles.empty}>Loading destinations…</Text>
            ) : citySearch.isError ? (
              <Pressable accessibilityRole="button" onPress={() => void citySearch.refetch()}>
                <Text style={styles.error}>Could not load destinations. Tap to retry.</Text>
              </Pressable>
            ) : (
              <Text style={styles.empty}>No matching destinations. Choose {addLabel.toLowerCase()} to enter one.</Text>
            )
          ) : (
            results.map((item) => (
              <Pressable
                key={item.id}
                style={styles.row}
                onPress={() => selectCity(item)}
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${item.country}`}
                accessibilityState={{ selected: item.id === selectedCityId }}
              >
                <Text style={styles.cityName}>{item.name}</Text>
                <Text style={styles.cityCountry}>{item.country}</Text>
                {item.id === selectedCityId && <Icon name="check" size={18} color={colors.text} />}
              </Pressable>
            ))
          )}
        </View>
      )}

      {isAdding && (
        <View style={styles.addSection}>
          <Text style={styles.addLabel}>Enter the full city name and choose its country.</Text>
          <TextInput
            style={textFieldStyles.field}
            accessibilityLabel="City name"
            placeholder="City name"
            placeholderTextColor={colors.textMuted}
            value={cityName}
            onChangeText={(text) => {
              setCityName(text);
              addCity.reset();
            }}
            autoCapitalize="words"
            returnKeyType="done"
            submitBehavior="blurAndSubmit"
            onSubmitEditing={Keyboard.dismiss}
          />
          <OnboardingDropdown
            label="Country"
            searchable
            options={COUNTRIES.map((item) => ({ label: item.name, value: item.name }))}
            value={country}
            onChange={(value) => {
              setCountry(value);
              addCity.reset();
            }}
          />
          <Button
            label={addCity.isPending ? 'Adding…' : addLabel}
            size="large"
            align="stretch"
            onPress={handleAdd}
            disabled={!canAdd || addCity.isPending}
          />
          {addCity.isError && <Text style={styles.error}>Couldn’t add that trip. Your entries are still here. Please try again.</Text>}
        </View>
      )}
    </EditPanelSheet>
  );
}

const styles = StyleSheet.create({
  headerContent: {
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  // No lines between cities: 12pt above and below each row keeps them apart.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  cityName: {
    fontSize: type.body,
    fontWeight: '600',
    color: colors.text,
  },
  cityCountry: {
    flex: 1,
    fontSize: type.label,
    color: colors.textMuted,
  },
  empty: {
    fontSize: type.body,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  addSection: {
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  addLabel: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  // There's no red in the design system; this is the darkened pink AuthInput
  // already uses for errors.
  error: {
    color: colors.roseText,
    fontSize: type.label,
    textAlign: 'center',
  },
});
