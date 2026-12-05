import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { EditPanelSheet } from '@/components/edit-panel-sheet';
import { Button, Icon } from '@/components/ui';
import { useDestinationPhotos } from '@/hooks/use-cities';
import { borderWidth, colors, radius, spacing, type } from '@/theme';

// Cover photo panel: Auto (default), Dream trip, My own, or No cover. "My
// own" uploads through expo-image-picker, same approach as
// upload-media-picker.tsx. "Dream trip" shows your dream trip city's three
// photos (our own saved copies, via the destination-photo Edge Function, so
// they never expire) and lets you pick one -- which becomes a 'custom' cover,
// same as "My own". The one your banner is using is outlined in black.
// Both save as the exact same cover_mode, so `coverIsDreamTrip` (a real
// column, Profile.coverIsDreamTrip) is the only way to know which option to
// light up, and the only way edit-profile.tsx knows to send you back here
// when the dream trip city changes.
//
// Each option is a white card with a hairline; the one that's picked turns
// black, the way a selected filter pill does (docs/design/README.md, rule 2).
// NOTE: whether users can upload their own cover is still an open question
// per the plan -- this builds the option so it's ready, but check with the
// group before it ships for real.

type CoverMode = 'auto' | 'custom' | 'none';

type EditCoverPanelProps = {
  visible: boolean;
  onClose: () => void;
  coverMode: CoverMode;
  coverImage?: string;
  coverIsDreamTrip: boolean;
  dreamTripCityId?: string;
  dreamTripCityName?: string;
  onChange: (mode: CoverMode, image?: string, isDreamTrip?: boolean) => void;
};

const OPTIONS: { mode: CoverMode | 'dreamTrip'; label: string; description: string }[] = [
  { mode: 'auto', label: 'Auto', description: 'The city you’re in now' },
  { mode: 'dreamTrip', label: 'Dream trip', description: 'A real photo of your dream trip city' },
  { mode: 'custom', label: 'My own', description: 'Upload a photo' },
  { mode: 'none', label: 'No cover', description: 'No banner at the top of your profile' },
];

export function EditCoverPanel({
  visible,
  onClose,
  coverMode,
  coverImage,
  coverIsDreamTrip,
  dreamTripCityId,
  dreamTripCityName,
  onChange,
}: EditCoverPanelProps) {
  const [message, setMessage] = useState('');
  const [isDreamTripOpen, setIsDreamTripOpen] = useState(false);
  const photos = useDestinationPhotos(dreamTripCityId, isDreamTripOpen);

  // Closing the panel clears the warning line and folds the dream trip photos
  // back up, so it opens the same way every time instead of part-way through
  // whatever was happening last time.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (!visible) {
      setMessage('');
      setIsDreamTripOpen(false);
    }
  }

  async function pickImage() {
    setMessage('');
    try {
      if (Platform.OS === 'ios') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          setMessage('Please allow photo library access to choose a cover.');
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [3, 1],
      });

      if (result.canceled) return;
      onChange('custom', result.assets[0].uri, false);
    } catch {
      setMessage('Could not open the photo picker. Please try again.');
    }
  }

  function pressOption(mode: CoverMode | 'dreamTrip') {
    setMessage('');
    if (mode === 'dreamTrip') {
      setIsDreamTripOpen((open) => !open);
      return;
    }
    setIsDreamTripOpen(false);
    if (mode === 'custom') {
      pickImage();
    } else {
      onChange(mode);
    }
  }

  function pickDreamTripPhoto(url: string) {
    setIsDreamTripOpen(false);
    onChange('custom', url, true);
  }

  function isSelected(mode: CoverMode | 'dreamTrip'): boolean {
    if (coverMode !== 'custom') return coverMode === mode;
    if (mode === 'dreamTrip') return coverIsDreamTrip;
    if (mode === 'custom') return !coverIsDreamTrip;
    return false;
  }

  // Which of the city's photos the banner is using: the one picked, or the
  // main (first) one when none of these is picked -- just after the dream
  // trip changed, say, which is what ProfileCover shows then too.
  function isCurrentPhoto(url: string, index: number): boolean {
    if (coverMode !== 'custom' || !coverIsDreamTrip) return false;
    if (coverImage && photos.data?.includes(coverImage)) return coverImage === url;
    return index === 0;
  }

  return (
    <EditPanelSheet visible={visible} title="Cover photo" onClose={onClose}>
      {OPTIONS.map((option) => {
        const selected = isSelected(option.mode);
        return (
          <View key={option.mode} style={styles.optionWrap}>
            <Pressable
              style={[styles.option, selected && styles.optionSelected]}
              onPress={() => pressOption(option.mode)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
            >
              <View style={styles.optionText}>
                <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>{option.label}</Text>
                <Text style={[styles.optionDescription, selected && styles.optionDescriptionSelected]}>
                  {option.description}
                </Text>
              </View>
              {selected && <Icon name="check" size={18} color={colors.textOnDark} />}
            </Pressable>

            {option.mode === 'dreamTrip' && isDreamTripOpen && (
              <View style={styles.dreamTripSection}>
                {!dreamTripCityId ? (
                  <Text style={styles.hint}>Set a dream trip city first, under Dream trip below.</Text>
                ) : photos.isPending ? (
                  <ActivityIndicator color={colors.textMuted} />
                ) : photos.isError || photos.data?.length === 0 ? (
                  <Text style={styles.hint}>
                    Couldn&apos;t find photos{dreamTripCityName ? ` of ${dreamTripCityName}` : ''}. Try again later.
                  </Text>
                ) : (
                  <View style={styles.photoRow}>
                    {photos.data?.map((url, index) => {
                      const isCurrent = isCurrentPhoto(url, index);
                      return (
                        <Pressable
                          key={url}
                          onPress={() => pickDreamTripPhoto(url)}
                          accessibilityRole="button"
                          accessibilityLabel={`Use this photo${dreamTripCityName ? ` of ${dreamTripCityName}` : ''}`}
                          accessibilityState={{ selected: isCurrent }}
                        >
                          <Image source={{ uri: url }} style={[styles.photoOption, isCurrent && styles.photoOptionCurrent]} />
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            )}
          </View>
        );
      })}

      {coverMode === 'custom' && !!coverImage && (
        <View style={styles.previewRow}>
          <Image source={{ uri: coverImage }} style={styles.preview} />
          <Button label="Upload a different photo" variant="link" onPress={pickImage} />
        </View>
      )}

      {!!message && <Text style={styles.message}>{message}</Text>}
    </EditPanelSheet>
  );
}

const styles = StyleSheet.create({
  optionWrap: {
    marginBottom: spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.photoCard,
    backgroundColor: colors.card,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
  },
  optionSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  optionText: {
    flex: 1,
    gap: 2,
  },
  optionLabel: {
    fontSize: type.body,
    fontWeight: '600',
    color: colors.text,
  },
  optionLabelSelected: {
    color: colors.textOnDark,
  },
  optionDescription: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  // Grey text on black is hard to read, so the second line goes see-through white.
  optionDescriptionSelected: {
    color: colors.textOnPhotoMuted,
  },
  dreamTripSection: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  photoRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  photoOption: {
    width: 90,
    height: 60,
    borderRadius: radius.image,
  },
  // Black is "on" in this design, so the photo in use gets a black outline.
  photoOptionCurrent: {
    borderWidth: 3,
    borderColor: colors.ink,
  },
  previewRow: {
    marginTop: spacing.sm,
    alignItems: 'center',
    gap: spacing.sm,
  },
  preview: {
    width: '100%',
    aspectRatio: 3,
    borderRadius: radius.photoCard,
  },
  // There's no red in the design system; this is the darkened pink AuthInput
  // already uses for errors.
  message: {
    marginTop: spacing.sm,
    fontSize: type.label,
    color: colors.roseText,
  },
  hint: {
    fontSize: type.label,
    color: colors.textMuted,
  },
});
