import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

import { Avatar } from '@/components/avatar';
import { EditPanelSheet } from '@/components/edit-panel-sheet';
import { Button } from '@/components/ui';
import { colors, radius, spacing, type } from '@/theme';

// Profile photo panel: take a photo, choose from the library, or remove the
// current one. When there's no photo, an "Initials color" row appears,
// collapsed by default -- tapping "Change" expands 8 presets + a hue strip
// and swaps the helper line for a "Done" link, matching the plan.
//
// Taking and choosing are the pale secondary buttons, full width; removing is
// quieter pink-red words under them, so it's harder to hit by accident.
//
// NOTE: no slider library is installed, so "slide for any color" is a plain
// touch-and-drag strip (View responder events, no new dependency) instead of
// a native Slider component.

const PRESET_HUES = [0, 45, 90, 135, 180, 225, 270, 315];

type EditPhotoPanelProps = {
  visible: boolean;
  onClose: () => void;
  name: string;
  username: string;
  userId: string;
  photoUrl?: string;
  avatarHue?: number;
  onChangePhoto: (uri: string | undefined) => void; // undefined = removed
  onChangeHue: (hue: number | undefined) => void; // undefined = back to the userId-derived default
};

function hueFromTouch(event: GestureResponderEvent, width: number): number {
  const x = Math.max(0, Math.min(event.nativeEvent.locationX, width));
  return Math.round((x / width) * 359);
}

export function EditPhotoPanel({
  visible,
  onClose,
  name,
  username,
  userId,
  photoUrl,
  avatarHue,
  onChangePhoto,
  onChangeHue,
}: EditPhotoPanelProps) {
  const [message, setMessage] = useState('');
  const [isColorExpanded, setIsColorExpanded] = useState(false);
  const [sliderWidth, setSliderWidth] = useState(0);

  // Closing the panel clears the warning line and folds the colour picker back
  // up. Without this, "Please allow camera access" was still sitting there the
  // next time the panel opened, long after it stopped being true.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (!visible) {
      setMessage('');
      setIsColorExpanded(false);
    }
  }

  async function takePhoto() {
    setMessage('');
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setMessage('Please allow camera access to take a photo.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1] });
    if (!result.canceled) onChangePhoto(result.assets[0].uri);
  }

  async function chooseFromLibrary() {
    setMessage('');
    if (Platform.OS === 'ios') {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setMessage('Please allow photo library access to choose a photo.');
        return;
      }
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled) onChangePhoto(result.assets[0].uri);
  }

  function removePhoto() {
    onChangePhoto(undefined);
    setIsColorExpanded(false); // panel stays open, color picker starts collapsed again
  }

  function handleSliderTouch(event: GestureResponderEvent) {
    if (sliderWidth === 0) return;
    onChangeHue(hueFromTouch(event, sliderWidth));
  }

  return (
    <EditPanelSheet visible={visible} title="Profile photo" onClose={onClose}>
      <View style={styles.previewRow}>
        <Avatar name={name} username={username} uri={photoUrl} userId={userId} avatarHue={avatarHue} size={84} />
      </View>

      <View style={styles.options}>
        <Button label="Take a photo" variant="secondary" size="large" align="stretch" onPress={takePhoto} />
        <Button label="Choose from library" variant="secondary" size="large" align="stretch" onPress={chooseFromLibrary} />
        {!!photoUrl && (
          <Pressable style={styles.removeButton} onPress={removePhoto} accessibilityRole="button">
            <Text style={styles.removeLabel}>Remove photo</Text>
          </Pressable>
        )}
      </View>

      {!!message && <Text style={styles.message}>{message}</Text>}

      {!photoUrl && (
        <View style={styles.colorSection}>
          <View style={styles.colorSummaryRow}>
            <Avatar name={name} username={username} userId={userId} avatarHue={avatarHue} size={32} />
            <Text style={styles.colorSummaryLabel}>Initials color</Text>
            <Button
              label={isColorExpanded ? 'Done' : 'Change'}
              variant="link"
              onPress={() => setIsColorExpanded((current) => !current)}
            />
          </View>

          {isColorExpanded ? (
            <View style={styles.colorExpanded}>
              <View style={styles.presetRow}>
                {PRESET_HUES.map((hue) => (
                  <Pressable
                    key={hue}
                    onPress={() => onChangeHue(hue)}
                    accessibilityRole="button"
                    accessibilityLabel={`Color ${hue}`}
                    accessibilityState={{ selected: avatarHue === hue }}
                    hitSlop={spacing.sm}
                    style={[
                      styles.preset,
                      { backgroundColor: `hsl(${hue}, 55%, 86%)` },
                      avatarHue === hue && styles.presetSelected,
                    ]}
                  />
                ))}
              </View>

              <Text style={styles.sliderLabel}>Or slide for any color</Text>
              <View
                style={styles.sliderTrack}
                onLayout={(event) => setSliderWidth(event.nativeEvent.layout.width)}
                onStartShouldSetResponder={() => true}
                onMoveShouldSetResponder={() => true}
                onResponderGrant={handleSliderTouch}
                onResponderMove={handleSliderTouch}
              >
                {Array.from({ length: 36 }, (_, i) => i * 10).map((hue) => (
                  <View key={hue} style={[styles.sliderSegment, { backgroundColor: `hsl(${hue}, 55%, 70%)` }]} />
                ))}
              </View>
            </View>
          ) : (
            <Text style={styles.helperText}>Add a photo so friends can recognize you.</Text>
          )}
        </View>
      )}
    </EditPanelSheet>
  );
}

const styles = StyleSheet.create({
  previewRow: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  options: {
    gap: spacing.sm,
  },
  removeButton: {
    alignSelf: 'center',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  // There's no red in the design system; this is the darkened pink AuthInput
  // already uses for errors.
  removeLabel: {
    fontSize: type.body,
    fontWeight: '600',
    color: colors.roseText,
  },
  message: {
    marginTop: spacing.sm,
    fontSize: type.label,
    color: colors.roseText,
  },
  // The initials colour picker, on a white card of its own.
  colorSection: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.photoCard,
    backgroundColor: colors.card,
  },
  colorSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  colorSummaryLabel: {
    flex: 1,
    fontSize: type.body,
    fontWeight: '600',
    color: colors.text,
  },
  helperText: {
    marginTop: spacing.sm,
    fontSize: type.label,
    color: colors.textMuted,
  },
  colorExpanded: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  // These circles show the avatar's own colours, which come from a hue per
  // person (avatar.tsx) -- there are no theme tokens for them.
  preset: {
    width: 28,
    height: 28,
    borderRadius: radius.round,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  presetSelected: {
    borderColor: colors.ink,
  },
  sliderLabel: {
    fontSize: type.small,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  sliderTrack: {
    flexDirection: 'row',
    height: 24,
    borderRadius: radius.round,
    overflow: 'hidden',
  },
  sliderSegment: {
    flex: 1,
  },
});
