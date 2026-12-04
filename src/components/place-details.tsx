import { PostPreview } from '@/components/post-preview';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linking, Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useSavePrompt } from '@/components/save-prompt';
import { useIsSaved, useToggleSave } from '@/hooks/use-saves';
import { Place } from '@/types/place';
import { getCountryFlag } from '@/utils/country-flags';
import { colors, radius, spacing, TOP_BUFFER, type } from '@/theme';
import { RatingBadge, Tag } from '@/components/ui';
import { YourRatingBadge } from '@/components/your-rating-badge';

// Shows everything about one place. The screen (src/app/(tabs)/(profile,map,explore,saved)/place/[id].tsx) finds the
// place and hands it here; this component only displays what it's given.

type PlaceDetailsProps = {
  place: Place;
  startAtReviews?: boolean;
};

export function PlaceDetails({ place, startAtReviews = false }: PlaceDetailsProps) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const reviewsTop = useRef(0);
  const jumpOnLayout = useRef(startAtReviews);
  const [openedReviewId, setOpenedReviewId] = useState<string>();
  const reviews = place.reviews ?? [];
  // The posts strip: reviews with something to look at. A rating on its own (from tapping
  // the "You" badge) still counts in the average, but there's nothing in it to show.
  const posts = reviews.filter(
    (review) => !!review.reviewText?.trim() || review.media.some((item) => item.type === 'photo' && item.url.trim()),
  );
  const openedReview = posts.find((review) => review.id === openedReviewId);

  // The photo across the top: the place's cover, then every photo people posted, newest
  // first. That's the same one the Map's pin and preview card and the Explore card lead
  // with, so the photo you tapped is the one you land on. It used to look only inside the
  // reviews, oldest first, so a place whose photo is its cover opened on "No photos yet".
  // A photo that won't load is skipped for the next one.
  const headerPhotos = [
    ...new Set(
      [place.coverImage, ...place.media.filter((item) => item.type === 'photo').map((item) => item.url)].filter(
        (url) => url.trim() !== '',
      ),
    ),
  ];
  const [failedHeaderUrls, setFailedHeaderUrls] = useState<string[]>([]);
  const headerPhotoUrl = headerPhotos.find((url) => !failedHeaderUrls.includes(url));
  const headerCaption = place.media.find((item) => item.url === headerPhotoUrl)?.caption?.trim();


  // Whether the place is saved. It comes from the shared list of saved ids, so
  // it matches the bookmark on every other screen.
  // TODO: tapping it should open the "save to collection" sheet instead of just toggling.
  const isBookmarked = useIsSaved(place.id);
  const toggleSave = useToggleSave();
  const { showSavePrompt } = useSavePrompt();

  // Some sizes depend on how big the phone is, so they have to be measured
  const window = useWindowDimensions();

  // The header is hidden, so the overlay buttons must clear the status bar / notch.
  const insets = useSafeAreaInsets();
  const topOffset = insets.top + TOP_BUFFER;

  // The photo is about 35% of the screen height
  const coverHeight = window.height * 0.35;

  // I want 2.5 posts visible at once, so you can tell there are more to the right
  // The strip starts 16 from the left, and each post has a 12 gap after it
  const postWidth = (window.width - spacing.lg) / 2.5 - spacing.md;

  // place.proximity is in meters. Anything over 1000 reads better in kilometers.
  // It's missing until the app knows where the phone is (expo-location), and then
  // the badge just doesn't show.
  // TODO: is there a way to have this automatically convert to user's preffered units?
  // maybe the user could even prefer to have it in minutes of walking instead of distance
  let distanceText: string | undefined;
  if (place.proximity !== undefined) {
    distanceText =
      place.proximity >= 1000 ? (place.proximity / 1000).toFixed(1) + ' km away' : place.proximity + ' m away';
  }

  // Empty string when we don't have a flag for that country, so the text doesn't look off
  const flag = getCountryFlag(place.country);

  function handleBack() {
    // router.back() only works if there's a screen to go back TO. If someone opens
    // this page straight from a link, there's no history and the button does nothing,
    // so send them to the feed instead.

    //need to add more navigation in general
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  function scrollToReviews(animated = true) {
    scroll.current?.scrollTo({ y: reviewsTop.current, animated });
  }

  // Saving asks where it should go; un-saving says nothing. `savedTo` is the
  // collections auto add put it in, which decides what the message says.
  function handleBookmark() {
    const save = !isBookmarked;

    toggleSave.mutate(
      { placeId: place.id, save },
      {
        onSuccess: (savedTo) => {
          if (save) {
            showSavePrompt({ id: place.id, name: place.name }, savedTo);
          }
        },
      },
    );
  }

  function handleShare() {
    Share.share({ message: place.name + ' - ' + place.address });
  }

  function handleDirections() {
    Linking.openURL(place.directions);
  }

  function handleWebsite() {
    // Only called when place.website exists, but TypeScript doesn't know that,
    // so check again here.
    if (place.website !== undefined) {
      Linking.openURL(place.website);
    }
  }

  return (
    <ScrollView ref={scroll} style={styles.page}>
      <View style={[styles.coverBlock, { height: coverHeight }]}>
        {headerPhotoUrl ? (
          <Image
            source={{ uri: headerPhotoUrl }}
            recyclingKey={headerPhotoUrl}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            accessibilityLabel={headerCaption || `Photo of ${place.name}`}
            accessible
            onError={() => setFailedHeaderUrls((failed) => [...failed, headerPhotoUrl])}
          />
        ) : (
          <Text style={styles.placeholderLabel}>
            {headerPhotos.length > 0 ? 'Photo unavailable' : 'No photos yet'}
          </Text>
        )}

        <Pressable style={[styles.overlayButton, styles.backButton, { top: topOffset }]} onPress={handleBack}>
          <Text style={styles.overlayButtonText}>Back</Text>
        </Pressable>

        <View style={[styles.topRightButtons, { top: topOffset }]}>
          <Pressable style={styles.overlayButton} onPress={handleShare}>
            <Text style={styles.overlayButtonText}>Share</Text>
          </Pressable>

          <Pressable
            style={[styles.overlayButton, isBookmarked && styles.overlayButtonFilled]}
            onPress={handleBookmark}
          >
            <Text style={styles.overlayButtonText}>{isBookmarked ? 'Saved' : 'Save'}</Text>
          </Pressable>

          {/* Posting from here is about THIS place, so its id goes with you.
              Upload fills in the name and location and sends the id, so the
              review attaches to this place instead of creating a second copy
              of it. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Write a review of ${place.name}`}
            style={styles.overlayButton}
            onPress={() => router.push({ pathname: '/upload', params: { placeId: place.id } })}
          >
            <Text style={styles.overlayButtonText}>Post</Text>
          </Pressable>
        </View>

        {/* How far away it is, in the bottom-left corner of the photo */}
        {distanceText !== undefined && (
          <View style={[styles.overlayButton, styles.distanceBadge]}>
            <Text style={styles.overlayButtonText}>{distanceText}</Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        {/* Name on the left, the three ratings on the right.
            `justifyContent: 'space-between'` is what pushes them apart. */}
        <View style={styles.titleRow}>
          <View style={styles.titleArea}>
            <Text style={styles.title}>{place.name}</Text>
          </View>

          {/* Friends' and "for you" are optional, so each one is checked first.
              The badge itself is a design-system component -- the three kinds
              look different on purpose, see src/components/ui/rating-badge.tsx. */}
          <View style={styles.ratingRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Average rating ${place.averageRating.toFixed(1)} out of 5. Read reviews for ${place.name}`}
              onPress={() => scrollToReviews()}
            >
              <RatingBadge variant="average" rating={place.averageRating} />
            </Pressable>

            {place.friendsRating !== undefined && (
              <RatingBadge variant="friends" rating={place.friendsRating} />
            )}

            {/* Your own rating once you've given one, otherwise the app's
                guess. Tapping it lets you rate the place. */}
            <YourRatingBadge place={place} />
          </View>
        </View>

        {/* The flag comes from src/utils/country-flags.ts */}
        <Text style={styles.subtitle}>
          {flag} {place.city}, {place.country} · {place.placeType}
        </Text>

        {/* Plain links, not buttons. The dot between them only shows when there
            are two links to separate. */}
        <View style={styles.linkRow}>
          {place.website !== undefined && (
            <>
              <Pressable onPress={handleWebsite}>
                <Text style={styles.link}>Website</Text>
              </Pressable>
              <Text style={styles.linkSeparator}>·</Text>
            </>
          )}
          {/* Tapping the address opens it in the maps app */}
          <Pressable onPress={handleDirections}>
            <Text style={styles.link}>Directions</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionHeading}>Best suited for</Text>

        {/* One pill per tag. .map() turns the array of strings into a list of Tags. */}
        <View style={styles.chipRow}>
          {place.suitedFor.map((tag) => (
            <Tag key={tag} label={tag} />
          ))}
        </View>

        {/* The AI summary (using all of the reviews) Hidden when the place doesn't have one yet. */}
        {place.aiSummary !== undefined && (
          <>
            <Text style={styles.sectionHeading}>Summary</Text>
            <Text style={styles.summary}>{place.aiSummary}</Text>
            <Text style={styles.summaryNote}>Summarised from posts</Text>
          </>
        )}
      </View>

      <View
        onLayout={({ nativeEvent }) => {
          reviewsTop.current = nativeEvent.layout.y;
          if (jumpOnLayout.current) {
            jumpOnLayout.current = false;
            requestAnimationFrame(() => scrollToReviews(false));
          }
        }}
      >
        <Text accessibilityRole="header" style={styles.sectionHeadingWide}>Posts</Text>

        {posts.length === 0 ? (
          <Text style={styles.emptyText}>No posts yet.</Text>
        ) : (
          <ScrollView horizontal contentContainerStyle={styles.postStrip} showsHorizontalScrollIndicator>
            {posts.map((review) => {
              const photo = review.media.find((item) => item.type === 'photo' && item.url.trim());
              const text = review.reviewText?.trim() ?? '';
              return (
                // The whole tile opens a preview of the post (PostPreview), with or without a photo.
                <Pressable
                  key={review.id}
                  style={({ pressed }) => [styles.postCard, { width: postWidth }, pressed && styles.postPressed]}
                  accessibilityRole="button"
                  accessibilityLabel={`Open the post by ${review.profileName}`}
                  onPress={() => setOpenedReviewId(review.id)}
                >
                  <View style={styles.postImage}>
                    {photo ? (
                      <Image source={{ uri: photo.url }} style={StyleSheet.absoluteFill} contentFit="cover" />
                    ) : (
                      // No photo: the words are the post, so they go where the photo would.
                      <Text style={styles.postQuote} numberOfLines={5}>
                        {text}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.postAuthor} numberOfLines={1}>
                    {review.profileName}
                  </Text>
                  <Text style={styles.postRating}>
                    <Text style={styles.starPost}>★</Text> {review.rating} / 5
                  </Text>
                  {!!photo && text !== '' && (
                    <Text style={styles.postText} numberOfLines={3}>{text}</Text>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        )}
        {openedReview && (
          <PostPreview key={openedReview.id} review={openedReview} onClose={() => setOpenedReviewId(undefined)} />
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.background,
  },
  coverBlock: {
    width: '100%',
    backgroundColor: colors.fill,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative', // lets the buttons sit on top using `position: absolute`
  },
  placeholderLabel: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  // The shape shared by every button sitting on the photo.
  overlayButton: {
    // Slightly see-through white, so you can tell there's a photo underneath
    // instead of a solid sticker sitting on it.
    backgroundColor: colors.overlay,
    borderRadius: radius.round,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  overlayButtonFilled: {
    // Saved turns yellow. It's the one place in the app where a brand colour
    // means a state rather than an identity, and it's deliberate -- saving is
    // the thing we most want people to notice they've done.
    backgroundColor: colors.saved,
  },
  overlayButtonText: {
    fontWeight: '500',
    fontSize: type.label,
    color: colors.overlayIcon,
  },
  backButton: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.lg,
  },
  topRightButtons: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  distanceBadge: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.lg,
  },
  body: {
    padding: spacing.lg,
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  titleArea: {
    flex: 1, // takes the leftover space, so the name wraps instead of squashing the ratings
    gap: 6,
  },
  title: {
    // The display font is already extra-bold, so there's no fontWeight here.
    // Setting both would make it heavier than designed, or get ignored.
    fontWeight: 'bold',
    fontSize: type.title,
    letterSpacing: -0.8, // the design tracks headings in tight

    color: colors.text,
  },
  ratingRow: {
    flexDirection: 'row',
    gap: 6,
  },
  starPost: {
    color: colors.cornerBadgeStar,
  },
  subtitle: {
    fontSize: type.body,
    color: colors.textMuted,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  link: {
    fontWeight: '500',
    fontSize: type.body,
    // Links are the one thing that's blue. Nothing else in the interface is,
    // so blue reads as "this goes somewhere" without needing to say so.
    color: colors.link,
    textDecorationLine: 'underline',
  },
  linkSeparator: {
    fontSize: type.body,
    color: colors.textMuted,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap', // tags move onto a second line instead of running off the edge
    gap: spacing.sm,
  },
  summary: {
    fontSize: type.body,
    lineHeight: 22,
    color: colors.text,
  },
  summaryNote: {
    fontSize: type.small,
    color: colors.textMuted,
  },
  sectionHeading: {
    fontWeight: 'bold',
    fontSize: type.heading,
    letterSpacing: -0.5,
    paddingTop: spacing.sm,
    color: colors.text,
  },
  // Same as sectionHeading, but for the bits that sit outside the padded body.
  sectionHeadingWide: {
    fontWeight: 'bold',
    fontSize: type.heading,
    letterSpacing: -0.5,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    color: colors.text,
  },
  postStrip: {
    paddingLeft: spacing.lg,
    paddingVertical: spacing.md,
  },
  postCard: {
    marginRight: spacing.md,
    gap: spacing.xs,
  },
  postImage: {
    height: 120,
    borderRadius: radius.card,
    overflow: 'hidden',
    backgroundColor: colors.fill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  postPressed: {
    opacity: 0.7,
  },
  // A post without a photo: its words, sitting where the photo would be.
  postQuote: {
    alignSelf: 'stretch',
    padding: spacing.md,
    fontSize: type.label,
    lineHeight: 18,
    color: colors.text,
  },
  postAuthor: {
    fontWeight: '600',
    fontSize: type.label,
    color: colors.text,
  },
  postRating: {
    fontWeight: '600',
    fontSize: type.small,
    color: colors.textMuted,
  },
  postText: {
    fontSize: type.label,
    lineHeight: 18,
    color: colors.text,
  },
  emptyText: {
    fontSize: type.body,
    color: colors.textMuted,
    paddingHorizontal: spacing.lg,
  },
});
