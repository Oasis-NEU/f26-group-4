import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { memo, useMemo, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { BookmarkButton } from '@/components/bookmark-button';
import { CommentButton } from '@/components/comment-button';
import { CommentsModal } from '@/components/comments-modal';
import { LikeButton } from '@/components/like-button';
import { MediaStrip } from '@/components/media-strip';
import { OpenReview } from '@/components/open-review';
import { POST_ACTION_PADDING } from '@/components/post-action';
import { CornerRating, RatingBadge } from '@/components/ui';
import { usePlaceSave } from '@/components/use-place-save';
import { UserChip } from '@/components/user-chip';
import { useFollowingIds } from '@/hooks/use-follows';
import { useForYouRating } from '@/hooks/use-for-you';
import { useIsLiked, useToggleLike } from '@/hooks/use-reviews';
import { useUserId } from '@/hooks/use-session';
import { countFriendPosts } from '@/lib/place-search';
import { colors, lineHeight, radius, spacing, type } from '@/theme';
import type { Place } from '@/types/place';
import { getCountryFlag } from '@/utils/country-flags';
import { getTagEmoji } from '@/utils/tag-emoji';

// One place in the Explore feed, laid out as a photo post
// (docs/design/components.md#feed-post):
//
//   - a big rounded photo you can swipe, with who posted in the top-left, the
//     average rating in the top-right, and the place's name and where it is
//     written across the bottom, on a darkened strip so it can be read
//   - under it, a row of buttons (like, comment, save), with the two ratings
//     that are about YOU on the right: your friends' and the app's guess
//   - then one caption (the newest review, or the description) and "See more"
//
// The screen decides where tapping it goes. Saving and liking happen here, through
// the hooks in src/hooks/, so every card for the same place stays in step.

type PlaceCardProps = {
  place: Place;
  width: number; // the photo's width, so its height stays fixed (nearly square)
  onPress: () => void; // tapping the photo opens Place details
};

// The photo is a little shorter than it is wide: 345 tall on a 353 wide card.
const PHOTO_HEIGHT_RATIO = 0.98;

// How far in from the edges of the photo the words and chips sit.
const PHOTO_INSET = 14;

export const PlaceCard = memo(function PlaceCard({ place, width, onPress }: PlaceCardProps) {
  // The cover image first, then every photo people posted (videos can't play in the strip)
  const photos = place.media.filter((item) => item.type === 'photo').map((item) => item.url);
  const images = [place.coverImage, ...photos];
  // The newest review shows when there is one, otherwise the description.
  const newestReview = place.reviews?.[place.reviews.length - 1];
  // The heart likes that review (docs/backend-plan.md, open decision 4).
  const isLiked = useIsLiked(newestReview?.id);
  const toggleLike = useToggleLike();
  // What we think YOU would rate it, or why we can't say yet. The badge is
  // always drawn: greyed out with a dash when there's no number, because a
  // badge that disappears looks broken. See src/lib/for-you-rating.ts.
  const forYou = useForYouRating(place);
  const { isSaved, toggle: toggleSave } = usePlaceSave(place);
  const [openCommentReviewId, setOpenCommentReviewId] = useState<string | null>(null);

  // How many people you follow have posted about this place: "2 friends here".
  const userId = useUserId();
  const followingIds = useFollowingIds(userId).data;
  const friendsHere = useMemo(
    () => countFriendPosts(place, new Set(followingIds ?? [])),
    [place, followingIds],
  );

  // The line under the name, on the photo: "🇫🇷 Chamonix · ☕ cafe · 2 friends here".
  // Only the place part is a link (it opens the phone's maps); the rest is plain text.
  const flag = getCountryFlag(place.country);
  const placeLine = `${flag ? `${flag} ` : ''}${place.city || place.country}`;
  const typeEmoji = getTagEmoji(place.placeType);
  const restOfMeta = [
    `${typeEmoji ? `${typeEmoji} ` : ''}${place.placeType}`,
    friendsHere > 0 ? `${friendsHere} ${friendsHere === 1 ? 'friend' : 'friends'} here` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  // Opens the place in the phone's maps app: Apple Maps on iOS, the default maps app on Android.
  // A place without coordinates opens by its address instead.
  function openInMaps() {
    const { latitude: lat, longitude: lng, name } = place;
    if (lat === undefined || lng === undefined) {
      Linking.openURL(place.directions).catch(() => {});
      return;
    }
    const label = encodeURIComponent(name);
    const url = Platform.select({
      ios: `maps:0,0?q=${label}&ll=${lat},${lng}`,
      default: `geo:${lat},${lng}?q=${lat},${lng}(${label})`,
    });
    Linking.openURL(url).catch(() =>
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`)
    );
  }

  function showPlaceReviews() {
    router.push({ pathname: '/place/[id]', params: { id: place.id, section: 'reviews' } });
  }

  function openAuthor() {
    if (newestReview?.authorId) {
      router.push({ pathname: '/user/[id]', params: { id: newestReview.authorId } });
    }
  }

  const hasCaption = !!newestReview?.reviewText || !!place.description;

  return (
    <View style={styles.card}>
      <View style={[styles.photo, { width }]}>
        <MediaStrip
          images={images}
          width={width}
          heightRatio={PHOTO_HEIGHT_RATIO}
          onPress={onPress}
          onSwipePastEnd={onPress}
        />

        {/* Dark at the bottom, clear at the top, so the white words below are
            readable on any photo. It covers the bottom 45% and lets touches
            through to the photo. */}
        <LinearGradient colors={['transparent', colors.scrim]} pointerEvents="none" style={styles.scrim} />

        {/* The name lets taps through to the photo (so it opens the place); the
            line under it is the one part that takes a tap, to open the maps app. */}
        <View style={styles.photoText} pointerEvents="box-none">
          <View pointerEvents="none">
            <Text style={styles.title} numberOfLines={2}>
              {place.name}
            </Text>
          </View>
          <Text style={styles.meta} numberOfLines={1}>
            <Text onPress={openInMaps} accessibilityRole="link" accessibilityLabel={`Open ${place.name} in maps`}>
              {placeLine}
            </Text>
            {` · ${restOfMeta}`}
          </Text>
        </View>

        {newestReview && (
          <View style={styles.userChip}>
            <UserChip name={newestReview.profileName} userId={newestReview.authorId} onPress={openAuthor} />
          </View>
        )}

        <CornerRating rating={place.averageRating} position="topRight" size="large" />
      </View>

      <View style={styles.footer}>
        <View style={styles.actions}>
          {newestReview && (
            <LikeButton
              isLiked={isLiked}
              count={newestReview.likeCount}
              onPress={() => toggleLike.mutate({ reviewId: newestReview.id, like: !isLiked })}
            />
          )}
          {newestReview && (
            <CommentButton
              count={newestReview.commentCount ?? 0}
              onPress={() => setOpenCommentReviewId(newestReview.id)}
            />
          )}
          <BookmarkButton isSaved={isSaved} onPress={toggleSave} />
        </View>

        {/* The average is on the photo. These two are the ones about you: what
            your friends think, and what the app thinks you'll think. Friends
            only appears when there's a number; For you is always drawn, greyed
            out with a dash when we can't guess yet (see RatingBadge). */}
        <View style={styles.ratings}>
          {place.friendsRating !== undefined && <RatingBadge variant="friends" rating={place.friendsRating} />}
          <RatingBadge
            variant="forYou"
            rating={forYou.kind === 'rating' ? forYou.value : undefined}
            hint={forYou.kind === 'needsMoreInfo' ? forYou.reason : undefined}
          />
        </View>
      </View>

      {openCommentReviewId && (
        <CommentsModal
          key={openCommentReviewId}
          reviewId={openCommentReviewId}
          onClose={() => setOpenCommentReviewId(null)}
        />
      )}

      {newestReview?.reviewText ? (
        <View style={styles.caption}>
          <OpenReview review={newestReview} onPress={showPlaceReviews} />
        </View>
      ) : (
        !!place.description && (
          <Text numberOfLines={2} style={[styles.caption, styles.captionText]}>
            {place.description}
          </Text>
        )
      )}

      {hasCaption && (
        <Pressable
          onPress={newestReview?.reviewText ? showPlaceReviews : onPress}
          accessibilityRole="button"
          accessibilityLabel={`See more about ${place.name}`}
          hitSlop={8}
          style={styles.seeMore}
        >
          <Text style={styles.seeMoreText}>See more</Text>
        </Pressable>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  // 24pt to the next post.
  card: {
    marginHorizontal: spacing.page,
    paddingBottom: spacing.xl,
  },
  // The photo, with everything that sits on it. It clips to the rounded corners
  // and shows a grey block of the same shape while the picture loads.
  photo: {
    borderRadius: radius.photoCard,
    overflow: 'hidden',
    backgroundColor: colors.fill,
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '45%',
  },
  photoText: {
    position: 'absolute',
    left: PHOTO_INSET,
    right: PHOTO_INSET,
    bottom: PHOTO_INSET,
    gap: 2,
  },
  title: {
    fontSize: type.photoTitle,
    lineHeight: lineHeight.photoTitle,
    fontWeight: '700',
    color: colors.textOnDark,
  },
  meta: {
    fontSize: type.label,
    color: colors.textOnPhotoMuted,
  },
  userChip: {
    position: 'absolute',
    top: PHOTO_INSET,
    left: PHOTO_INSET,
    // Leaves room for the rating on the other side.
    maxWidth: '60%',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // On a narrow phone the ratings drop to a second line rather than squash.
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  // Pulled left by the buttons' own padding, so the heart lines up with the
  // photo's edge instead of sitting 10pt inside it.
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: -POST_ACTION_PADDING,
  },
  ratings: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  caption: {
    marginTop: spacing.md,
  },
  captionText: {
    fontSize: type.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  seeMore: {
    alignSelf: 'flex-start',
    marginTop: spacing.md,
  },
  seeMoreText: {
    fontSize: type.label,
    color: colors.textMuted,
  },
});
