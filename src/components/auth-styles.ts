import { StyleSheet } from 'react-native';
import { colors, spacing, type } from '@/theme';
export const authStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  container: { flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center', padding: spacing.xl, paddingBottom: spacing.xl * 2 },
  title: { fontSize: type.screenTitle, fontWeight: '800', letterSpacing: -0.6, color: colors.text, marginTop: spacing.lg, marginBottom: spacing.xl },
  description: { fontSize: type.body, lineHeight: 22, color: colors.textMuted, marginBottom: spacing.xl },
  message: { marginTop: spacing.lg, fontSize: type.body, lineHeight: 22, color: colors.text },
  link: { marginTop: spacing.lg, minHeight: 44, paddingVertical: spacing.md, color: colors.link, fontSize: type.body, textDecorationLine: 'underline' },
});
