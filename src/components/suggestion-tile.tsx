import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/ui';
import type { Suggestion } from '@/lib/suggestions';
import { colors, lineHeight, radius, spacing, type } from '@/theme';
import { getCountryFlag } from '@/utils/country-flags';

// One tile in the row across the top of Explore: a photo with a theme written
// across it, like "Hikes in France" or "Food in Japan".
//
// It's a photo card (docs/design/components.md#photo-card): rounded 22, the
// photo fills it, and the words sit at the bottom-left on a darkened strip,
// a bold title and a grey-white line under it.
//
// It's a FILTER, not a place and not a page. Tapping it narrows the feed
// underneath, so it shows a tick when it's the one switched on -- it has
// nowhere to take you.
//
// KEEPING THE WORDS READABLE. White text straight on a photo disappears
// against anything pale, and while the photo is still loading the tile would
// be a flat colour with invisible text on it. So there's a gradient behind
// the text: see-through at the top, dark at the bottom.
//
// It only covers the bottom 60% of the tile, so the top of the photo is
// untouched. (The feed's photo cards use 45%, but those are four times the
// size: here two lines of title need the room.) It's the design's own scrim,
// which has a little indigo in it: that's what ties every photo in the app
// together. This tile used to use a neutral grey one, because a purple cast
// over a whole photo looked muddy; over the bottom of it, it doesn't.

type SuggestionTileProps = {
  suggestion: Suggestion;
  width: number;
  height: number;
  selected: boolean;
  onPress: () => void;
};

export function SuggestionTile({ suggestion, width, height, selected, onPress }: SuggestionTileProps) {
  // "1 place", "4 places". Worked out once so the words on the tile and the
  // words a screen reader says can't drift apart.
  const countLabel = `${suggestion.placeCount} ${suggestion.placeCount === 1 ? 'place' : 'places'}`;

  // A tile about one country gets its flag in front of the count: "🇫🇷 4 places".
  const countries = suggestion.rules.countries;
  const flag = countries?.length === 1 ? getCountryFlag(countries[0]) : '';

  return (
    <Pressable
      style={[styles.tile, { width, height }, selected && styles.tileSelected]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${suggestion.title}. ${countLabel}`}
    >
      <Image source={{ uri: suggestion.coverImage }} style={styles.image} contentFit="cover" />

      {/* Clear at the top, dark at the bottom, so the words have something to
          sit on without the photo being dimmed. */}
      <LinearGradient colors={['transparent', colors.scrim]} style={styles.fade} />

      {/* Decorative: the whole tile is the button, so this isn't announced
          twice. Only shown when the tile is the one switched on. */}
      {selected && (
        <View style={styles.tickRow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={styles.tick}>
            <Icon name="check" size={13} color={colors.overlayIcon} />
          </View>
        </View>
      )}

      <View style={styles.bottom}>
        <Text style={styles.title} numberOfLines={2}>
          {suggestion.title}
        </Text>
        <Text style={styles.count} numberOfLines={1}>
          {flag ? `${flag} ${countLabel}` : countLabel}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: radius.photoCard,
    overflow: 'hidden', // keeps the photo inside the rounded corners
    // Dark, not the usual light grey, so the white text is still readable in
    // the moment before the photo arrives.
    backgroundColor: colors.ink,
    justifyContent: 'flex-end',
  },
  image: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  // The bottom 60% of the tile. Written out rather than a full-size layer with
  // `locations`, so the gradient's whole length is the strip the words sit on.
  fade: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    height: '60%',
  },
  // The one outline here: it's how you tell which tile the feed is filtered to.
  tileSelected: {
    borderWidth: 3,
    borderColor: colors.ink,
  },
  tickRow: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
  },
  tick: {
    width: 22,
    height: 22,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.overlay,
  },
  // 14pt in from the left and bottom, like every title on a photo.
  bottom: {
    padding: 14,
    gap: 2,
  },
  title: {
    fontWeight: '700',
    fontSize: type.photoTitle,
    lineHeight: lineHeight.photoTitle,
    color: colors.textOnDark,
  },
  count: {
    fontSize: type.label,
    color: colors.textOnPhotoMuted,
  },
});
