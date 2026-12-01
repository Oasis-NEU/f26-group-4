import { useState } from 'react';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { CollectionCard } from '@/components/collection-card';
import { FollowRequestsSheet } from '@/components/follow-requests-sheet';
import { FriendSuggestion } from '@/components/friend-suggestion';
import { PlacesMap, WORLD_CAMERA } from '@/components/places-map';
import { ProfileBadges } from '@/components/profile-badges';
import { ProfileChecklist, type ChecklistInput } from '@/components/profile-checklist';
import { AVATAR_OVERLAP, hasVisibleCover, ProfileCover } from '@/components/profile-cover';
import { ProfileHeader } from '@/components/profile-header';
import { ProfileInterests } from '@/components/profile-interests';
import { ProfilePosts, type ProfilePostSummary } from '@/components/profile-posts';
import { ProfileSkeleton } from '@/components/profile-skeleton';
import { ProfileStats } from '@/components/profile-stats';
import { FilterPill, SectionHeading } from '@/components/ui';
// THEME CODE -- design system. See profile-header.tsx for the convention.
import { colors, lineHeight, radius, spacing, type } from '@/theme';
import { useProfileCity } from '@/hooks/use-cities';
import { useCollectionsForProfile } from '@/hooks/use-collections';
import {
  useAcceptFollowRequest,
  useDeclineFollowRequest,
  useFollow,
  useFollowerIds,
  useFollowingIds,
  useFollowRequests,
  useSuggestedFriends,
} from '@/hooks/use-follows';
import { useInterestsByIds } from '@/hooks/use-interests';
import { usePlacesByIds } from '@/hooks/use-places';
import { useProfile } from '@/hooks/use-profiles';
import { useReviewsByUser } from '@/hooks/use-reviews';
import { useUserId } from '@/hooks/use-session';
import { getCountryFlag } from '@/utils/country-flags';

// Profile tab: the signed-in user's own profile.

type ProfileTab = 'collections' | 'map' | 'badges';

// The switch between the bottom three views, drawn as filter pills: white with
// a hairline when off, black when on (docs/design/components.md#filter-pills).
const PROFILE_TABS: { tab: ProfileTab; label: string }[] = [
  { tab: 'collections', label: 'Collections' },
  { tab: 'map', label: 'Map' },
  { tab: 'badges', label: 'Badges' },
];

const NO_IDS: string[] = [];

export default function ProfilePage() {
  const userId = useUserId();
  const [isInboxOpen, setIsInboxOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>('collections');

  // Each piece comes from the shared cache, so a change anywhere (editing your
  // profile, accepting a request, posting a review) refreshes it here by itself.
  // Suggestion reasons, requesters' details and the trimmed status all come
  // from the database, so there's no second round of lookups for them.
  const profileQuery = useProfile(userId);
  const followersQuery = useFollowerIds(userId);
  const followingQuery = useFollowingIds(userId);
  const reviewsQuery = useReviewsByUser(userId);
  const suggestionsQuery = useSuggestedFriends();
  const requestsQuery = useFollowRequests();
  const collectionsQuery = useCollectionsForProfile(userId);

  const profile = profileQuery.data;
  const reviews = reviewsQuery.data ?? [];
  // The places you've reviewed, for the Map tab, in one request.
  const placesQuery = usePlacesByIds(reviews.map((review) => review.placeID));
  const homeCityQuery = useProfileCity(profile?.homeCityId);
  const dreamTripQuery = useProfileCity(profile?.dreamTripCityId);
  const interestsQuery = useInterestsByIds(profile?.interestIds ?? NO_IDS);

  const follow = useFollow();
  const acceptRequest = useAcceptFollowRequest();
  const declineRequest = useDeclineFollowRequest();

  if (profileQuery.isError) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Text style={styles.message}>Couldn&apos;t load your profile.</Text>
      </SafeAreaView>
    );
  }

  if (profileQuery.isPending || !profile) {
    return <ProfileSkeleton />;
  }

  const homeCity = homeCityQuery.data
    ? { name: homeCityQuery.data.name, flag: getCountryFlag(homeCityQuery.data.country) }
    : null;
  const dreamTripName = dreamTripQuery.data?.name;
  const interestNames = (interestsQuery.data ?? []).map((interest) => interest.name);
  // Already trimmed by the database for whoever is looking; yours comes back in full.
  const visibleStatus = profile.visibleStatus ?? null;
  const followerCount = followersQuery.data?.length ?? 0;
  const followingCount = followingQuery.data?.length ?? 0;
  const suggestedFriends = suggestionsQuery.data ?? [];
  const followRequests = requestsQuery.data ?? [];
  const collections = collectionsQuery.data ?? [];
  const places = placesQuery.data ?? [];

  const showsCover = hasVisibleCover(profile.coverMode, profile.coverImage, visibleStatus, dreamTripName, profile.coverIsDreamTrip);

  const postSummaries: ProfilePostSummary[] = reviews.map((review) => ({
    id: review.id,
    placeName: review.placeName,
    rating: review.rating,
    thumbnail: review.media[0]?.url || undefined,
    caption: review.reviewText,
  }));

  const checklistInput: ChecklistInput = {
    hasProfilePhoto: !!profile.profilePicture,
    hasBio: !!profile.bio,
    postsCount: reviews.length,
    followingCount,
  };

  function openPlace(placeId: string) {
    router.push({ pathname: '/place/[id]', params: { id: placeId } });
  }

  function openPost(post: ProfilePostSummary) {
    router.push({ pathname: '/reviews/[id]', params: { id: post.id } });
  }

  return (
    // No SafeAreaView here: the cover runs up under the status bar and keeps
    // its own buttons clear of it (ProfileCover's `underStatusBar`).
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ProfileCover
          coverMode={profile.coverMode}
          coverImage={profile.coverImage}
          coverIsDreamTrip={profile.coverIsDreamTrip}
          visibleStatus={visibleStatus}
          dreamTrip={dreamTripName}
          dreamTripCityId={profile.dreamTripCityId}
          isOwnProfile
          underStatusBar
          pendingRequestCount={followRequests.length}
          avatar={
            <Avatar
              name={profile.name}
              username={profile.username}
              uri={profile.profilePicture}
              userId={profile.id}
              avatarHue={profile.avatarHue}
              size={96}
            />
          }
          onSettingsPress={() => router.push('/settings')}
          onInboxPress={() => setIsInboxOpen(true)}
        />

        <View style={[styles.content, showsCover && styles.contentWithCover]}>
          {/* Who this is: name, where they are, the main button, the numbers,
              the bio and interests. Closer together than the sections below,
              so it reads as one block. */}
          <View style={styles.intro}>
            <ProfileHeader
              profile={profile}
              homeCity={homeCity}
              dreamTrip={dreamTripQuery.data ? `${dreamTripQuery.data.name}, ${dreamTripQuery.data.country}` : undefined}
              visibleStatus={visibleStatus}
              isOwnProfile
              onEditPress={() => router.push('/edit-profile')}
            />

            <ProfileStats
              placesCount={reviews.length}
              followersCount={followerCount}
              followingCount={followingCount}
              onPressFollowers={() => router.push({ pathname: '/connections/[id]', params: { id: userId, tab: 'followers' } })}
              onPressFollowing={() => router.push({ pathname: '/connections/[id]', params: { id: userId, tab: 'following' } })}
            />

            {!!profile.bio && <Text style={styles.bio}>{profile.bio}</Text>}
            <ProfileInterests interests={interestNames} />
          </View>

          <ProfileChecklist input={checklistInput} />

          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <SectionHeading>Places I&apos;ve been</SectionHeading>
              {/* TODO: no full-grid "see all" screen yet -- this row is the only view for now. */}
            </View>
            {postSummaries.length > 0 ? (
              <View style={styles.bleed}>
                <ProfilePosts posts={postSummaries} variant="horizontal" onPostPress={openPost} />
              </View>
            ) : (
              <Text style={styles.message}>You haven&apos;t reviewed anywhere yet.</Text>
            )}
          </View>

          {suggestedFriends.length > 0 && (
            <View style={styles.section}>
              <SectionHeading>Suggested friends</SectionHeading>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.bleed}
                contentContainerStyle={styles.friendsRow}
              >
                {suggestedFriends.map(({ profile: friend, reason }) => (
                  <FriendSuggestion
                    key={friend.id}
                    profile={friend}
                    reason={reason}
                    onPress={() => router.push({ pathname: '/user/[id]', params: { id: friend.id } })}
                    // Follows them, or sends a request if their account is friends-only.
                    onAddPress={() => follow.mutate(friend.id)}
                  />
                ))}
              </ScrollView>
            </View>
          )}

          <View style={styles.tabSection}>
            <View style={styles.tabPills}>
              {PROFILE_TABS.map(({ tab, label }) => (
                <FilterPill key={tab} label={label} surface selected={activeTab === tab} onPress={() => setActiveTab(tab)} />
              ))}
            </View>

            {activeTab === 'collections' &&
              (collections.length > 0 ? (
                <View style={styles.collectionsList}>
                  {collections.map((collection, index) => (
                    <CollectionCard
                      key={collection.id}
                      collection={collection}
                      index={index}
                      // Past a handful, full-size tiles turn a quick glance into a
                      // long scroll -- shrink them so more fit without feeling chunky.
                      compact={collections.length > 4}
                      onPress={() => router.push({ pathname: '/collection/[id]', params: { id: collection.id } })}
                    />
                  ))}
                </View>
              ) : (
                <Text style={styles.message}>No collections yet.</Text>
              ))}

            {activeTab === 'map' && (
              <View style={styles.mapTab}>
                {places.length > 0 ? (
                  <PlacesMap places={places} camera={WORLD_CAMERA} onSelectPlace={() => {}} onViewDetails={openPlace} />
                ) : (
                  <Text style={styles.message}>No places on the map yet.</Text>
                )}
              </View>
            )}

            {activeTab === 'badges' && <ProfileBadges reviews={reviews} goals={profile.goals} profileId={userId} isOwnProfile />}
          </View>
        </View>
      </ScrollView>

      <FollowRequestsSheet
        visible={isInboxOpen}
        onClose={() => setIsInboxOpen(false)}
        requests={followRequests}
        onAccept={(fromId) => {
          acceptRequest.mutate(fromId);
        }}
        onDecline={(fromId) => {
          declineRequest.mutate(fromId);
        }}
        onPressRequester={(fromId) => {
          setIsInboxOpen(false);
          router.push({ pathname: '/user/[id]', params: { id: fromId } });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // The warm canvas behind the page (docs/design/README.md, rule 1).
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  container: {
    flex: 1,
    padding: spacing.page,
    gap: spacing.lg,
    backgroundColor: colors.canvas,
  },
  // 18pt page margins, 24pt between sections (docs/design/README.md, rule 10).
  // The name starts 12pt under the avatar.
  content: {
    paddingHorizontal: spacing.page,
    paddingBottom: spacing.xl,
    paddingTop: spacing.md,
    gap: spacing.xl,
  },
  intro: {
    gap: spacing.lg,
  },
  // Only when ProfileCover actually shows a band: extra top space so the
  // avatar overlapping its bottom edge (see AVATAR_OVERLAP) doesn't sit on
  // top of the name/username. No-cover profiles don't need this -- the
  // avatar there is laid out inline by ProfileCover itself, not overlapping.
  contentWithCover: {
    paddingTop: spacing.md + AVATAR_OVERLAP,
  },
  // 12pt from the heading down to its content (docs/design/components.md#section-heading).
  section: {
    gap: spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bio: {
    fontSize: type.body,
    lineHeight: lineHeight.body,
    color: colors.text,
    textAlign: 'center',
  },
  message: {
    fontSize: type.body,
    color: colors.textMuted,
  },
  // Pulls a sideways strip out past the page margins, so it scrolls off the
  // edge of the screen; the strip's own padding puts its first card back on
  // the margin (docs/design/components.md#filter-pills explains the same trick).
  bleed: {
    marginHorizontal: -spacing.page,
  },
  friendsRow: {
    gap: spacing.md,
    paddingHorizontal: spacing.page,
  },
  tabSection: {
    gap: spacing.lg,
  },
  tabPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  // Cards stack 12pt apart.
  collectionsList: {
    gap: spacing.md,
  },
  mapTab: {
    height: 360,
    borderRadius: radius.photoCard,
    overflow: 'hidden',
  },
});
