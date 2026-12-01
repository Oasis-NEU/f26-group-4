import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button, Icon } from '@/components/ui';
import { colors, lineHeight, radius, spacing, type } from '@/theme';
import type { Review } from '@/types/review';

// A preview of one post, over the page: what opens when you tap a post on
// Place details. Who posted it (tap them to open their profile), the photos
// if there are any (swipe for more), the rating, everything they wrote, and a
// way into the full post for likes and comments.
//
// Works for a post without photos too. The words are the post then.

type PostPreviewProps = {
  review: Review;
  onClose: () => void;
};

export function PostPreview({ review, onClose }: PostPreviewProps) {
  const insets = useSafeAreaInsets();
  const photos = review.media.filter((item) => item.type === 'photo' && item.url.trim());
  const text = review.reviewText?.trim() ?? '';

  // The photo strip pages by its own width, which is only known once it's laid out.
  const [photoWidth, setPhotoWidth] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);

  // Leaving the preview for another screen closes it first, so it isn't still
  // open over the page when you come back.
  function openAuthor() {
    if (!review.authorId) return;
    onClose();
    router.push({ pathname: '/user/[id]', params: { id: review.authorId } });
  }

  function openFullPost() {
    onClose();
    router.push({ pathname: '/reviews/[id]', params: { id: review.id } });
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xl }]}>
        {/* Tapping the dimmed area around the card closes it. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />

        <View style={styles.card} accessibilityViewIsModal>
          <View style={styles.header}>
            <Pressable
              onPress={openAuthor}
              disabled={!review.authorId}
              accessibilityRole="link"
              accessibilityLabel={`${review.profileName}. View profile`}
              style={({ pressed }) => [styles.author, pressed && styles.pressed]}
            >
              <Avatar name={review.profileName} username={review.profileName} userId={review.authorId ?? review.profileName} size={40} />
              <View style={styles.authorText}>
                <Text style={styles.authorName} numberOfLines={1}>
                  {review.profileName}
                </Text>
                {!!review.authorId && <Text style={styles.authorLink}>View profile</Text>}
              </View>
              {!!review.authorId && <Icon name="forward" size={18} color={colors.textMuted} />}
            </Pressable>

            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
              <Icon name="close" size={22} color={colors.textMuted} />
            </Pressable>
          </View>

          {photos.length > 0 && (
            <View style={styles.photos} onLayout={(e) => setPhotoWidth(e.nativeEvent.layout.width)}>
              {photoWidth > 0 && (
                <ScrollView
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={(e) => setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / photoWidth))}
                >
                  {photos.map((photo, index) => (
                    <Image
                      key={photo.url + index}
                      source={{ uri: photo.url }}
                      recyclingKey={photo.url}
                      // Square, the same as the box around them.
                      style={{ width: photoWidth, height: photoWidth }}
                      contentFit="cover"
                      accessible
                      accessibilityLabel={photo.caption?.trim() || `Photo by ${review.profileName}`}
                    />
                  ))}
                </ScrollView>
              )}

              {/* Which photo you're on, when there's more than one. */}
              {photos.length > 1 && (
                <View style={styles.dots} pointerEvents="none">
                  {photos.map((photo, index) => (
                    <View key={photo.url + index} style={[styles.dot, index === photoIndex && styles.dotActive]} />
                  ))}
                </View>
              )}
            </View>
          )}

          <Text style={styles.rating}>
            <Text style={styles.star}>★</Text> {review.rating} / 5
          </Text>

          {text !== '' && (
            <ScrollView style={styles.textScroll}>
              <Text style={styles.text}>{text}</Text>
            </ScrollView>
          )}

          <Button label="Open post" variant="link" onPress={openFullPost} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.page,
    backgroundColor: colors.scrimNeutral,
  },
  card: {
    maxHeight: '100%',
    padding: spacing.lg,
    gap: spacing.md,
    borderRadius: radius.photoCard,
    backgroundColor: colors.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  // The whole row is the link to their profile, not just the name.
  author: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.7,
  },
  authorText: {
    flex: 1,
    gap: 2,
  },
  authorName: {
    fontSize: type.heading,
    fontWeight: '700',
    color: colors.text,
  },
  authorLink: {
    fontSize: type.small,
    color: colors.textMuted,
  },
  // Close to square, like a post in the feed.
  photos: {
    aspectRatio: 1,
    borderRadius: radius.image,
    overflow: 'hidden',
    backgroundColor: colors.fill,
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
    backgroundColor: colors.textOnPhotoMuted,
    opacity: 0.6,
  },
  dotActive: {
    backgroundColor: colors.textOnDark,
    opacity: 1,
  },
  rating: {
    fontSize: type.label,
    fontWeight: '600',
    color: colors.textMuted,
  },
  // A post's pink star, as on the post tiles.
  star: {
    color: colors.cornerBadgeStar,
  },
  // Long reviews scroll inside the card rather than pushing it off the screen.
  textScroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  text: {
    fontSize: type.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
});
