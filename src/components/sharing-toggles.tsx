import { StyleSheet, View } from 'react-native';

import { FilterPill } from '@/components/ui';
import { spacing } from '@/theme';
import type { StatusSharing } from '@/types/profile';

// Three independent toggles for how much of a status to share -- country,
// city and dates -- replacing the old single "how much" ladder (hidden ->
// country -> city -> full). Dates only has an effect when country is also on
// (see trimStatus in status-text.ts), but this doesn't block picking it on
// its own; the live "they'd see: ..." preview next to this already makes
// that obvious.
//
// Each one is a filter pill (docs/design/components.md#filter-pills): white
// with a hairline when it's off, black when it's on. Unlike OptionPills, any
// number of them can be on at once.

type SharingTogglesProps = {
  value: StatusSharing;
  onChange: (value: StatusSharing) => void;
};

const FIELDS: { key: keyof StatusSharing; label: string }[] = [
  { key: 'country', label: 'Country' },
  { key: 'city', label: 'City' },
  { key: 'dates', label: 'Dates' },
];

export function SharingToggles({ value, onChange }: SharingTogglesProps) {
  return (
    <View style={styles.row}>
      {FIELDS.map(({ key, label }) => (
        <FilterPill
          key={key}
          label={label}
          surface
          selected={value[key]}
          onPress={() => onChange({ ...value, [key]: !value[key] })}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Pills sit 8pt apart (docs/design/README.md, rule 10).
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
