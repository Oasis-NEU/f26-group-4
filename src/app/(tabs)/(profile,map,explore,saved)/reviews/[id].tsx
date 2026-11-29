import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CommentsModal } from '@/components/comments-modal';
import { Icon } from '@/components/ui';
import { useIsLiked, useReview, useToggleLike } from '@/hooks/use-reviews';
import { colors, radius, spacing, type } from '@/theme';

// One post, opened directly -- from a profile's "Places I've been" strip, say
// -- rather than the place it's about. There's no separate "post" table: a
// review already is one, so this is just a focused view of a single row from
// public.reviews, with its own photo, rating, text, likes and comments.

export default function PostDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const reviewQuery = useReview(id);
  const isLiked = useIsLiked(id);
  const toggleLike = useToggleLike();
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);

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

  const backButton = () => (
    <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Back" hitSlop={8}>
      <Icon name="back" size={24} />
    </Pressable>
  );

  if (reviewQuery.isPending) {
    return (
      <View style={styles.centered}>
        <Stack.Screen options={{ title: '', headerLeft: backButton }} />
        <ActivityIndicator />
      </View>
    );
  }

  if (reviewQuery.isError || !review) {
    return (
      <View style={styles.centered}>
        <Stack.Screen options={{ title: '', headerLeft: backButton }} />
        <Text style={styles.message}>This post isn&apos;t available.</Text>
      </View>
    );
  }

  const photos = review.media.filter((item) => item.type === 'photo' && item.url.trim());
  const currentPhoto = photos[Math.min(photoIndex, Math.max(photos.length - 1, 0))];

  function openAuthor() {
    if (review!.authorId) router.push({ pathname: '/user/[id]', params: { id: review!.authorId } });
  }

  function openPlace() {
    router.push({ pathname: '/place/[id]', params: { id: review!.placeID } });
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Post', headerLeft: backButton }} />

      {currentPhoto ? (
        <View>
          <Image source={{ uri: currentPhoto.url }} style={styles.photo} contentFit="cover" />
          {photos.length > 1 && (
            <View style={styles.dots}>
              {photos.map((photo, index) => (
                <Pressable key={photo.url + index} onPress={() => setPhotoIndex(index)} hitSlop={6}>
                  <View style={[styles.dot, index === photoIndex && styles.dotActive]} />
                </Pressable>
              ))}
            </View>
          )}
        </View>
      ) : (
        <View style={[styles.photo, styles.photoPlaceholder]} />
      )}

      <View style={styles.body}>
        <Pressable onPress={openAuthor} disabled={!review.authorId} accessibilityRole="link">
          <Text style={styles.author}>{review.profileName}</Text>
        </Pressable>

        <Pressable onPress={openPlace} accessibilityRole="link" style={styles.placeRow}>
          <Text style={styles.placeName}>{review.placeName}</Text>
          <Text style={styles.placeMeta}>
            {review.city}, {review.country}
          </Text>
        </Pressable>

        <View style={styles.ratingRow}>
          <Text style={styles.star}>★</Text>
          <Text style={styles.ratingText}>{review.rating} / 5</Text>
        </View>

        {!!review.reviewText?.trim() && <Text style={styles.text}>{review.reviewText}</Text>}

        <View style={styles.actionsRow}>
          <Pressable
            style={styles.action}
            accessibilityRole="button"
            accessibilityLabel={isLiked ? 'Unlike this post' : 'Like this post'}
            onPress={() => toggleLike.mutate({ reviewId: review.id, like: !isLiked })}
          >
            <Icon name="heart" size={20} color={isLiked ? colors.roseText : colors.textMuted} />
            <Text style={styles.actionText}>{review.likeCount ?? 0}</Text>
          </Pressable>
          <Pressable
            style={styles.action}
            accessibilityRole="button"
            accessibilityLabel="View comments"
            onPress={() => setIsCommentsOpen(true)}
          >
            <Icon name="comment" size={20} color={colors.textMuted} />
            <Text style={styles.actionText}>{review.commentCount ?? 0}</Text>
          </Pressable>
        </View>
      </View>

      {isCommentsOpen && <CommentsModal reviewId={review.id} onClose={() => setIsCommentsOpen(false)} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: spacing.xl,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  message: {
    fontSize: type.body,
    color: colors.textMuted,
  },
  photo: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: colors.fill,
  },
  photoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: {
    position: 'absolute',
    bottom: spacing.md,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radius.round,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  dotActive: {
    backgroundColor: colors.background,
  },
  body: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  author: {
    fontSize: type.heading,
    fontWeight: '700',
    color: colors.text,
  },
  placeRow: {
    gap: 2,
  },
  placeName: {
    fontSize: type.title,
    fontWeight: 'bold',
    color: colors.text,
  },
  placeMeta: {
    fontSize: type.small,
    color: colors.textMuted,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  star: {
    fontSize: type.body,
    color: colors.roseText,
  },
  ratingText: {
    fontSize: type.body,
    fontWeight: '600',
    color: colors.textMuted,
  },
  text: {
    fontSize: type.body,
    lineHeight: 22,
    color: colors.text,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.sm,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionText: {
    fontSize: type.label,
    color: colors.textMuted,
  },
});
