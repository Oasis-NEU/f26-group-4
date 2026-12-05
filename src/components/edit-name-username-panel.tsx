import { useEffect, useRef, useState } from 'react';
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
  const [availability, setAvailability] = useState<AvailabilityState>('idle');
  const checkUsername = useCheckUsername();
  const checkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const usernameFormatError =
    username.length > 0 && !USERNAME_PATTERN.test(username)
      ? 'Usernames are 3-24 characters: letters, numbers, _ and . only.'
      : null;

  useEffect(() => {
    if (checkTimer.current) clearTimeout(checkTimer.current);

    if (!username || usernameFormatError) {
      checkTimer.current = setTimeout(() => setAvailability('idle'), 0);
      return () => {
        if (checkTimer.current) clearTimeout(checkTimer.current);
      };
    }

    const checkingTimer = setTimeout(() => setAvailability('checking'), 0);
    checkTimer.current = setTimeout(() => {
      // Your own current username counts as available.
      checkUsername(username).then((available) => {
        setAvailability(available ? 'available' : 'taken');
      });
    }, CHECK_DELAY_MS);

    return () => {
      clearTimeout(checkingTimer);
      if (checkTimer.current) clearTimeout(checkTimer.current);
    };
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
