import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AVATAR_OVERLAP, AVATAR_RING, COVER_HEIGHT } from '@/components/profile-cover';
// THEME CODE -- design system. See profile-header.tsx for the convention.
import { colors, radius, spacing } from '@/theme';

// Shown while loadProfileData is in flight. Mirrors the real page's shape
// (cover band, avatar overlapping its bottom edge, name/username, a stats
// row) instead of a couple of lines floating in blank space, so loading
// reads as "this page is loading" rather than "this looks different".
//
// The band runs up under the status bar, the same as ProfileCover with
// `underStatusBar`, so nothing jumps when the real page replaces this.

// The avatar on the profile page is 96, inside its page-coloured ring.
const AVATAR_SIZE = 96 + AVATAR_RING * 2;

export function ProfileSkeleton() {
  const insets = useSafeAreaInsets();
  const coverHeight = COVER_HEIGHT + insets.top;

  return (
    <View style={styles.screen}>
      <View style={[styles.cover, { height: coverHeight }]} />
      <View style={[styles.avatarWrapper, { top: coverHeight - AVATAR_OVERLAP }]}>
        <View style={styles.avatar} />
      </View>

      <View style={styles.content}>
        <View style={styles.nameLine} />
        <View style={styles.usernameLine} />

        <View style={styles.statsRow}>
          <View style={styles.statBlock} />
          <View style={styles.statBlock} />
          <View style={styles.statBlock} />
        </View>

        <View style={styles.bioLine} />
        <View style={[styles.bioLine, styles.bioLineShort]} />

        <View style={styles.postsRow}>
          <View style={styles.postTile} />
          <View style={styles.postTile} />
          <View style={styles.postTile} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  cover: {
    backgroundColor: colors.fill,
  },
  avatarWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: radius.round,
    backgroundColor: colors.fill,
    borderWidth: AVATAR_RING,
    borderColor: colors.canvas,
  },
  content: {
    paddingHorizontal: spacing.page,
    paddingTop: spacing.md + AVATAR_OVERLAP,
    gap: spacing.sm,
    alignItems: 'center',
  },
  nameLine: {
    width: 140,
    height: 18,
    borderRadius: radius.image,
    backgroundColor: colors.fill,
  },
  usernameLine: {
    width: 90,
    height: 13,
    borderRadius: radius.image,
    backgroundColor: colors.fill,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.xl,
    marginTop: spacing.md,
  },
  statBlock: {
    width: 48,
    height: 32,
    borderRadius: radius.image,
    backgroundColor: colors.fill,
  },
  bioLine: {
    width: '80%',
    height: 13,
    borderRadius: radius.image,
    backgroundColor: colors.fill,
    marginTop: spacing.md,
  },
  bioLineShort: {
    width: '55%',
  },
  postsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
    marginTop: spacing.lg,
  },
  postTile: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: radius.card,
    backgroundColor: colors.fill,
  },
});
