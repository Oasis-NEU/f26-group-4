import { StyleSheet, View } from 'react-native';

import { FilterPill } from '@/components/ui';
import { spacing } from '@/theme';

// A row of selectable pills for a small, fixed set of choices -- used for
// every "pick one of a few options" control in Settings (Map visibility,
// "Lives in" visibility, the travel goal, etc), so they all look and behave
// the same.
//
// They're the filter pills (docs/design/screens.md, "Settings": "Option pills
// look like filter pills"): white with a hairline when off, black when on.
// Exactly one is on at a time.

type OptionPillsProps<T extends string> = {
  options: { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
};

export function OptionPills<T extends string>({ options, selected, onSelect }: OptionPillsProps<T>) {
  return (
    <View style={styles.row}>
      {options.map((option) => (
        <FilterPill
          key={option.value}
          label={option.label}
          surface
          selected={selected === option.value}
          onPress={() => onSelect(option.value)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Pills sit 8pt apart and wrap onto a new line if they run out of room.
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
