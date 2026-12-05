import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';

import { EditPanelSheet } from '@/components/edit-panel-sheet';
import { textFieldStyles } from '@/components/text-field-styles';
import { useCheckUsername } from '@/hooks/use-profiles';
import { colors, spacing } from '@/theme';

// Name is 1-40 characters. Username is 3-24 characters (a-z, 0-9, _, .),
// stored lowercase, and checked for availability ~0.5s after the user stops
// typing (and again when the panel closes and Edit profile saves it).

const USERNAME_PATTERN = /^[a-z0-9_.]{3,24}$/;
const CHECK_DELAY_MS = 500;

type AvailabilityState = 'idle' | 'checking' | 'available' | 'taken';

type EditNameUsernamePanelProps = {
  visible: boolean;
  onClose: () => void;
  name: string;
  username: string;
  onChange: (name: string, username: string) => void;
};

export function EditNameUsernamePanel({ visible, onClose, name, username, onChange }: EditNameUsernamePanelProps) {
  // The last answer we got back, and WHICH username it was about. Keeping the
  // name next to the answer is what stops a slow reply about an old username
  // being shown next to the new one: type "sam", then quickly "samantha", and
  // the answer for "sam" arrives last. Comparing the names makes that answer
  // obviously stale, so it's ignored.
  const [checked, setChecked] = useState<{ username: string; available: boolean } | null>(null);
  const checkUsername = useCheckUsername();

  const usernameFormatError =
    username.length > 0 && !USERNAME_PATTERN.test(username)
      ? 'Usernames are 3-24 characters: letters, numbers, _ and . only.'
      : null;

  // Worked out as it draws rather than kept in state, so it can never fall out
  // of step with what's in the box.
  let availability: AvailabilityState = 'idle';
  if (username && !usernameFormatError) {
    if (checked?.username === username) {
      availability = checked.available ? 'available' : 'taken';
    } else {
      availability = 'checking';
    }
  }

  // Ask the server a short while after the typing stops, so a name isn't
  // checked once per letter.
  useEffect(() => {
    if (!username || !USERNAME_PATTERN.test(username)) return;

    const timer = setTimeout(() => {
      // Your own current username counts as available.
      checkUsername(username)
        .then((available) => setChecked({ username, available }))
        // Couldn't ask. Say nothing rather than guess -- Save checks again.
        .catch(() => {});
    }, CHECK_DELAY_MS);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run only when the username text itself changes
  }, [username]);

  return (
    <EditPanelSheet visible={visible} title="Name & username" onClose={onClose}>
      <Text style={textFieldStyles.label}>Name</Text>
      <TextInput
        style={[textFieldStyles.field, name.trim().length === 0 && textFieldStyles.invalid]}
        value={name}
        onChangeText={(text) => onChange(text.slice(0, 40), username)}
        placeholder="Your name"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Name"
        maxLength={40}
      />
      {name.trim().length === 0 && <Text style={textFieldStyles.error}>Add your name</Text>}

      <Text style={[textFieldStyles.label, styles.secondLabel]}>Username</Text>
      <TextInput
        style={[textFieldStyles.field, (!!usernameFormatError || availability === 'taken') && textFieldStyles.invalid]}
        value={username}
        onChangeText={(text) => onChange(name, text.toLowerCase().slice(0, 24))}
        placeholder="username"
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Username"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={24}
      />

      {!!usernameFormatError && <Text style={textFieldStyles.error}>{usernameFormatError}</Text>}
      {!usernameFormatError && availability === 'checking' && <Text style={textFieldStyles.hint}>Checking…</Text>}
      {/* Ink, not green: the design has no green, and the tick says it's good news. */}
      {!usernameFormatError && availability === 'available' && (
        <Text style={[textFieldStyles.hint, styles.available]}>✓ @{username} is available</Text>
      )}
      {!usernameFormatError && availability === 'taken' && (
        <Text style={textFieldStyles.error}>@{username} is taken. Try another.</Text>
      )}
    </EditPanelSheet>
  );
}

const styles = StyleSheet.create({
  secondLabel: {
    marginTop: spacing.lg,
  },
  available: {
    color: colors.text,
  },
});
