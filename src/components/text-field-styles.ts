import { StyleSheet } from 'react-native';

import { borderWidth, colors, lineHeight, radius, spacing, type } from '@/theme';

// How a text box looks on the Edit profile panels: like the search field
// (docs/design/components.md#search-field) -- white, a hairline around it,
// 46pt tall and fully round -- so typing looks the same everywhere. A box
// that takes several lines uses the card radius instead, because a pill can't
// hold a paragraph (docs/design/screens.md, "Upload").
//
// Shared styles rather than a component, the same way auth-styles.ts does it
// for the log-in screens: each panel's TextInput keeps its own props.
//
//   <Text style={textFieldStyles.label}>Name</Text>
//   <TextInput style={textFieldStyles.field} placeholderTextColor={colors.textMuted} ... />
//   <TextInput style={[textFieldStyles.field, textFieldStyles.multiline]} multiline ... />

export const textFieldStyles = StyleSheet.create({
  label: {
    fontSize: type.label,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  field: {
    minHeight: 46,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.card,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
    borderRadius: radius.round,
    fontSize: type.body,
    color: colors.text,
  },
  multiline: {
    minHeight: 120,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderRadius: radius.photoCard,
    lineHeight: lineHeight.body,
    textAlignVertical: 'top',
  },
  // There's no red in the design system; this is the darkened pink AuthInput
  // already uses for errors.
  invalid: {
    borderColor: colors.roseText,
  },
  error: {
    marginTop: spacing.xs,
    fontSize: type.label,
    color: colors.roseText,
  },
  hint: {
    marginTop: spacing.xs,
    fontSize: type.label,
    color: colors.textMuted,
  },
});
