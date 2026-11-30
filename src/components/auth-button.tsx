import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius, spacing, type } from '@/theme';

type Props = { title: string; onPress: () => void; disabled?: boolean; secondary?: boolean };
export function AuthButton({ title, onPress, disabled = false, secondary = false }: Props) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, secondary && styles.secondary, disabled && styles.disabled, pressed && !disabled && styles.pressed]}>
      <Text style={[styles.label, secondary && styles.secondaryLabel]}>{title}</Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  button: { minHeight: 48, borderRadius: radius.round, backgroundColor: colors.ink, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, alignItems: 'center', justifyContent: 'center' },
  secondary: { backgroundColor: colors.secondaryFill },
  label: { color: colors.textOnDark, fontSize: type.body, fontWeight: '600', textAlign: 'center' },
  secondaryLabel: { color: colors.secondaryText },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
});
