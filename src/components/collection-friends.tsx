import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { AvatarStack, Icon, SectionHeading } from '@/components/ui';
import {
  useAddCollectionMember,
  useCollectionMemberIds,
  useRemoveCollectionMember,
} from '@/hooks/use-collections';
import { useFollowingIds } from '@/hooks/use-follows';
import { useProfilesByIds } from '@/hooks/use-profiles';
import { useUserId } from '@/hooks/use-session';
import { colors, radius, spacing, type } from '@/theme';
import type { Collection } from '@/types/collection';

// "Shared with" on a collection's own page: the friends who can see it, and a
// way to add another.
//
// WHO SEES WHAT. Only the owner gets the Add button and the x's -- everyone
// else just sees the faces. That matches the database: row level security only
// lets the owner add or remove members, so showing anyone else those buttons
// would be showing them something that can't work.
//
// WHO CAN BE ADDED. People you follow, and only them. Searching everyone would
// mean a stranger's collection could land in your list without you agreeing to
// anything.
//
// A member can look, not touch: adding and removing PLACES is still the
// owner's. See supabase/migrations/20261205011203_collection_members.sql.

type CollectionFriendsProps = {
  collection: Collection;
};

export function CollectionFriends({ collection }: CollectionFriendsProps) {
  const userId = useUserId();
  const memberIds = useCollectionMemberIds(collection.id).data ?? [];
  const members = useProfilesByIds(memberIds).data ?? [];

  const followingIds = useFollowingIds(userId).data ?? [];
  const following = useProfilesByIds(followingIds).data ?? [];

  const addMember = useAddCollectionMember();
  const removeMember = useRemoveCollectionMember();

  // The list of people to add only appears once you tap Add, so the page isn't
  // a wall of names you didn't ask for.
  const [isPicking, setIsPicking] = useState(false);

  const isOwner = collection.ownerId !== undefined && collection.ownerId === userId;

  // People you follow who aren't on it yet.
  const canAdd = following.filter((person) => !memberIds.includes(person.id));

  // Nothing to show and nothing to do: don't draw an empty section.
  if (!isOwner && members.length === 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <SectionHeading>Shared with</SectionHeading>

        {isOwner && (
          <Pressable
            onPress={() => setIsPicking((picking) => !picking)}
            accessibilityRole="button"
            accessibilityState={{ expanded: isPicking }}
            accessibilityLabel={isPicking ? 'Close the friend list' : 'Add a friend'}
            style={styles.addPill}
          >
            <Icon name={isPicking ? 'close' : 'add'} size={16} color={colors.secondaryText} />
            <Text style={styles.addPillText}>{isPicking ? 'Done' : 'Add'}</Text>
          </Pressable>
        )}
      </View>

      {members.length === 0 ? (
        <Text style={styles.quiet}>Just you so far.</Text>
      ) : (
        <View style={styles.members}>
          <AvatarStack people={members} size={30} />
          <Text style={styles.quiet} numberOfLines={1}>
            {members.map((person) => person.name).join(', ')}
          </Text>
        </View>
      )}

      {/* The owner's list: tap a name to put them on, tap the x to take them
          off. Both lists are here so one tap undoes the other. */}
      {isPicking && (
        <View style={styles.picker}>
          {members.map((person) => (
            <Pressable
              key={person.id}
              onPress={() => removeMember.mutate({ collectionId: collection.id, userId: person.id })}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${person.name} from ${collection.name}`}
              style={({ pressed }) => [styles.person, pressed && styles.pressed]}
            >
              <Avatar
                name={person.name}
                username={person.username}
                uri={person.profilePicture}
                userId={person.id}
                avatarHue={person.avatarHue}
                size={36}
              />
              <Text style={styles.personName} numberOfLines={1}>
                {person.name}
              </Text>
              <Icon name="close" size={18} color={colors.textMuted} />
            </Pressable>
          ))}

          {canAdd.map((person) => (
            <Pressable
              key={person.id}
              onPress={() => addMember.mutate({ collectionId: collection.id, userId: person.id })}
              accessibilityRole="button"
              accessibilityLabel={`Add ${person.name} to ${collection.name}`}
              style={({ pressed }) => [styles.person, pressed && styles.pressed]}
            >
              <Avatar
                name={person.name}
                username={person.username}
                uri={person.profilePicture}
                userId={person.id}
                avatarHue={person.avatarHue}
                size={36}
              />
              <Text style={styles.personName} numberOfLines={1}>
                {person.name}
              </Text>
              <Icon name="add" size={18} color={colors.secondaryText} />
            </Pressable>
          ))}

          {members.length === 0 && canAdd.length === 0 && (
            <Text style={styles.quiet}>Follow someone first, then you can share this with them.</Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  // The same shape and colours as the secondary button, like the + New pill on
  // the Saved page.
  addPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 36,
    backgroundColor: colors.secondaryFill,
    borderRadius: radius.round,
    paddingHorizontal: spacing.md,
  },
  addPillText: {
    fontWeight: '600',
    fontSize: type.label,
    color: colors.secondaryText,
  },
  members: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  quiet: {
    flex: 1,
    fontSize: type.label,
    color: colors.textMuted,
  },
  picker: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 44,
  },
  // flex: 1 so a long name stops before the icon instead of pushing it off.
  personName: {
    flex: 1,
    fontSize: type.body,
    color: colors.text,
  },
  pressed: {
    opacity: 0.7,
  },
});
