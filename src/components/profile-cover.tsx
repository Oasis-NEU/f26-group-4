import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/ui';
import { useCityIdByName, useDestinationPhotos } from '@/hooks/use-cities';
import { colors, spacing, type } from '@/theme';

// The banner at the top of a profile. Three states, from `coverMode`:
// - 'custom': the photo the user picked (coverImage).
// - 'auto': which city to feature (traveling/planning city, or -- if home, or
//   the viewer can't see their city -- their dream trip), shown as a real
//   Pixabay photo when one can be found for it, a colored placeholder
//   otherwise. Unlike a 'custom' dream trip pick, this never becomes a
//   stored photo -- it re-resolves every time the featured city changes, so
//   it keeps tracking wherever the person actually is (docs/data-layer.md,
//   "Dream trip cover").
// - 'none', or 'auto' with no city to show either way: no band at all. The
//   avatar sits at the top of the plain page instead of overlapping anything.
//
// `visibleStatus` must already be trimmed for the viewer (see getVisibleStatus
// in src/services/users.ts) -- this component never decides privacy, it only
// decides city vs. dream trip vs. nothing.
//
// `avatar` (the profile picture / initials circle) is passed in rather than
// built here, so this component doesn't need to know about Profile or Avatar
// directly -- it just positions whatever's handed to it.
//
// Settings + inbox are own-profile only. Back + ••• menu are for everyone
// else's. All four are the `overlay` IconButton (docs/design/components.md
// #icon-buttons): translucent white circles with an ink icon, meant to sit
// on a photo.

// How far the avatar hangs below the cover into the content area when there
// IS a cover. Half of the 96px avatar used on the profile screen -- keep
// ProfileHeader's top spacing in sync with this if the avatar size ever changes.
export const AVATAR_OVERLAP = 48;

type VisibleStatusForCover = {
  kind: 'home' | 'traveling' | 'planning';
  city?: string; // missing when the viewer's privacy level doesn't include it
  country?: string; // missing when the viewer's privacy level doesn't include it either
};

type ProfileCoverProps = {
  coverMode: 'auto' | 'custom' | 'none';
  coverImage?: string; // only used when coverMode is 'custom'
  visibleStatus: VisibleStatusForCover | null; // null when status is hidden from this viewer entirely
  dreamTrip?: string; // fallback city when home, or when the city isn't visible
  dreamTripCityId?: string; // for the 'auto' photo -- the status city has no id of its own, so it's looked up instead
  avatar?: ReactNode; // rendered overlapping the cover's bottom edge, centered (or inline, when there's no cover)
  isOwnProfile: boolean;
  pendingRequestCount?: number; // own profile only; the inbox icon's red badge
  // Omit this to hide the Settings button entirely, rather than show one
  // that does nothing -- Edit profile already has its own pencil button
  // here for the cover, and a dead Settings button would just sit behind it.
  onSettingsPress?: () => void;
  onInboxPress?: () => void;
  onBackPress?: () => void;
  onMenuPress?: () => void;
};

// Picks one photo for a city, the same one every time (not Math.random() --
// an impure call isn't allowed during render) so it doesn't change on every
// re-render, or look different to two people viewing the same profile.
function pickPhoto(photos: string[], seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) % 1_000_003;
  return photos[hash % photos.length];
}

// The city to show on an 'auto' cover, or null if there's nothing to show.
function coverCity(visibleStatus: VisibleStatusForCover | null, dreamTrip?: string): string | null {
  if (visibleStatus && visibleStatus.kind !== 'home' && visibleStatus.city) {
    return visibleStatus.city;
  }
  return dreamTrip ?? null;
}

// Whether this profile actually shows a cover band at all. 'auto' can still
// end up with nothing to show (home, with no dream trip, or a hidden status),
// in which case it falls back to the same no-cover layout as 'none'.
export function hasVisibleCover(
  coverMode: 'auto' | 'custom' | 'none',
  coverImage: string | undefined,
  visibleStatus: VisibleStatusForCover | null,
  dreamTrip: string | undefined,
): boolean {
  if (coverMode === 'none') return false;
  if (coverMode === 'custom') return !!coverImage;
  return coverCity(visibleStatus, dreamTrip) !== null;
}

export function ProfileCover({
  coverMode,
  coverImage,
  visibleStatus,
  dreamTrip,
  dreamTripCityId,
  avatar,
  isOwnProfile,
  pendingRequestCount = 0,
  onSettingsPress,
  onInboxPress,
  onBackPress,
  onMenuPress,
}: ProfileCoverProps) {
  const city = coverCity(visibleStatus, dreamTrip);
  const showsCover = hasVisibleCover(coverMode, coverImage, visibleStatus, dreamTrip);

  // The status city never carries its own id (TravelStatus only ever has a
  // name), so it's looked up here; the dream trip city's id is just passed
  // straight through. Either way, this re-resolves whenever the featured
  // city changes -- it's never saved, so Auto mode keeps tracking it.
  const isShowingStatusCity = !!(visibleStatus && visibleStatus.kind !== 'home' && visibleStatus.city);
  const statusCityId = useCityIdByName(
    isShowingStatusCity ? visibleStatus?.city : undefined,
    isShowingStatusCity ? visibleStatus?.country : undefined,
  ).data;
  const autoPhotoCityId =
    coverMode === 'auto' ? (isShowingStatusCity ? (statusCityId ?? undefined) : dreamTripCityId) : undefined;
  const autoPhotos = useDestinationPhotos(autoPhotoCityId, true);
  const autoPhoto = useMemo(() => {
    const list = autoPhotos.data;
    return list && list.length > 0 ? pickPhoto(list, autoPhotoCityId ?? '') : undefined;
  }, [autoPhotos.data, autoPhotoCityId]);

  const topBar = (
    <View style={[styles.topBar, !showsCover && styles.topBarNoCover]}>
      {isOwnProfile ? (
        <>
          <View style={styles.spacer} />
          {pendingRequestCount > 0 && (
            <View style={styles.iconButtonWrap}>
              <IconButton name="inbox" variant="overlay" accessibilityLabel="Follow requests" onPress={onInboxPress} />
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{pendingRequestCount}</Text>
              </View>
            </View>
          )}
          {!!onSettingsPress && (
            <View style={styles.iconButtonWrap}>
              <IconButton name="settings" variant="overlay" accessibilityLabel="Settings" onPress={onSettingsPress} />
            </View>
          )}
        </>
      ) : (
        <>
          <View style={styles.iconButtonWrap}>
            <IconButton name="back" variant="overlay" accessibilityLabel="Back" onPress={onBackPress} />
          </View>
          <View style={styles.iconButtonWrap}>
            <IconButton name="more" variant="overlay" accessibilityLabel="More options" onPress={onMenuPress} />
          </View>
        </>
      )}
    </View>
  );

  if (!showsCover) {
    // No band at all: the top bar sits on the plain page background, and the
    // avatar is laid out inline underneath it instead of overlapping anything.
    return (
      <View>
        {topBar}
        {avatar && <View style={styles.avatarInline}>{avatar}</View>}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {coverMode === 'custom' && coverImage ? (
        <Image source={{ uri: coverImage }} style={styles.image} />
      ) : coverMode === 'auto' && autoPhoto ? (
        <Image source={{ uri: autoPhoto }} style={styles.image} />
      ) : (
        <View style={styles.placeholder}>{city && <Text style={styles.placeholderText}>{city}</Text>}</View>
      )}

      {topBar}

      {avatar && <View style={styles.avatarOverlap}>{avatar}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 160,
    backgroundColor: colors.fill,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: type.title, // "a place name" -- that's exactly what this is
    fontWeight: '600',
    color: colors.textMuted,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  topBarNoCover: {
    position: 'relative',
  },
  spacer: {
    flex: 1,
  },
  iconButtonWrap: {
    position: 'relative',
    marginLeft: spacing.sm,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: 8,
    backgroundColor: '#e53e3e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  avatarOverlap: {
    position: 'absolute',
    bottom: -AVATAR_OVERLAP,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  avatarInline: {
    alignItems: 'center',
    paddingTop: 8,
  },
});
