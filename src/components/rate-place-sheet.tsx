import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Icon } from '@/components/ui';
import { useRatePlace } from '@/hooks/use-reviews';
import { colors, lineHeight, radius, spacing, type } from '@/theme';

// "Your rating": the sheet that slides up when you tap the "You" badge on a
// place. Five stars and a Save button -- rating a place without writing a post.
//
// Saving goes through useRatePlace(), which only ever changes the rating. If
// you've already written about the place, your words and photos stay as they
// are, and the sheet says so.
//
// Mount it only while it's open ({open && <RatePlaceSheet ... />}), so the
// stars start from your current rating every time.

type RatePlaceSheetProps = {
  placeId: string;
  placeName: string;
  currentRating?: number; // your rating so far, if you've rated it
  hasPost: boolean; // you've written about this place, so only the rating will change
  onClose: () => void;
};

const STARS = [1, 2, 3, 4, 5] as const;
type Stars = (typeof STARS)[number];

export function RatePlaceSheet({ placeId, placeName, currentRating, hasPost, onClose }: RatePlaceSheetProps) {
  const insets = useSafeAreaInsets();
  const ratePlace = useRatePlace();
  const [picked, setPicked] = useState<number>(currentRating ?? 0);

  // Nothing to save until a star is picked, or if it's the rating you already gave.
  const canSave = picked > 0 && picked !== currentRating && !ratePlace.isPending;

  function save() {
    if (picked < 1) return;
    ratePlace.mutate({ placeId, rating: picked as Stars }, { onSuccess: onClose });
  }

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      {/* Tapping the dimmed area behind the sheet closes it. */}
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />

      <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.grabber} />

        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text accessibilityRole="header" style={styles.title}>
              Your rating
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {placeName}
            </Text>
          </View>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
            <Icon name="close" size={22} color={colors.textMuted} />
          </Pressable>
        </View>

        {/* Blue, because this is the "You" rating: the star carries the colour. */}
        <View style={styles.stars}>
          {STARS.map((star) => (
            <Pressable
              key={star}
              onPress={() => {
                setPicked(star);
                ratePlace.reset();
              }}
              accessibilityRole="button"
              accessibilityLabel={`${star} out of 5`}
              accessibilityState={{ selected: picked === star }}
              style={({ pressed }) => [styles.star, pressed && styles.pressed]}
            >
              <Text style={styles.starText}>{star <= picked ? '★' : '☆'}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.note}>
          {picked > 0 ? `${picked} out of 5` : 'Tap a star to rate it.'}
          {hasPost ? ' Only the rating changes. What you wrote stays as it is.' : ''}
        </Text>

        {ratePlace.isError && <Text style={styles.error}>Couldn’t save your rating. Please try again.</Text>}

        <View style={styles.buttons}>
          <Button label="Cancel" variant="secondary" onPress={onClose} />
          {/* Save is the sheet's one main action, so it takes the rest of the row. */}
          <View style={styles.save}>
            <Button
              label={ratePlace.isPending ? 'Saving…' : 'Save rating'}
              align="stretch"
              disabled={!canSave}
              onPress={save}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.scrimNeutral,
  },
  sheet: {
    backgroundColor: colors.canvas,
    borderTopLeftRadius: radius.photoCard,
    borderTopRightRadius: radius.photoCard,
    paddingHorizontal: spacing.page,
    gap: spacing.lg,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: radius.round,
    backgroundColor: colors.hairline,
    marginTop: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  // flex: 1 so a long place name stops with an ellipsis before the ✕.
  headerText: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: type.title,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  stars: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  // 48pt each, comfortably over the 44pt minimum.
  star: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  starText: {
    // The biggest size on the scale: these are the whole sheet.
    fontSize: type.largeTitle,
    color: colors.starForYou,
  },
  note: {
    fontSize: type.label,
    lineHeight: lineHeight.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  error: {
    fontSize: type.label,
    color: colors.roseText,
    textAlign: 'center',
  },
  buttons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  save: {
    flex: 1,
  },
});
