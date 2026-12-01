import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui';
import { useCityIdByName, useDestinationPhotos } from '@/hooks/use-cities';
import { colors, radius, spacing, TOP_BUFFER, type } from '@/theme';

// The banner at the top of a profile. Three states, from `coverMode`:
// - 'custom': the photo the user picked (coverImage) -- either their own
//   upload, or one of their dream trip city's photos (`coverIsDreamTrip`).
//   A dream trip banner with no photo of ours to show (none picked since the
//   dream trip last changed, or an old Pixabay link from before the city
//   photos were saved, which stopped working after a day) shows the dream
//   trip city's main photo instead.
// - 'auto': which city to feature (traveling/planning city, or -- if home, or
//   the viewer can't see their city -- their dream trip), shown as one of that
//   city's photos when it has some, a coloured placeholder otherwise. This
//   never becomes a stored photo -- it re-resolves every time the featured
//   city changes, so it keeps tracking wherever the person actually is.
// - 'none', or 'auto' with no city to show either way: no band at all. The
//   avatar sits at the top of the plain page instead of overlapping anything.
//
// A city's photos are our own copies of three Pixabay photos, saved the
// first time anyone needed that city, so they never change or expire (the
// destination-photo Edge Function; docs/data-layer.md, "Dream trip cover").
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
// else's. On a photo they're the `overlay` IconButton (translucent white
// circles); with no cover they sit on the page, so they're the white
// `surface` ones instead (docs/design/components.md#icon-buttons).
//
// `underStatusBar` is the photo header from Place details
// (docs/design/components.md#headers): the photo runs up under the status bar
// instead of starting below a strip of blank page, and the buttons sit 8pt
// below the status bar, 18pt in from the sides. Profile and someone else's
// profile turn it on, because the cover is the top of their screen. Edit
// profile leaves it off, because its own header sits above the cover.

// The band's height, not counting the status bar it runs up under.
export const COVER_HEIGHT = 160;

// A ring of page colour around the avatar, so it looks cut out of the cover
// rather than pasted on top (the avatar stack does the same,
// docs/design/components.md#avatar-stack).
export const AVATAR_RING = 4;

// How far the avatar hangs below the cover into the content area when there
// IS a cover: half of the 96px avatar used on the profile screen, plus its
// ring, so its centre sits on the cover's bottom edge. The pages add this to
// their top padding -- keep it in sync if the avatar size ever changes.
export const AVATAR_OVERLAP = 48 + AVATAR_RING;

type VisibleStatusForCover = {
  kind: 'home' | 'traveling' | 'planning';
  city?: string; // missing when the viewer's privacy level doesn't include it
  country?: string; // missing when the viewer's privacy level doesn't include it either
};

type ProfileCoverProps = {
  coverMode: 'auto' | 'custom' | 'none';
  coverImage?: string; // only used when coverMode is 'custom'
  coverIsDreamTrip?: boolean; // a 'custom' cover that's one of the dream trip city's photos
  visibleStatus: VisibleStatusForCover | null; // null when status is hidden from this viewer entirely
  dreamTrip?: string; // fallback city when home, or when the city isn't visible
  dreamTripCityId?: string; // for the city's photos -- the status city has no id of its own, so it's looked up instead
  avatar?: ReactNode; // rendered overlapping the cover's bottom edge, centered (or inline, when there's no cover)
  isOwnProfile: boolean;
  underStatusBar?: boolean; // the cover is the top of the screen -- see the note at the top
  pendingRequestCount?: number; // own profile only; the count on the inbox button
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

// Pixabay's own photo links, which only work for 24 hours. Dream trip banners
// were saved as these before the city photos were copied into our storage.
function isPixabayLink(url: string): boolean {
  return /^https?:\/\/([a-z0-9-]+\.)*pixabay\.com\//i.test(url);
}

// Whether this profile actually shows a cover band at all. 'auto' can still
// end up with nothing to show (home, with no dream trip, or a hidden status),
// in which case it falls back to the same no-cover layout as 'none'. A dream
// trip banner always has something while there's a dream trip: the photo
// picked, or the city's main photo.
export function hasVisibleCover(
  coverMode: 'auto' | 'custom' | 'none',
  coverImage: string | undefined,
  visibleStatus: VisibleStatusForCover | null,
  dreamTrip: string | undefined,
  coverIsDreamTrip = false,
): boolean {
  if (coverMode === 'none') return false;
  if (coverMode === 'custom') return !!coverImage || (coverIsDreamTrip && !!dreamTrip);
  return coverCity(visibleStatus, dreamTrip) !== null;
}

export function ProfileCover({
  coverMode,
  coverImage,
  coverIsDreamTrip = false,
  visibleStatus,
  dreamTrip,
  dreamTripCityId,
  avatar,
  isOwnProfile,
  underStatusBar = false,
  pendingRequestCount = 0,
  onSettingsPress,
  onInboxPress,
  onBackPress,
  onMenuPress,
}: ProfileCoverProps) {
  const city = coverCity(visibleStatus, dreamTrip);
  const showsCover = hasVisibleCover(coverMode, coverImage, visibleStatus, dreamTrip, coverIsDreamTrip);
  const insets = useSafeAreaInsets();
  const topInset = underStatusBar ? insets.top : 0;
  const buttonVariant = showsCover ? 'overlay' : 'surface';

  // A dream trip banner with no photo of ours to show -- see the note at the
  // top -- shows the dream trip city's main photo.
  const showsDreamTripMainPhoto =
    coverMode === 'custom' && coverIsDreamTrip && (!coverImage || isPixabayLink(coverImage));

  // The status city never carries its own id (TravelStatus only ever has a
  // name), so it's looked up here; the dream trip city's id is just passed
  // straight through. Either way, this re-resolves whenever the featured
  // city changes -- it's never saved, so Auto mode keeps tracking it.
  const isShowingStatusCity = !!(visibleStatus && visibleStatus.kind !== 'home' && visibleStatus.city);
  const looksUpStatusCity = coverMode === 'auto' && isShowingStatusCity;
  const statusCityId = useCityIdByName(
    looksUpStatusCity ? visibleStatus?.city : undefined,
    looksUpStatusCity ? visibleStatus?.country : undefined,
  ).data;
  const photoCityId =
    coverMode === 'auto'
      ? isShowingStatusCity
        ? (statusCityId ?? undefined)
        : dreamTripCityId
      : showsDreamTripMainPhoto
        ? dreamTripCityId
        : undefined;
  const cityPhotos = useDestinationPhotos(photoCityId, true);
  const cityPhoto = useMemo(() => {
    const list = cityPhotos.data;
    if (!list || list.length === 0) return undefined;
    // Auto spreads cities across their three photos. A dream trip banner
    // takes the main one, the one Edit profile marks as picked.
    return coverMode === 'auto' ? pickPhoto(list, photoCityId ?? '') : list[0];
  }, [cityPhotos.data, photoCityId, coverMode]);
  const placeholderCity = showsDreamTripMainPhoto ? dreamTrip : city;

  const topBar = (
    <View style={[styles.topBar, { paddingTop: topInset + TOP_BUFFER }, !showsCover && styles.topBarNoCover]}>
      {isOwnProfile ? (
        <>
          <View style={styles.spacer} />
          {pendingRequestCount > 0 && (
            <View style={styles.iconButtonWrap}>
              <IconButton name="inbox" variant={buttonVariant} accessibilityLabel="Follow requests" onPress={onInboxPress} />
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{pendingRequestCount}</Text>
              </View>
            </View>
          )}
          {!!onSettingsPress && (
            <View style={styles.iconButtonWrap}>
              <IconButton name="settings" variant={buttonVariant} accessibilityLabel="Settings" onPress={onSettingsPress} />
            </View>
          )}
        </>
      ) : (
        <>
          <View style={styles.iconButtonWrap}>
            <IconButton name="back" variant={buttonVariant} accessibilityLabel="Back" onPress={onBackPress} />
          </View>
          <View style={styles.iconButtonWrap}>
            <IconButton name="more" variant={buttonVariant} accessibilityLabel="More options" onPress={onMenuPress} />
          </View>
        </>
      )}
    </View>
  );

  // The page-coloured ring around the avatar (AVATAR_RING). Kept with no cover
  // too, where it doesn't show, so the avatar is the same size either way.
  const ringedAvatar = avatar && <View style={styles.avatarRing}>{avatar}</View>;

  if (!showsCover) {
    // No band at all: the top bar sits on the plain page background, and the
    // avatar is laid out inline underneath it instead of overlapping anything.
    return (
      <View>
        {topBar}
        {ringedAvatar && <View style={styles.avatarInline}>{ringedAvatar}</View>}
      </View>
    );
  }

  return (
    <View style={[styles.container, { height: COVER_HEIGHT + topInset }]}>
      {coverMode === 'custom' && coverImage && !showsDreamTripMainPhoto ? (
        <Image source={{ uri: coverImage }} style={styles.image} />
      ) : cityPhoto ? (
        <Image source={{ uri: cityPhoto }} style={styles.image} />
      ) : (
        // The city's name sits in the band's visible part, below the status bar.
        <View style={[styles.placeholder, { paddingTop: topInset }]}>
          {!!placeholderCity && <Text style={styles.placeholderText}>{placeholderCity}</Text>}
        </View>
      )}

      {topBar}

      {ringedAvatar && <View style={styles.avatarOverlap}>{ringedAvatar}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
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
  // paddingTop is set inline: 8pt below the status bar, or below the top of
  // the cover when there's a header above it.
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.page,
  },
  topBarNoCover: {
    position: 'relative',
  },
  spacer: {
    flex: 1,
  },
  // 8pt between the circles, the same as the ones on Place details' photo.
  iconButtonWrap: {
    position: 'relative',
    marginLeft: spacing.sm,
  },
  // How many follow requests are waiting. Ink with white, like the count on
  // Explore's filter button: black is this design's "something's on" colour.
  badge: {
    position: 'absolute',
    top: -spacing.xs,
    right: -spacing.xs,
    minWidth: 16,
    height: 16,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.round,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: colors.textOnDark,
    fontSize: type.tiny,
    fontWeight: '700',
  },
  avatarOverlap: {
    position: 'absolute',
    bottom: -AVATAR_OVERLAP,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  avatarRing: {
    padding: AVATAR_RING,
    borderRadius: radius.round,
    backgroundColor: colors.canvas,
  },
  avatarInline: {
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
});
