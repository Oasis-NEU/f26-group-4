import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { useShareProfile } from '@/components/use-share-profile';
// THEME CODE -- design system. See the note above the styles at the bottom.
import { colors, letterSpacing, spacing, type } from '@/theme';

import { formatStatusText } from '@/utils/status-text';
import type { Profile, VisibleTravelStatus } from '@/types/profile';

// Shows who this profile belongs to: name, username, where they live, their
// dream trip, and their travel status (already privacy-trimmed by the caller --
// see getVisibleStatus in services/users.ts). Under that, two half-width
// buttons: "Edit profile" + "Share profile" on your own profile, or
// "Follow"/"Following" + "Share profile" on someone else's (with the bell
// after them once you follow). Sharing is handled here, by useShareProfile.
// The avatar itself is rendered by the caller, overlapping ProfileCover --
// see ProfileCover's `avatar` prop.

type ProfileHeaderProps = {
  profile: Profile; // the profile data to display
  homeCity: { name: string; flag: string } | null; // resolved from profile.homeCityId by the caller (see cities.ts)
  visibleStatus: VisibleTravelStatus | null; // already trimmed for the current viewer
  dreamTrip?: string;
  isOwnProfile?: boolean; // true if the logged-in user is viewing their own profile
  // The signed-in user's relationship to this profile, only used when !isOwnProfile.
  // 'requested' is a friends-only account: the Follow tap sent a request, not a
  // follow, so the button shows that instead of silently acting like "Following".
  followState?: 'none' | 'following' | 'requested';
  onEditPress?: () => void; // called when "Edit profile" is tapped
  onFollowPress?: () => void; // called when "Follow"/"Following" is tapped
  notifyBell?: ReactNode; // the NotifyBell, rendered next to Following when the caller has it ready
};

// The same emoji Edit profile's status panel uses for each kind.
const STATUS_EMOJI: Record<VisibleTravelStatus['kind'], string> = {
  home: '🏠',
  traveling: '✈️',
  planning: '🗓️',
};

export function ProfileHeader({
  profile,
  homeCity,
  dreamTrip,
  visibleStatus,
  isOwnProfile,
  followState = 'none',
  onEditPress,
  onFollowPress,
  notifyBell,
}: ProfileHeaderProps) {
  const isFollowing = followState === 'following';
  const followLabel = followState === 'following' ? 'Following' : followState === 'requested' ? 'Requested' : 'Follow';
  const statusText = formatStatusText(visibleStatus);
  const shareProfile = useShareProfile();

  // "🇺🇸 Lives in Boston · 💭 Dream trip: Kyoto, Japan" -- one grey line, flag
  // first, the way a place's location line reads (docs/design/screens.md).
  const meta = [
    homeCity ? `${homeCity.flag ? `${homeCity.flag} ` : ''}Lives in ${homeCity.name}` : null,
    dreamTrip ? `💭 Dream trip: ${dreamTrip}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.container}>
      <Text style={styles.name}>{profile.name}</Text>
      <Text style={styles.username}>@{profile.username}</Text>

      {!!meta && <Text style={styles.meta}>{meta}</Text>}
      {!!statusText && !!visibleStatus && (
        <Text style={styles.status}>
          {STATUS_EMOJI[visibleStatus.kind]} {statusText}
        </Text>
      )}

      {/* Two half-width buttons in the smaller size, so they sit under the
          name instead of taking over the page. Follow is the one black button
          on someone else's profile; once you follow them it turns pale, like
          every other secondary button (docs/design/components.md#buttons). */}
      <View style={styles.buttonRow}>
        <View style={styles.button}>
          {isOwnProfile ? (
            <Button label="Edit profile" variant="secondary" align="stretch" onPress={onEditPress} />
          ) : (
            <Button
              label={followLabel}
              variant={followState === 'none' ? 'primary' : 'secondary'}
              align="stretch"
              onPress={onFollowPress}
            />
          )}
        </View>
        <View style={styles.button}>
          <Button
            label={shareProfile.copied ? 'Link copied' : 'Share profile'}
            variant="secondary"
            align="stretch"
            onPress={() => shareProfile.share(profile, !!isOwnProfile)}
          />
        </View>
        {!isOwnProfile && isFollowing && notifyBell}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// THEME CODE (design system) -- Ruby
//
// Colours, corner radius and spacing now come from src/theme.ts instead of
// being typed in here. These are LOOKS ONLY -- no logic changed, nothing moved,
// no props changed. Anything marked THEME CODE is safe to ignore while you work.
//
// To change a colour, change it in src/theme.ts so every screen updates, rather
// than putting a hex code back in here.
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  // A person's name is set like a place's name: 22pt, extra-bold and tight.
  name: {
    fontSize: type.title,
    fontWeight: '800',
    letterSpacing: letterSpacing.title,
    color: colors.text,
    textAlign: 'center',
  },
  username: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  meta: {
    marginTop: spacing.xs,
    fontSize: type.label,
    color: colors.textMuted,
    textAlign: 'center',
  },
  // In ink rather than grey: where someone is right now is the news here.
  status: {
    fontSize: type.label,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
  },
  buttonRow: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  // Each button takes an equal share of the row.
  button: {
    flex: 1,
  },
});
