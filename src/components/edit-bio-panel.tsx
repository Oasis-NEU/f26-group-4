import { StyleSheet, Text, TextInput, View } from 'react-native';

import { EditPanelSheet } from '@/components/edit-panel-sheet';
import { textFieldStyles } from '@/components/text-field-styles';
import { colors, spacing, type } from '@/theme';

const MAX_LENGTH = 150;

type EditBioPanelProps = {
  visible: boolean;
  onClose: () => void;
  bio: string;
  onChange: (bio: string) => void;
};

// The bio box is a white field with a hairline like every other text box,
// with rounded-card corners because it holds a paragraph.
export function EditBioPanel({ visible, onClose, bio, onChange }: EditBioPanelProps) {
  return (
    <EditPanelSheet visible={visible} title="Bio" onClose={onClose}>
      <Text style={styles.prompt}>What should people know about how you travel?</Text>
      <TextInput
        style={[textFieldStyles.field, textFieldStyles.multiline]}
        value={bio}
        onChangeText={(text) => onChange(text.slice(0, MAX_LENGTH))}
        placeholder="Tell people about your travel style..."
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Bio"
        multiline
        maxLength={MAX_LENGTH}
      />
      <View style={styles.counterRow}>
        <Text style={styles.counter}>
          {bio.length}/{MAX_LENGTH}
        </Text>
      </View>
    </EditPanelSheet>
  );
}

const styles = StyleSheet.create({
  prompt: {
    fontSize: type.body,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  counterRow: {
    alignItems: 'flex-end',
    marginTop: spacing.xs,
  },
  counter: {
    fontSize: type.small,
    color: colors.textMuted,
  },
});
