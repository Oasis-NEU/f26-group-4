import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LargeTitleHeader } from '@/components/large-title-header';
import { SectionHeading } from '@/components/ui';
import { colors, spacing, type } from '@/theme';

// The pieces every Settings screen is built from, so they all share one
// layout (docs/design/screens.md, "Settings": a large title, then rows
// grouped on white surfaces on the canvas, with option pills that look like
// filter pills):
//
//   <SettingsPage title="Privacy">
//     <SettingsSection title="Finding you">
//       <SettingsGroup>...rows...</SettingsGroup>       (settings-row.tsx)
//     </SettingsSection>
//     <SettingsSection title="Your profile">
//       <SettingsPills label="Who can see your Map tab">
//         <OptionPills ... />
//       </SettingsPills>
//     </SettingsSection>
//   </SettingsPage>
//
// The two lists (Close friends, Blocked accounts) scroll as FlatLists, so they
// use LargeTitleHeader on its own instead of SettingsPage.

type SettingsPageProps = {
  title: string;
  // The first Settings screen: there's no Settings screen under it, so Back
  // goes to Profile.
  isRoot?: boolean;
  children: ReactNode;
};

export function SettingsPage({ title, isRoot = false, children }: SettingsPageProps) {
  return (
    <SafeAreaView edges={['top']} style={styles.page}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <LargeTitleHeader
          title={title}
          fallbackHref={isRoot ? '/profile' : '/settings'}
          backLabel={isRoot ? 'Back to profile' : 'Back'}
        />
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

// A heading, then what's under it 12pt below (docs/design/components.md
// #section-heading). Separate things inside a section sit 16pt apart.
export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <SectionHeading>{title}</SectionHeading>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

// A row of option pills on the canvas, with what they're for above them and
// an optional grey line under them (an example, or a note).
export function SettingsPills({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <View style={styles.pills}>
      <Text style={styles.pillsLabel}>{label}</Text>
      {children}
      {!!hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  // The warm canvas, with the white groups and pills sitting on it.
  page: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  // 18pt page margins and 24pt between sections (docs/design/README.md, rule 10).
  content: {
    paddingHorizontal: spacing.page,
    paddingBottom: spacing.section,
    gap: spacing.xl,
  },
  section: {
    gap: spacing.md,
  },
  sectionBody: {
    gap: spacing.lg,
  },
  pills: {
    gap: spacing.sm,
  },
  pillsLabel: {
    fontSize: type.body,
    fontWeight: '600',
    color: colors.text,
  },
  hint: {
    fontSize: type.label,
    color: colors.textMuted,
  },
});
