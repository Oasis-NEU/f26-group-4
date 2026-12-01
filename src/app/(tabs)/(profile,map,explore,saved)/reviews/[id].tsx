import { LinearGradient } from 'expo-linear-gradient';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { CommentButton } from '@/components/comment-button';
import { CommentsModal } from '@/components/comments-modal';
import { LikeButton } from '@/components/like-button';
import { MediaStrip } from '@/components/media-strip';
import { POST_ACTION_PADDING } from '@/components/post-action';
import { CornerRating, Icon } from '@/components/ui';
import { UserChip } from '@/components/user-chip';
import { useIsLiked, useReview, useToggleLike } from '@/hooks/use-reviews';
import { colors, lineHeight, radius, spacing, type } from '@/theme';
import { getCountryFlag } from '@/utils/country-flags';

// One post, opened directly -- from a profile's "Places I've been" strip, say
// -- rather than the place it's about. There's no separate "post" table: a
// review already is one, so this is just a focused view of a single row from
// public.reviews, with its own photo, rating, text, likes and comments.
//
// It's laid out like a post in the Feed (docs/design/components.md#feed-post),
// with the Feed's own pieces: a big rounded photo you can swipe, who posted it
// in the top-left, their rating in the top-right, the place's name across the
// bottom on a dark fade, then the like and comment buttons and the full text.

// The Feed's photos are a little shorter than they are wide; these match.
const PHOTO_HEIGHT_RATIO = 0.98;

// How far in from the photo's edges the words and chips sit.
const PHOTO_INSET = 14;

export default function PostDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const reviewQuery = useReview(id);
  const isLiked = useIsLiked(id);
  const toggleLike = useToggleLike();
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const { width: screenWidth } = useWindowDimensions();
  const photoWidth = screenWidth - spacing.page * 2;

  const review = reviewQuery.data;

  // The header's back arrow only appears when there's a screen to go back TO
  // (see collection/[id].tsx) -- a direct link or a reload has none, so this
  // always draws its own and falls back to the Feed.
  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  // The header takes the page's warm colour, with no line under it, so the
  // two read as one sheet of paper.
  const headerOptions = {
    headerLeft: () => (
      <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Back" hitSlop={8}>
        <Icon name="back" size={24} />
      </Pressable>
    ),
    headerStyle: { backgroundColor: colors.canvas },
    headerShadowVisible: false,
  };

  if (reviewQuery.isPending) {
    return (
      <View style={styles.centered}>
        <Stack.Screen options={{ ...headerOptions, title: '' }} />
        <ActivityIndicator />
      </View>
    );
  }

  if (reviewQuery.isError || !review) {
    return (
      <View style={styles.centered}>
        <Stack.Screen options={{ ...headerOptions, title: '' }} />
        <Text style={styles.message}>This post isn&apos;t available.</Text>
      </View>
    );
  }

  const photos = review.media.filter((item) => item.type === 'photo' && item.url.trim()).map((item) => item.url);
  const flag = getCountryFlag(review.country);
  const placeLine = [review.city, review.country].filter(Boolean).join(', ');

  function openAuthor() {
    if (review!.authorId) router.push({ pathname: '/user/[id]', params: { id: review!.authorId } });
  }

  function openPlace() {
    router.push({ pathname: '/place/[id]', params: { id: review!.placeID } });
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ ...headerOptions, title: 'Post' }} />

      {/* With no photo the card stays grey, and the fade still makes the white
          words readable on it. */}
      <View style={[styles.photo, { width: photoWidth, height: photoWidth * PHOTO_HEIGHT_RATIO }]}>
        {photos.length > 0 && <MediaStrip images={photos} width={photoWidth} heightRatio={PHOTO_HEIGHT_RATIO} />}

        <LinearGradient colors={['transparent', colors.scrim]} pointerEvents="none" style={styles.scrim} />

        <Pressable
          style={styles.photoText}
          onPress={openPlace}
          accessibilityRole="link"
          accessibilityLabel={`Open ${review.placeName}`}
        >
          <Text style={styles.title} numberOfLines={2}>
            {review.placeName}
          </Text>
          {!!placeLine && (
            <Text style={styles.meta} numberOfLines={1}>
              {flag ? `${flag} ` : ''}
              {placeLine}
            </Text>
          )}
        </Pressable>

        <View style={styles.userChip}>
          <UserChip name={review.profileName} userId={review.authorId} onPress={openAuthor} />
        </View>

        <CornerRating rating={review.rating} position="topRight" size="large" />
      </View>

      <View style={styles.actions}>
        <LikeButton
          isLiked={isLiked}
          count={review.likeCount}
          onPress={() => toggleLike.mutate({ reviewId: review.id, like: !isLiked })}
        />
        <CommentButton count={review.commentCount ?? 0} onPress={() => setIsCommentsOpen(true)} />
      </View>

      {/* The whole review, not two lines of it -- this is the page for it. */}
      {!!review.reviewText?.trim() && (
        <Text style={styles.caption}>
          <Text style={styles.captionName} onPress={openAuthor}>
            {review.profileName}
          </Text>{' '}
          {review.reviewText}
        </Text>
      )}

      {isCommentsOpen && <CommentsModal reviewId={review.id} onClose={() => setIsCommentsOpen(false)} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  // 18pt page margins, the same as the Feed.
  content: {
    paddingHorizontal: spacing.page,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.canvas,
  },
  message: {
    fontSize: type.body,
    color: colors.textMuted,
  },
  // Clips the photo and everything on it to the rounded corners.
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
  // Pulled left by the buttons' own padding, so the heart lines up with the
  // photo's edge, as in the Feed.
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    marginLeft: -POST_ACTION_PADDING,
  },
  caption: {
    marginTop: spacing.md,
    fontSize: type.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  captionName: {
    fontWeight: '700',
  },
});
