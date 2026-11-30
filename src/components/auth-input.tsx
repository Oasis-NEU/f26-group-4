import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Icon } from '@/components/ui/icon';

// THEME CODE -- design system. See the note above the styles at the bottom.
import { colors, radius, spacing, type } from '@/theme';

// The props this component receives.
type AuthInputProps = {
  // the text shown above the input, like "Username".
  label: string;

  // The text inside the input.
  value: string;

  // Function called with the new text when someone types.
  onChangeText: (text: string) => void;

  // Optional: hides the text when this is a password field.
  isPassword?: boolean;
  error?: string;
  disabled?: boolean;
  appearance?: 'default' | 'outlined';
};

export function AuthInput({
  label,
  value,
  onChangeText,
  isPassword = false,
  error,
  disabled = false,
  appearance = 'default',
}: AuthInputProps) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <View style={[styles.inputRow, appearance === 'outlined' && styles.outlined, !!error && styles.invalidInput]}>
        <TextInput
          style={[styles.input, appearance === 'outlined' && styles.outlinedText]}
          accessibilityLabel={label}
          accessibilityHint={error}
          editable={!disabled}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={isPassword && !isPasswordVisible}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
          onSubmitEditing={Keyboard.dismiss}
          placeholderTextColor={colors.textMuted}
        />
        {isPassword && (
          <Pressable
            style={styles.visibilityButton}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={`${isPasswordVisible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            onPress={() => setIsPasswordVisible((visible) => !visible)}
          >
            <Icon name={isPasswordVisible ? 'eye' : 'eye-off'} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {!!error && (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// THEME CODE (design system) -- Ruby
//
// Colours, corner radius and spacing now come from src/theme.ts instead of
// being typed in here. These are LOOKS ONLY -- no logic changed, nothing moved,
// no props changed. Anything marked THEME CODE is safe to ignore while you work.
//
// To change a colour, change it in src/theme.ts so every screen updates, rather
// than putting a hex code back in here.
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  label: {
    fontWeight: '500',
    fontSize: type.body,
    marginBottom: 6,
    color: colors.text,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.fill,
    borderRadius: radius.round,
  },
  outlined: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, minHeight: 46 },
  outlinedText: { backgroundColor: 'transparent' },
  invalidInput: {
    borderBottomWidth: 2,
    borderBottomColor: colors.roseText,
  },
  error: {
    color: colors.roseText,
    fontSize: type.small,
    marginTop: spacing.xs,
  },
  visibilityButton: {
    minWidth: 44,
    minHeight: 44,
    marginRight: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minWidth: 0,
    // The grey fill replaces the old border. Nothing in this design system is
    // outlined -- things separate by being a different colour.
    backgroundColor: colors.fill,
    borderRadius: radius.round,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: type.body,
    color: colors.text,
  },
});