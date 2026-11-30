import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, CornerRating, Icon } from '@/components/ui';
import { borderWidth, colors, radius, spacing, type } from '@/theme';
import type { Place } from '@/types/place';
import { getCountryFlag } from '@/utils/country-flags';

// The popup card on the Map: a place row (docs/design/components.md#place-row) on a white
// surface with radius 22 (docs/design/screens.md, Map). A thumbnail with the rating in its
// corner, the name, "🇫🇷 City, Country", and a "View details" link. It also works as a plain
// row in the Map's fallback list.
// It doesn't navigate itself; the screen passes in what to do.

type MapPlacePreviewProps = {
  place: Place;
  onViewDetails: () => void;
  onClose?: () => void; // shows the ✕ when given
};

export function MapPlacePreview({ place, onViewDetails, onClose }: MapPlacePreviewProps) {
  const flag = getCountryFlag(place.country);
  const location = [place.city, place.country].filter(Boolean).join(', ');

  return (
    // Tapping anywhere on the row opens the place; the ✕ takes its own tap.
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={onViewDetails}
      accessibilityRole="button"
      accessibilityLabel={`${place.name}, ${location}. View details`}
    >
      <View style={styles.thumbnailArea}>
        <Image source={{ uri: place.coverImage }} style={styles.thumbnail} contentFit="cover" />
        <CornerRating rating={place.averageRating} />
      </View>

      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {place.name}
        </Text>
        <Text style={styles.location} numberOfLines={1}>
          {flag ? `${flag} ` : ''}
          {location}
        </Text>
        <View style={styles.link}>
          <Button label="View details" variant="link" onPress={onViewDetails} />
        </View>
      </View>

      {onClose && (
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} style={styles.close}>
          <Icon name="close" size={20} color={colors.textMuted} />
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // White on the map or on the canvas. The hairline keeps it separate from a pale map
  // without a shadow.
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.photoCard,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
    backgroundColor: colors.card,
  },
  pressed: {
    opacity: 0.7,
  },
  thumbnailArea: {
    position: 'relative',
  },
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: radius.image,
    backgroundColor: colors.fill,
  },
  // flex: 1 so a long name stops with an ellipsis before the ✕.
  text: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: type.heading,
    fontWeight: '700',
    color: colors.text,
  },
  location: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  link: {
    marginTop: spacing.xs,
  },
  close: {
    alignSelf: 'flex-start',
  },
});
