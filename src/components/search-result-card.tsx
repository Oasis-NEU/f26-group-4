import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { colors, spacing, type } from '@/theme';
import type { SearchResult } from '@/types/search-result';

// One row in the search results list. A SearchResult is EITHER a profile
// or a place (see the `kind` field in src/types/search-result.ts), so this
// component checks `result.kind` and renders the matching card.

type SearchResultCardProps = {
  result: SearchResult;
  onPress?: () => void;
};

export function SearchResultCard({ result, onPress }: SearchResultCardProps) {
  if (result.kind === 'profile') {
    const profile = result.data;
    return (
      <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
        {/* Their photo, or their initials until it loads (or if they have none). */}
        <Avatar
          name={profile.name}
          username={profile.username}
          uri={profile.profilePicture}
          userId={profile.userId}
          avatarHue={profile.avatarHue}
          size={48}
        />
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={1}>
            {profile.name}
          </Text>
          <Text style={styles.username} numberOfLines={1}>
            @{profile.username}
          </Text>
          {/* TODO: show profile.currentCountry as a flag emoji once we know how */}
        </View>
      </Pressable>
    );
  }

  // result.kind === 'place'
  const place = result.data;
  return (
    <Pressable style={styles.row} onPress={onPress}>
      {place.media[0] && <Image source={{ uri: place.media[0] }} style={styles.avatar} />}
      <View>
        <Text style={styles.title}>{place.placeName}</Text>
        <Text>{place.address}</Text>
        <Text>{place.rating} ★</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  // flex: 1 lets a long name stop at the edge instead of running off it.
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontWeight: 'bold',
    fontSize: type.heading,
    color: colors.text,
  },
  username: {
    fontSize: type.label,
    color: colors.textMuted,
  },
});
