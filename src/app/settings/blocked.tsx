import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { LargeTitleHeader } from '@/components/large-title-header';
import { Button } from '@/components/ui';
import { useProfilesByIds } from '@/hooks/use-profiles';
import { useSettings, useUnblockUser } from '@/hooks/use-settings';
import { colors, spacing, type } from '@/theme';
import type { Profile } from '@/types/profile';

const NO_IDS: string[] = [];
const NO_PROFILES: Profile[] = [];

export default function BlockedScreen() {
  const settings = useSettings();
  const blockedIds = settings.data?.blockedIds ?? NO_IDS;
  const profiles = useProfilesByIds(blockedIds);
  const unblock = useUnblockUser();

  // Unblocking takes someone out of blockedIds straight away, so they drop off
  // here before the list reloads.
  const blocked = (profiles.data ?? NO_PROFILES).filter((profile) => blockedIds.includes(profile.id));
  const isLoading = settings.isPending || profiles.isPending || profiles.isPlaceholderData;

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <FlatList
        data={blocked}
        keyExtractor={(profile) => profile.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <LargeTitleHeader title="Blocked accounts" fallbackHref="/settings" />
          </View>
        }
        ListEmptyComponent={isLoading ? undefined : <Text style={styles.empty}>You haven&apos;t blocked anyone.</Text>}
        renderItem={({ item }) => (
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
            <Button label="Unblock" variant="secondary" onPress={() => unblock.mutate(item.id)} />
          </View>
        )}
      />
    </SafeAreaView>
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
    marginBottom: spacing.md,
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
