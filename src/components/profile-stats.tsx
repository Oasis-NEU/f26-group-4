import { Pressable, StyleSheet, Text, View } from 'react-native';

// THEME CODE -- design system. See profile-header.tsx for the convention.
import { colors, spacing, type } from '@/theme';

// The "Places · Followers · Following" row under the profile header.
// On someone else's profile, an optional strip underneath shows overlap
// with the viewer, e.g. "You've both been to Paris, Rome, and 2 more".

type StatProps = {
  label: string;
  value: number;
  onPress?: () => void;
};

function Stat({ label, value, onPress }: StatProps) {
  return (
    <Pressable
      style={styles.stat}
      onPress={onPress}
      disabled={!onPress}
      // The number and its word are about 36pt tall; this reaches 44.
      hitSlop={spacing.xs}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${value} ${label.toLowerCase()}`}
    >
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Pressable>
  );
}

type ProfileStatsProps = {
  placesCount: number;
  followersCount: number;
  followingCount: number;
  onPressPlaces?: () => void;
  onPressFollowers?: () => void;
  onPressFollowing?: () => void;
  overlapText?: string; // e.g. "You've both been to Paris, Rome, and 2 more"; other profiles only
};

export function ProfileStats({
  placesCount,
  followersCount,
  followingCount,
  onPressPlaces,
  onPressFollowers,
  onPressFollowing,
  overlapText,
}: ProfileStatsProps) {
  return (
    <View>
      <View style={styles.row}>
        <Stat label="Places" value={placesCount} onPress={onPressPlaces} />
        <Stat label="Followers" value={followersCount} onPress={onPressFollowers} />
        <Stat label="Following" value={followingCount} onPress={onPressFollowing} />
      </View>

      {!!overlapText && <Text style={styles.overlap}>{overlapText}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xl,
  },
  stat: {
    alignItems: 'center',
    minWidth: 56,
  },
  // Heavy numbers, calm labels -- the same contrast as the design's headlines
  // and body text (docs/design/README.md, rule 8).
  statValue: {
    fontSize: type.heading,
    fontWeight: '800',
    color: colors.text,
  },
  statLabel: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  overlap: {
    marginTop: spacing.sm,
    textAlign: 'center',
    fontSize: type.label,
    color: colors.textMuted,
  },
});
