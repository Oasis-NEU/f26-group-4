import { useState } from 'react';
import { Keyboard, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { OnboardingDropdown } from '@/components/onboarding-dropdown';
import { COUNTRIES } from '@/lib/countries';
import { colors, radius, spacing, type } from '@/theme';
import { EditPanelSheet } from '@/components/edit-panel-sheet';
import { useAddProfileCity, useCitySearch } from '@/hooks/use-cities';
import type { ProfileCity } from '@/services/profile-cities';

// Reused for both "Lives in" and "Dream trip" -- picked from the city list, not
// typed freely, because there's more than one city with a given name (e.g. more
// than one "Boston"), and the list tells them apart by country. Typing a city
// name that isn't in the list shows a Country field to add it -- the same
// thing that already happens behind the scenes when someone posts a review in
// a city the app doesn't know yet (see addProfileCity).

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
  // Every city when the box is empty; the list is small and cached.
  const citySearch = useCitySearch(query);
  const results = citySearch.data ?? [];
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
      showDone={false}
      headerContent={
        <View>
          <TextInput
            style={styles.search}
            accessibilityLabel="Search destinations"
            placeholder="Search for a city"
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              setIsAdding(false);
              addCity.reset();
            }}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            submitBehavior="blurAndSubmit"
            onSubmitEditing={Keyboard.dismiss}
          />
          {isAdding && (
            <Pressable
              accessibilityRole="button"
              style={styles.addAction}
              onPress={() => {
                setIsAdding(false);
                setQuery('');
                addCity.reset();
                Keyboard.dismiss();
              }}
            >
              <Text style={styles.addActionText}>← Back to destinations</Text>
            </Pressable>
          )}
          {!isAdding && (
            <Pressable
              accessibilityRole="button"
              style={styles.addAction}
              onPress={() => {
                setCityName(query.trim());
                setIsAdding(true);
                addCity.reset();
                Keyboard.dismiss();
              }}
            >
              <Text style={styles.addActionText}>+ {addLabel}</Text>
            </Pressable>
          )}
        </View>
      }
    >
      {!isAdding && (
        <FlatList
          data={results}
          keyExtractor={(city) => city.id}
          scrollEnabled={false}
          ListEmptyComponent={
            citySearch.isPending ? (
              <Text style={styles.empty}>Loading destinations…</Text>
            ) : citySearch.isError ? (
              <Pressable accessibilityRole="button" onPress={() => void citySearch.refetch()}>
                <Text style={styles.error}>Could not load destinations. Tap to retry.</Text>
              </Pressable>
            ) : (
              <Text style={styles.empty}>No matching destinations. Choose {addLabel.toLowerCase()} to enter one.</Text>
            )
          }
          renderItem={({ item }) => (
            <Pressable style={styles.row} onPress={() => selectCity(item)}>
              <Text style={styles.cityName}>{item.name}</Text>
              <Text style={styles.cityCountry}>{item.country}</Text>
              {item.id === selectedCityId && <Text style={styles.selectedMark}>✓</Text>}
            </Pressable>
          )}
        />

      )}

      {isAdding && (
        <View style={styles.addSection}>
          <Text style={styles.addLabel}>Enter the full city name and choose its country.</Text>
          <TextInput
            style={styles.countryInput}
            accessibilityLabel="City name"
            placeholder="City name"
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
          <Pressable
            style={[styles.addButton, !canAdd && styles.addButtonDisabled]}
            onPress={handleAdd}
            disabled={!canAdd || addCity.isPending}
          >
            <Text style={[styles.addButtonText, !canAdd && styles.addButtonTextDisabled]}>
              {addCity.isPending ? 'Adding…' : addLabel}
            </Text>
          </Pressable>
          {addCity.isError && <Text style={styles.error}>Choose a destination from the list. New cities must be verified before they can be added.</Text>}
        </View>
      )}
    </EditPanelSheet>
  );
}

const styles = StyleSheet.create({
  addAction: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.fill,
    borderRadius: radius.round,
  },
  addActionText: {
    color: colors.link,
    fontSize: type.body,
    fontWeight: '600',
  },
  search: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    gap: 8,
  },
  cityName: {
    fontSize: 15,
    fontWeight: '600',
  },
  cityCountry: {
    flex: 1,
    fontSize: 13,
    color: '#888',
  },
  selectedMark: {
    color: '#2A9D8F',
    fontWeight: '700',
  },
  empty: {
    color: 'gray',
    textAlign: 'center',
    paddingVertical: 24,
  },
  addSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    gap: 8,
  },
  addLabel: {
    fontSize: 13,
    color: '#888',
  },
  countryInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  addButton: {
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2A9D8F',
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  addButtonDisabled: {
    borderColor: '#ccc',
  },
  addButtonText: {
    color: '#2A9D8F',
    fontWeight: '600',
  },
  addButtonTextDisabled: {
    color: '#ccc',
  },
  error: {
    color: '#e53e3e',
    fontSize: 13,
    textAlign: 'center',
  },
});
