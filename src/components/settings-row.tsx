import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/ui';
import { colors, radius, spacing, type } from '@/theme';

// One row in a Settings list: a title, an optional subtitle, and either a
// chevron (tappable, navigates somewhere) or custom content on the right
// (a Switch, for instance). Used across every Settings screen so they share
// one look instead of each screen rolling its own row styling.
//
// Rows go inside a SettingsGroup: a white card on the canvas with 22pt
// corners. There are no lines between the rows -- each row's own padding
// keeps them apart (docs/design/screens.md, "Settings", and
// docs/design/components.md#toggle-row).
//
//   <SettingsGroup>
//     <SettingsRow title="Privacy" subtitle="Status, map" onPress={...} />
//     <SettingsRow title="Pause all" right={<Switch value={...} />} />
//   </SettingsGroup>

type SettingsRowProps = {
  title: string;
  subtitle?: string;
  onPress?: () => void; // omit for a non-navigating row (e.g. one with just a Switch)
  right?: ReactNode; // replaces the default chevron, e.g. a Switch
  destructive?: boolean; // pink-red title, for things like "Delete account"
};

export function SettingsGroup({ children }: { children: ReactNode }) {
  return <View style={styles.group}>{children}</View>;
}

export function SettingsRow({ title, subtitle, onPress, right, destructive = false }: SettingsRowProps) {
  const content = (
    <View style={styles.row}>
      <View style={styles.textColumn}>
        <Text style={[styles.title, destructive && styles.destructiveTitle]}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {right ?? (onPress && <Icon name="forward" size={18} color={colors.textMuted} />)}
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable style={({ pressed }) => pressed && styles.pressed} onPress={onPress} accessibilityRole="button">
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // overflow: hidden keeps a pressed row's grey inside the rounded corners.
  group: {
    backgroundColor: colors.card,
    borderRadius: radius.photoCard,
    overflow: 'hidden',
  },
  // 12pt top and bottom makes a one-line row 44pt, the height a finger needs.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    minHeight: 44,
  },
  pressed: {
    backgroundColor: colors.fill,
  },
  textColumn: {
    flex: 1,
  },
  // The reference's toggle row title is 16/600; theme.ts has no 16 yet.
  title: {
    fontSize: type.body,
    fontWeight: '600',
    color: colors.text,
  },
  // There's no red in the design system. This is the darkened pink that
  // AuthInput already uses for errors, so warnings look the same everywhere.
  destructiveTitle: {
    color: colors.roseText,
  },
  subtitle: {
    fontSize: type.label,
    color: colors.textMuted,
    marginTop: 2,
  },
});
