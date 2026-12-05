import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { EditCityPanel } from '@/components/edit-city-panel';
import { EditPanelSheet } from '@/components/edit-panel-sheet';
import { SharingToggles } from '@/components/sharing-toggles';
import { Button, FilterPill, Icon, SectionHeading } from '@/components/ui';
import type { ProfileCity } from '@/services/profile-cities';
import { borderWidth, colors, radius, spacing, type } from '@/theme';
import { formatStatusText, trimStatus } from '@/utils/status-text';
import type { OwnTravelStatus, StatusSharing, TravelStatus } from '@/types/profile';

// Status panel, styled like a boarding pass: the top part sets Home/
// Traveling/Planning + city + date, the "torn-off" bottom part always shows
// what Close friends and Everyone else currently see, using the same
// trimStatus the real profile page trims with.
//
// Home / Traveling / Planning are filter pills (black is the one that's on),
// the city and date are white fields like the search field, and the pass is a
// white card on the sheet's canvas.
//
// Dates are plain text (YYYY-MM-DD / YYYY-MM) rather than a calendar picker --
// no date-picker library is installed, and this keeps scope to what's needed
// for the mock data.

type StatusKind = TravelStatus['kind'];
type Sharing = OwnTravelStatus['sharing'];

type EditStatusPanelProps = {
  visible: boolean;
  onClose: () => void;
  status: OwnTravelStatus;
  onChange: (status: OwnTravelStatus) => void;
};

// The same emoji the profile and Edit profile's status field use.
const KIND_LABEL: Record<StatusKind, string> = {
  home: '🏠 Home',
  traveling: '✈️ Traveling',
  planning: '🗓️ Planning',
};

export function EditStatusPanel({ visible, onClose, status, onChange }: EditStatusPanelProps) {
  const [kind, setKind] = useState<StatusKind>(status.kind);
  const [city, setCity] = useState<string | undefined>(status.kind !== 'home' ? status.city : undefined);
  const [country, setCountry] = useState<string | undefined>(status.kind !== 'home' ? status.country : undefined);
  const [until, setUntil] = useState(status.kind === 'traveling' ? status.until ?? '' : '');
  const [month, setMonth] = useState(status.kind === 'planning' ? status.month ?? '' : '');
  const [sharing, setSharing] = useState<Sharing>(status.sharing);
  const [isCityPickerOpen, setIsCityPickerOpen] = useState(false);

  // Opening the panel reads the status again, instead of showing whatever was
  // left in these boxes last time. Without this you could pick Traveling, close
  // the panel without choosing a city (so nothing was kept -- see commit()),
  // reopen it, and find Traveling still lit while the Status field on the page
  // behind it said Home. Checked while it renders rather than in an effect, so
  // it's already right the moment the panel appears.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setKind(status.kind);
      setCity(status.kind !== 'home' ? status.city : undefined);
      setCountry(status.kind !== 'home' ? status.country : undefined);
      setUntil(status.kind === 'traveling' ? (status.until ?? '') : '');
      setMonth(status.kind === 'planning' ? (status.month ?? '') : '');
      setSharing(status.sharing);
      setIsCityPickerOpen(false);
    }
  }

  // Composes and reports the new status, but only once there's a city chosen
  // for Traveling/Planning -- until then the panel just holds the pending
  // selection locally rather than reporting a half-finished status.
  function commit(next: {
    kind: StatusKind;
    city?: string;
    country?: string;
    until?: string;
    month?: string;
    sharing: Sharing;
  }) {
    if (next.kind === 'home') {
      onChange({ kind: 'home', sharing: next.sharing });
      return;
    }
    if (!next.city || !next.country) return; // incomplete -- wait for a city before reporting up

    if (next.kind === 'traveling') {
      onChange({ kind: 'traveling', city: next.city, country: next.country, until: next.until || undefined, sharing: next.sharing });
    } else {
      onChange({ kind: 'planning', city: next.city, country: next.country, month: next.month || undefined, sharing: next.sharing });
    }
  }

  function handleKindChange(newKind: StatusKind) {
    setKind(newKind);
    commit({ kind: newKind, city, country, until, month, sharing });
  }

  function handleCitySelect(picked: ProfileCity) {
    setCity(picked.name);
    setCountry(picked.country);
    commit({ kind, city: picked.name, country: picked.country, until, month, sharing });
  }

  function handleDateChange(text: string) {
    if (kind === 'traveling') {
      setUntil(text);
      commit({ kind, city, country, until: text, month, sharing });
    } else if (kind === 'planning') {
      setMonth(text);
      commit({ kind, city, country, until, month: text, sharing });
    }
  }

  function handleSharingChange(audience: 'closeFriends' | 'everyone', value: StatusSharing) {
    const nextSharing = { ...sharing, [audience]: value };
    setSharing(nextSharing);
    commit({ kind, city, country, until, month, sharing: nextSharing });
  }

  // The current status as a plain TravelStatus, for preview purposes -- doesn't
  // wait for a city the way commit() does, so the picker always reflects what's typed.
  const previewStatus: TravelStatus =
    kind === 'home'
      ? { kind: 'home' }
      : kind === 'traveling'
        ? { kind: 'traveling', city: city ?? '', country: country ?? '', until: until || undefined }
        : { kind: 'planning', city: city ?? '', country: country ?? '', month: month || undefined };

  const closeFriendsPreview = formatStatusText(trimStatus(previewStatus, sharing.closeFriends));
  const everyonePreview = formatStatusText(trimStatus(previewStatus, sharing.everyone));

  return (
    <EditPanelSheet visible={visible} title="Status" onClose={onClose}>
      <View style={styles.kindRow}>
        {(['home', 'traveling', 'planning'] as const).map((option) => (
          <FilterPill
            key={option}
            label={KIND_LABEL[option]}
            surface
            selected={kind === option}
            onPress={() => handleKindChange(option)}
          />
        ))}
      </View>

      {kind !== 'home' && (
        <View style={styles.fields}>
          <Pressable
            style={styles.fieldRow}
            onPress={() => setIsCityPickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={city ? `City: ${city}, ${country}` : 'Choose a city'}
          >
            <Text style={styles.fieldLabel}>City</Text>
            <Text style={[styles.fieldValue, !city && styles.placeholder]} numberOfLines={1}>
              {city ? `${city}, ${country}` : 'Choose a city'}
            </Text>
            <Icon name="forward" size={18} color={colors.textMuted} />
          </Pressable>

          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>{kind === 'traveling' ? 'Until' : 'When'}</Text>
            <TextInput
              style={styles.dateInput}
              value={kind === 'traveling' ? until : month}
              onChangeText={handleDateChange}
              placeholder={kind === 'traveling' ? 'YYYY-MM-DD (optional)' : 'YYYY-MM (optional)'}
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={kind === 'traveling' ? 'Until' : 'When'}
            />
          </View>
        </View>
      )}

      <View style={styles.boardingPass}>
        <View style={styles.boardingPassTop}>
          <Text style={styles.boardingPassKind}>{KIND_LABEL[kind]}</Text>
          {!!city && (
            <Text style={styles.boardingPassCity}>
              {city}, {country}
            </Text>
          )}
        </View>

        <View style={styles.perforation} />

        <View style={styles.boardingPassBottom}>
          <Text style={styles.seesLine}>Close friends see: {closeFriendsPreview ?? 'Nothing'}</Text>
          <Text style={styles.seesLine}>Everyone sees: {everyonePreview ?? 'Nothing'}</Text>
        </View>
      </View>

      <View style={styles.sectionLabelRow}>
        <SectionHeading>Who sees this</SectionHeading>
        <Button label="Manage close friends" variant="link" onPress={() => router.push('/settings/close-friends')} />
      </View>

      {(['closeFriends', 'everyone'] as const).map((audience) => (
        <View key={audience} style={styles.sharingGroup}>
          <Text style={styles.sharingGroupLabel}>{audience === 'closeFriends' ? 'Close friends' : 'Everyone else'}</Text>
          <SharingToggles value={sharing[audience]} onChange={(value) => handleSharingChange(audience, value)} />
          <Text style={styles.sharingPreview}>
            They see: {audience === 'closeFriends' ? (closeFriendsPreview ?? 'Nothing') : (everyonePreview ?? 'Nothing')}
          </Text>
        </View>
      ))}

      <EditCityPanel
        visible={isCityPickerOpen}
        title="City"
        onSelect={handleCitySelect}
        onClose={() => setIsCityPickerOpen(false)}
      />
    </EditPanelSheet>
  );
}

const styles = StyleSheet.create({
  kindRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  fields: {
    gap: spacing.sm,
  },
  // A one-line field: the search field's look, with its label on the left.
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 46,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.card,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
    borderRadius: radius.round,
  },
  fieldLabel: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  fieldValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: type.body,
    fontWeight: '600',
    color: colors.text,
  },
  placeholder: {
    fontWeight: '400',
    color: colors.textMuted,
  },
  dateInput: {
    flex: 1,
    textAlign: 'right',
    fontSize: type.body,
    color: colors.text,
    paddingVertical: spacing.sm,
  },
  // A white card on the sheet: the pass, torn along the dashed line.
  boardingPass: {
    marginTop: spacing.xl,
    borderRadius: radius.photoCard,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  boardingPassTop: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
  boardingPassKind: {
    fontSize: type.heading,
    fontWeight: '800',
    color: colors.text,
  },
  boardingPassCity: {
    fontSize: type.body,
    color: colors.textMuted,
  },
  perforation: {
    marginHorizontal: spacing.lg,
    borderTopWidth: borderWidth.hairline,
    borderStyle: 'dashed',
    borderTopColor: colors.textMuted,
  },
  boardingPassBottom: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
  seesLine: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  sectionLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  sharingGroup: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  sharingGroupLabel: {
    fontSize: type.body,
    fontWeight: '600',
    color: colors.text,
  },
  sharingPreview: {
    fontSize: type.label,
    color: colors.textMuted,
  },
});
