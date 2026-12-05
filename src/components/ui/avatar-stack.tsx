import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { borderWidth, colors } from '@/theme';

// A few faces overlapping each other in a row: the friends a collection is
// shared with.
//
//   <AvatarStack people={members} />
//
// Each face has a ring of the page colour around it, which is what stops the
// overlap turning into a blob. The negative margin is what makes them overlap:
// every face after the first is pulled back over the one before it.
//
// More than `max` people and the rest are left off, because four faces on a
// tile is already as much as you can tell apart at this size.

export type StackPerson = {
  id: string;
  name: string;
  username: string;
  profilePicture?: string;
  avatarHue?: number;
};

type AvatarStackProps = {
  people: StackPerson[];
  size?: number;
  max?: number;
};

export function AvatarStack({ people, size = 26, max = 4 }: AvatarStackProps) {
  const shown = people.slice(0, max);

  if (shown.length === 0) {
    return null;
  }

  return (
    <View style={styles.row}>
      {shown.map((person, index) => (
        <View
          key={person.id}
          style={[
            styles.ring,
            { borderRadius: size / 2 },
            // The first one sits where it is; the rest slide left over it.
            index > 0 && { marginLeft: -size / 3 },
          ]}
        >
          <Avatar
            name={person.name}
            username={person.username}
            uri={person.profilePicture}
            userId={person.id}
            avatarHue={person.avatarHue}
            size={size}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ring: {
    borderWidth: borderWidth.avatarRing,
    borderColor: colors.card,
    // Clips the round photo inside the round ring.
    overflow: 'hidden',
  },
});
