import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AvatarStack, type StackPerson } from '@/components/ui/avatar-stack';
import { colors, gradients, radius, spacing, type } from '@/theme';

// A collection shown as a gradient tile: "🏔️ Mountains in Italy".
//
// The gradient is a WASH over white, not a solid colour -- that's why the
// colours in theme.ts have an alpha on them. It runs left to right so the
// photo on the right sits on the pale end and stays readable.
//
// Type sizes here are deliberately the opposite of what you'd expect: the
// title is the LIGHTER weight and the details line underneath is heavier and
// bigger than a caption normally would be. It stops a list of tiles shouting.
//
//   <CollectionTile name="Mountains in Italy" details="6 places · Dolomites" index={0} />
//
// THE STAMP. A full-size tile wears a little round passport stamp, tilted and
// sitting to the LEFT of the photo with its edge just overlapping it: the
// country's flag with its name under it in tiny spaced capitals, inside a
// dashed pink ring. It's decoration, not
// a button -- it's the one thing on the tile that says "travel" rather than
// "folder". A collection spanning several countries has no flag to show, so it
// gets a plane instead. `compact` tiles skip it; there isn't the room.
//
// `compact` is a shorter version of the same tile (less height, a smaller
// photo, smaller type) -- for a screen with its own reason to show many
// collections at once without the list turning into a wall of full-size
// tiles (e.g. Profile, once someone's made more than a handful).

type CollectionTileProps = {
  name: string;
  details: string;
  index?: number; // which gradient to use -- see below
  emoji?: string;
  // The word inside the stamp, under the flag -- the country, normally. Without
  // one the stamp just shows the flag.
  stampCaption?: string;
  // The friends this collection is shared with, shown as a row of faces in the
  // bottom-left. Empty or missing means nobody, and nothing is drawn.
  members?: StackPerson[];
  image?: string;
  compact?: boolean;
  onPress?: () => void;
};

// What the stamp shows when the collection isn't about one country.
const STAMP_FALLBACK_EMOJI = '✈️';

// The stamp is a circle, so one number is its width AND its height.
const STAMP_SIZE = 66;
// How far the photo's left edge is from the tile's right edge: the photo's own
// width, plus the padding to the right of it.
const STAMP_PHOTO_EDGE = 108 + spacing.lg;
// How far the stamp reaches onto the photo. Most of it sits on the tile's own
// gradient and just its edge catches the picture, the way a sticker would.
// Bigger moves it right, onto the photo; 0 has it touching the photo's edge.
const STAMP_OVERLAP = 16;

export function CollectionTile({
  name,
  details,
  index = 0,
  emoji,
  stampCaption,
  members = [],
  image,
  compact = false,
  onPress,
}: CollectionTileProps) {
  // There are three gradients. `%` wraps back round to the start, so a list of
  // five tiles goes 1, 2, 3, 1, 2 instead of running out.
  const gradient = gradients[index % gradients.length];

  // The stamp takes the flag, so the title doesn't also carry it. Compact tiles
  // have no stamp, so there the emoji stays where it was.
  const showStamp = !compact;
  const titleEmoji = showStamp ? undefined : emoji;

  return (
    <Pressable onPress={onPress}>
      <LinearGradient
        colors={[gradient[0], gradient[1]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }} // left to right. {x:1,y:1} would make it diagonal.
        style={[styles.tile, compact && styles.tileCompact]}
      >
        <View style={styles.text}>
          <Text style={[styles.name, compact && styles.nameCompact]} numberOfLines={compact ? 1 : undefined}>
            {titleEmoji !== undefined ? titleEmoji + ' ' : ''}
            {name}
          </Text>
          <Text style={[styles.details, compact && styles.detailsCompact]} numberOfLines={compact ? 1 : undefined}>
            {details}
          </Text>

          {/* Who else is on this collection. Under the count, so the tile
              reads name, then size, then who. */}
          {members.length > 0 && (
            <View style={styles.members}>
              <AvatarStack people={members} size={compact ? 20 : 26} />
            </View>
          )}
        </View>

        {image !== undefined && (
          <Image source={{ uri: image }} style={[styles.image, compact && styles.imageCompact]} contentFit="cover" />
        )}

        {/* Decoration only: the name and the count already say everything this
            does, so a screen reader is told to skip it. */}
        {showStamp && (
          <View
            style={styles.stamp}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Text style={styles.stampEmoji}>{emoji ?? STAMP_FALLBACK_EMOJI}</Text>
            {stampCaption !== undefined && (
              <Text style={styles.stampCaption} numberOfLines={2}>
                {stampCaption.toUpperCase()}
              </Text>
            )}
          </View>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 152,
    borderRadius: radius.collection,
    padding: spacing.lg,
    overflow: 'hidden',
  },
  tileCompact: {
    gap: spacing.sm,
    minHeight: 72,
    padding: spacing.sm,
  },
  text: {
    flex: 1, // takes the leftover space so the photo keeps its size
    gap: 6,
  },
  name: {
    fontWeight: '500',
    fontSize: 21,
    lineHeight: 26,
    color: colors.text,
  },
  nameCompact: {
    fontSize: type.body,
    lineHeight: 20,
  },
  details: {
    fontWeight: '600',
    fontSize: type.label,
    lineHeight: 18,
    color: colors.text,
  },
  detailsCompact: {
    fontSize: type.tiny,
    lineHeight: 14,
  },
  // Square rather than a tall strip, so it reads as a photo stuck on the tile.
  image: {
    width: 108,
    height: 108,
    borderRadius: radius.card,
  },
  imageCompact: {
    width: 56,
    height: 56,
    borderRadius: radius.image,
  },
  // The passport stamp: a tilted dashed ring, sitting half over the left edge
  // of the photo. Faded back a little so it reads as ink on the tile rather
  // than another thing to tap.
  //
  // It's placed from the RIGHT, because that's the edge the photo is against:
  // the photo's left edge is STAMP_PHOTO_EDGE from the tile's right, and the
  // stamp's own right edge reaches STAMP_OVERLAP past it. A bigger `right`
  // means further left, which is why the overlap is subtracted.
  stamp: {
    position: 'absolute',
    top: spacing.md,
    right: STAMP_PHOTO_EDGE - STAMP_OVERLAP,
    width: STAMP_SIZE,
    height: STAMP_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    paddingHorizontal: 5,
    // A circle: half its own width, which is what makes any square round.
    borderRadius: STAMP_SIZE / 2,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.rose,
    backgroundColor: colors.stampFill,
    opacity: 0.78,
    transform: [{ rotate: '-8deg' }],
  },
  members: {
    marginTop: spacing.xs,
  },
  stampEmoji: {
    fontSize: 20,
    lineHeight: 24,
  },
  stampCaption: {
    fontWeight: '700',
    fontSize: 7,
    lineHeight: 8,
    letterSpacing: 0.5,
    textAlign: 'center',
    color: colors.text,
  },
});
