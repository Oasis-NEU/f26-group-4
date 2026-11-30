import { useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, radius, spacing, type } from '@/theme';

// One choice in the dropdown.
type DropdownOption = {
  label: string; // What the person sees, like "United States".
  value: string; // What the app saves, like "US".
};

type OnboardingDropdownProps = {
  label: string; // Tells the person what to choose.
  options: DropdownOption[]; // The choices in the list.
  value?: string; // The saved choice, if there is one.
  searchable?: boolean;
  onChange: (value: string) => void; // Gives the choice back to the screen.
};

export function OnboardingDropdown({
  label,
  options,
  value,
  onChange,
  searchable = false,
}: OnboardingDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const visibleOptions = options.filter((option) =>
    option.label.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const selectedOption = options.find((option) => option.value === value);

  function chooseOption(option: DropdownOption) {
    onChange(option.value);
    setIsOpen(false);
    setQuery('');
    if (searchable) Keyboard.dismiss();
  }

  return (
    <View>
      <Text style={styles.label}>{label}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selectedOption?.label ?? 'No selection'}`}
        accessibilityState={{ expanded: isOpen }}
        onPress={() => {
          setQuery('');
          setIsOpen(!isOpen);
        }}
        style={styles.trigger}
      >
        <Text>{selectedOption?.label ?? 'Choose an option'}</Text>
        <Text>{isOpen ? '▲' : '▼'}</Text>
      </Pressable>

      {isOpen && (
        <View>
          {searchable && (
            <TextInput
              accessibilityLabel="Search countries"
              placeholder="Search countries"
              placeholderTextColor={colors.textMuted}
              style={styles.search}
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              returnKeyType="done"
              submitBehavior="blurAndSubmit"
              onSubmitEditing={Keyboard.dismiss}
            />
          )}
          <ScrollView
          style={styles.options}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
        >
          {visibleOptions.map((option) => (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected: option.value === value }}
              onPress={() => chooseOption(option)}
              style={styles.option}
            >
              <Text>{option.label}</Text>
            </Pressable>
          ))}
          {visibleOptions.length === 0 && <Text style={styles.empty}>No countries found.</Text>}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  search: {
    backgroundColor: colors.fill,
    color: colors.text,
    borderRadius: radius.round,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
    fontSize: type.body,
  },
  empty: {
    color: colors.textMuted,
    padding: spacing.md,
  },
  label: {
    marginBottom: 8,
    fontSize: type.body,
    color: colors.text,
    fontWeight: '600',
  },
  trigger: {
    minHeight: 48,
    backgroundColor: colors.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.round,
    padding: spacing.lg,
  },
  options: {
    maxHeight: 220,
    marginTop: 6,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
  },
  option: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
});