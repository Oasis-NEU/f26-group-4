import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/ui';
// THEME CODE -- design system. See profile-header.tsx for the convention.
import { borderWidth, colors, radius, spacing, type } from '@/theme';

// The "Complete your profile" card on your own profile. Four steps, calculated
// from the profile + counts each time (nothing about "completeness" is stored).
// Hides itself once all four are done.
//
// A white card on the canvas (docs/design/README.md, rule 1), with a bar for
// how far along you are and a black tick for each step that's done -- black
// is this design's "done/on" colour.

export type ChecklistStep = {
  id: 'photo' | 'bio' | 'firstPost' | 'follow3';
  label: string;
  done: boolean;
};

export type ChecklistInput = {
  hasProfilePhoto: boolean;
  hasBio: boolean;
  postsCount: number;
  followingCount: number;
};

export function getChecklistSteps(input: ChecklistInput): ChecklistStep[] {
  return [
    { id: 'photo', label: 'Add a profile photo', done: input.hasProfilePhoto },
    { id: 'bio', label: 'Add a bio', done: input.hasBio },
    { id: 'firstPost', label: 'Make your first post', done: input.postsCount > 0 },
    { id: 'follow3', label: 'Follow 3 people', done: input.followingCount >= 3 },
  ];
}

type ProfileChecklistProps = {
  input: ChecklistInput;
};

export function ProfileChecklist({ input }: ProfileChecklistProps) {
  const steps = getChecklistSteps(input);
  const doneCount = steps.filter((step) => step.done).length;

  if (doneCount === steps.length) {
    return null; // fully done -- nothing to show
  }

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={styles.title}>
          Complete your profile
        </Text>
        <Text style={styles.count}>
          {doneCount} of {steps.length}
        </Text>
      </View>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${(doneCount / steps.length) * 100}%` }]} />
      </View>

      {steps.map((step) => (
        <View
          key={step.id}
          style={styles.row}
          accessible
          accessibilityLabel={`${step.label}, ${step.done ? 'done' : 'not done yet'}`}
        >
          <View style={[styles.check, step.done && styles.checkDone]}>
            {step.done && <Icon name="check" size={12} color={colors.textOnDark} />}
          </View>
          <Text style={[styles.label, step.done && styles.labelDone]}>{step.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.lg,
    borderRadius: radius.photoCard,
    backgroundColor: colors.card,
    gap: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    flexShrink: 1,
    fontSize: type.heading,
    fontWeight: '700',
    color: colors.text,
  },
  count: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  track: {
    height: 6,
    borderRadius: radius.round,
    backgroundColor: colors.fill,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.ink,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: radius.round,
    borderWidth: borderWidth.hairline,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  label: {
    fontSize: type.body,
    color: colors.text,
  },
  labelDone: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
});
