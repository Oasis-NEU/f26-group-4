import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { LargeTitleHeader } from '@/components/large-title-header';
import { FilterPill, KeyboardSafeView, SearchField } from '@/components/ui';
import { useFollowerIds } from '@/hooks/use-follows';
import { useProfilesByIds } from '@/hooks/use-profiles';
import { useUserId } from '@/hooks/use-session';
import { useSettings, useToggleCloseFriend } from '@/hooks/use-settings';
import { colors, spacing, type } from '@/theme';
import type { Profile } from '@/types/profile';

// Your followers, each with a pill to put them on your close friends list:
// white "+ Add" when they're not on it, black "✓ Close friend" when they are
// (the filter pill's off and on). The title, note and search scroll with the
// list, as the list's header.

const NO_IDS: string[] = [];
const NO_PROFILES: Profile[] = [];

export default function CloseFriendsScreen() {
  const userId = useUserId();
  const followerIds = useFollowerIds(userId);
  const followers = useProfilesByIds(followerIds.data ?? NO_IDS);
  const settings = useSettings();
  // Adding or removing shows straight away and flips back if saving fails.
  const toggleCloseFriend = useToggleCloseFriend();
  const [query, setQuery] = useState('');

  const closeFriendIds = settings.data?.closeFriendIds ?? NO_IDS;
  // Same as Blocked accounts: no "No followers" while the list is still on its way.
  const isLoading = followerIds.isPending || followers.isPending || followers.isPlaceholderData;

  function toggle(friendId: string) {
    toggleCloseFriend.mutate({ friendId, add: !closeFriendIds.includes(friendId) });
  }

  const visibleFollowers = (followers.data ?? NO_PROFILES).filter((follower) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return follower.name.toLowerCase().includes(q) || follower.username.toLowerCase().includes(q);
  });

  return (
    <KeyboardSafeView>
      <SafeAreaView edges={['top']} style={styles.screen}>
        <FlatList
          data={visibleFollowers}
          keyExtractor={(follower) => follower.id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={styles.header}>
              <LargeTitleHeader title="Close friends" fallbackHref="/settings" />
              <Text style={styles.note}>Nobody else can see this list, not even the people on it.</Text>
              <SearchField value={query} onChangeText={setQuery} placeholder="Search your followers" />
            </View>
          }
          ListEmptyComponent={
            isLoading ? undefined : (
              <Text style={styles.empty}>
                {query.trim() ? `No followers match "${query.trim()}".` : 'No followers yet.'}
              </Text>
            )
          }
          renderItem={({ item }) => {
            const isCloseFriend = closeFriendIds.includes(item.id);
            return (
              <View style={styles.row}>
                <Avatar name={item.name} username={item.username} uri={item.profilePicture} userId={item.id} avatarHue={item.avatarHue} size={44} />
                <View style={styles.rowText}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.username} numberOfLines={1}>
                    @{item.username}
                  </Text>
                </View>
                <FilterPill
                  label={isCloseFriend ? '✓ Close friend' : '+ Add'}
                  surface
                  selected={isCloseFriend}
                  onPress={() => toggle(item.id)}
                />
              </View>
            );
          }}
        />
      </SafeAreaView>
    </KeyboardSafeView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  list: {
    paddingHorizontal: spacing.page,
    paddingBottom: spacing.section,
  },
  header: {
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  note: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  empty: {
    fontSize: type.body,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  // No lines between people: 12pt above and below each row keeps them apart.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowText: {
    flex: 1,
  },
  name: {
    fontSize: type.body,
    fontWeight: '700',
    color: colors.text,
  },
  username: {
    fontSize: type.label,
    color: colors.textMuted,
  },
});
