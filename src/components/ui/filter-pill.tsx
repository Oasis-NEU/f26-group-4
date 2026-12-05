import { Pressable, StyleSheet, Text } from 'react-native';

import { borderWidth, colors, radius, spacing, type } from '@/theme';
import { capitalize } from '@/utils/capitalize';
import { getTagEmoji } from '@/utils/tag-emoji';

// One pill in a filter row: "All", "Switzerland", "cafe".
// Tags are stored lower case, so the label is capitalised for showing: "cafe"
// is drawn as "Cafe". Pass the label as it's stored and let this do it.
// Grey when it's off, solid black when it's on.
//
// Why black and not a brand colour: in this design system colour means
// IDENTITY -- which collection or category something belongs to. If a selected
// filter went pink, it would look like it belonged to something. Black has no
// meaning of its own, so it reads as plain "switched on".
//
//   <FilterPill label="All" selected={filter === 'All'} onPress={...} />
//
// `surface` is the look in the design reference: when it's off the pill is
// WHITE with a hairline around it instead of grey, which is what a pill on the
// warm canvas should be (docs/design/components.md#filter-pills). It's opt-in
// because the screens still on the white page keep the grey one; the tokens
// step makes it the only look.

type FilterPillProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  surface?: boolean;
};

export function FilterPill({ label, selected, onPress, surface = false }: FilterPillProps) {
  const emoji = getTagEmoji(label);

  return (
    <Pressable
      style={[styles.pill, surface && styles.pillSurface, selected && styles.pillSelected]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      {/* The text has to change too -- black on black can't be read. */}
      <Text style={[styles.text, selected && styles.textSelected]}>
        {emoji !== '' ? emoji + ' ' : ''}
        {capitalize(label)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    backgroundColor: colors.fill,
    borderRadius: radius.round,
    paddingHorizontal: 14,
    paddingVertical: spacing.sm,
  },
  pillSurface: {
    backgroundColor: colors.card,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
    minHeight: 34,
    justifyContent: 'center',
  },
  pillSelected: {
    backgroundColor: colors.ink,
    // The hairline disappears when it's on (only matters for `surface`).
    borderColor: colors.ink,
  },
  text: {
    fontWeight: '500',
    fontSize: type.label,
    color: colors.text,
  },
  textSelected: {
    // Heavier as well as white, so it reads as "on" and not just "different".
    fontWeight: '600',
    color: colors.textOnDark,
  },
});
