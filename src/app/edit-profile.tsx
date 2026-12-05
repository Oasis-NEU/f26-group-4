import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { DiscardChangesModal } from '@/components/discard-changes-modal';
import { EditBioPanel } from '@/components/edit-bio-panel';
import { EditCityPanel } from '@/components/edit-city-panel';
import { EditCoverPanel } from '@/components/edit-cover-panel';
import { EditInterestsPanel } from '@/components/edit-interests-panel';
import { EditNameUsernamePanel } from '@/components/edit-name-username-panel';
import { EditPhotoPanel } from '@/components/edit-photo-panel';
import { EditStatusPanel } from '@/components/edit-status-panel';
import { AVATAR_OVERLAP, hasVisibleCover, ProfileCover } from '@/components/profile-cover';
import { Button, Icon, IconButton, Tag } from '@/components/ui';
import { useProfileCity } from '@/hooks/use-cities';
import { useInterestsByIds } from '@/hooks/use-interests';
import { useCheckUsername, useProfile, useUpdateProfile } from '@/hooks/use-profiles';
import { useUserId } from '@/hooks/use-session';
import type { ProfileCity } from '@/services/profile-cities';
import { formatStatusText, trimStatus } from '@/utils/status-text';
import type { OwnTravelStatus, Profile, TravelStatus } from '@/types/profile';
import { borderWidth, colors, letterSpacing, lineHeight, radius, spacing, TOP_BUFFER, type } from '@/theme';

// Edit profile: a modal route (see _layout.tsx) styled like the profile
// itself, with each part tappable. Tapping one opens a panel for just that
// part, and closing the panel -- Done, a tap above it, pulling it down, or
// picking a city -- saves what changed in it straight away, the way
// Instagram's Edit profile does. There's no separate Save button: a Done that
// only closed the panel and a Save that did the saving looked like two
// buttons for the same thing, and people tapped Done and expected it to stick.
// A line across the bottom says "Saving…" and then "Saved". It always edits
// the signed-in user's profile.
//
// Laid out like the design's Upload modal (docs/design/screens.md, "Screens
// without a reference"): the warm canvas, fields that look like the search
// field (white, a hairline, round) and tags as tag pills. The × at the
// top-left closes it.

type PanelName = 'cover' | 'photo' | 'nameUsername' | 'homeCity' | 'dreamTrip' | 'status' | 'bio' | 'interests';

const USERNAME_PATTERN = /^[a-z0-9_.]{3,24}$/;

// The same emoji the status panel and the profile use for each kind.
const STATUS_LABEL: Record<TravelStatus['kind'], string> = {
  home: '🏠 Home',
  traveling: '✈️ Traveling',
  planning: '🗓️ Planning',
};

function isDraftValid(draft: Profile): boolean {
  if (!draft.name.trim() || draft.name.length > 40) return false;
  if (!USERNAME_PATTERN.test(draft.username)) return false;
  if ((draft.bio?.length ?? 0) > 150) return false;
  // Capped at 6, but not required -- homeCityId and interestIds are both
  // legitimately optional (a new account starts with neither), so Save
  // shouldn't stay blocked over fields the person isn't editing right now.
  if (draft.interestIds.length > 6) return false;
  return true;
}

// router.back() only works if there's a screen to go back TO -- a direct link
// to /edit-profile (a refreshed browser tab) has no history, so this falls
// back to Profile directly, same as Settings' own back button.
function backToProfile() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/profile');
  }
}

// Only the fields that actually changed, so updateProfile gets a minimal patch.
function diffProfile(original: Profile, draft: Profile): Partial<Omit<Profile, 'id'>> {
  const changes: Partial<Record<keyof Profile, unknown>> = {};
  for (const key of Object.keys(draft) as (keyof Profile)[]) {
    if (key === 'id') continue;
    const draftValue = draft[key];
    if (JSON.stringify(draftValue) !== JSON.stringify(original[key])) {
      // draftValue always matches `key`'s own type, but TS can't verify that
      // generically across a heterogeneous object -- safe to assign as-is.
      changes[key] = draftValue;
    }
  }
  return changes as Partial<Omit<Profile, 'id'>>;
}

// The bits of a status ProfileCover/the status card need, regardless of kind.
function statusForPreview(status: TravelStatus): { kind: 'home' | 'traveling' | 'planning'; city?: string; country?: string } {
  if (status.kind === 'home') return { kind: 'home' };
  return { kind: status.kind, city: status.city, country: status.country };
}

// Resolves interestIds to names for the Interests field's chip row. The
// same Tag primitive ProfileInterests uses for this exact data on the real
// profile, in its small size because it's inside a field.
function InterestChipRow({ ids }: { ids: string[] }) {
  const { data } = useInterestsByIds(ids);
  const names = (data ?? []).map((interest) => interest.name);

  if (names.length === 0) return <Text style={[styles.fieldValue, styles.placeholder]}>Pick 1-6 interests</Text>;

  return (
    <>
      {names.map((name) => (
        <Tag key={name} label={name} size="small" />
      ))}
    </>
  );
}

// One tappable field: a small grey label, the value under it (or a grey
// placeholder when it's empty), and a chevron saying it opens something.
function Field({ label, value, placeholder, onPress }: { label: string; value?: string; placeholder: string; onPress: () => void }) {
  return (
    <Pressable
      style={styles.field}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value ?? placeholder}`}
    >
      <View style={styles.fieldRow}>
        <View style={styles.fieldText}>
          <Text style={styles.fieldLabel}>{label}</Text>
          <Text style={[styles.fieldValue, !value && styles.placeholder]} numberOfLines={1}>
            {value ?? placeholder}
          </Text>
        </View>
        <Icon name="forward" size={18} color={colors.textMuted} />
      </View>
    </Pressable>
  );
}

export default function EditProfileScreen() {
  const userId = useUserId();
  const { data: profile, isError } = useProfile(userId);

  if (!profile) {
    return (
      <SafeAreaView style={styles.screen}>
        <Text style={styles.loading}>{isError ? "Couldn't load your profile." : 'Loading…'}</Text>
      </SafeAreaView>
    );
  }

  // The form starts from the saved profile once it's loaded.
  return <EditProfileForm profile={profile} />;
}

// Where saving has got to, for the line across the bottom. `canRetry` is false
// when trying again wouldn't help (a username someone else has).
type SaveState =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved' }
  | { kind: 'failed'; message: string; canRetry: boolean };

function EditProfileForm({ profile }: { profile: Profile }) {
  // The profile as it looks on screen: each panel changes it as you edit.
  const [draft, setDraft] = useState<Profile>(profile);
  const [openPanel, setOpenPanel] = useState<PanelName | null>(null);
  const [isDiscardOpen, setIsDiscardOpen] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>({ kind: 'idle' });
  // The save runs when a panel closes, which is sometimes the same tap that
  // made the change (picking a city calls onSelect and then onClose), before
  // `draft` has caught up -- so the save works from these, which are always
  // current. Only event handlers and the save itself touch them.
  const latestDraft = useRef(profile);
  const lastSaved = useRef(profile); // what the database has, as far as this screen knows
  const isSaving = useRef(false);
  const saveAgain = useRef(false);
  const homeCity = useProfileCity(draft.homeCityId).data ?? null;
  const dreamTripCity = useProfileCity(draft.dreamTripCityId).data ?? null;
  const updateProfile = useUpdateProfile();
  const checkUsername = useCheckUsername();

  // Your own profile always has its status; "home" covers the moment before it loads.
  const status: OwnTravelStatus = draft.status ?? {
    kind: 'home',
    sharing: {
      closeFriends: { country: true, city: true, dates: true },
      everyone: { country: true, city: false, dates: false },
    },
  };
  const showsCover = hasVisibleCover(
    draft.coverMode,
    draft.coverImage,
    statusForPreview(status),
    dreamTripCity?.name,
    draft.coverIsDreamTrip,
  );

  function updateDraft(changes: Partial<Profile>) {
    latestDraft.current = { ...latestDraft.current, ...changes };
    setDraft(latestDraft.current);
  }

  // If the banner is a dream trip photo, a new dream trip city makes it a
  // photo of the wrong place. Forgetting the photo that was picked moves the
  // banner straight onto the new city's main photo (ProfileCover shows that
  // whenever a dream trip banner has none picked), and the pencil on the
  // banner swaps it for one of the city's other two. Auto mode doesn't need
  // this: it re-resolves its city's photo by itself, without leaving "auto".
  function handleDreamTripSelect(city: ProfileCity) {
    updateDraft(
      latestDraft.current.coverIsDreamTrip
        ? { dreamTripCityId: city.id, coverImage: undefined }
        : { dreamTripCityId: city.id },
    );
  }

  // Closing a panel, however it's closed, saves what changed in it. A name or
  // username that can't be saved (empty, or characters usernames can't have)
  // goes back to what it was, so it doesn't hold up the rest -- the panel
  // already said what was wrong with it.
  function closePanel() {
    setOpenPanel(null);
    if (!isDraftValid(latestDraft.current)) {
      updateDraft({ name: lastSaved.current.name, username: lastSaved.current.username });
    }
    if (isDraftValid(latestDraft.current)) void saveChanges();
  }

  // Saves whatever has changed since the last save. One at a time: a panel
  // closed while a save is still going waits for it, then saves its own change.
  async function saveChanges() {
    if (isSaving.current) {
      saveAgain.current = true;
      return;
    }
    let target = latestDraft.current;
    if (Object.keys(diffProfile(lastSaved.current, target)).length === 0) return;

    isSaving.current = true;
    setSaveState({ kind: 'saving' });
    let succeeded = false;
    try {
      // The panel checks the username as you type; this catches one that's
      // taken anyway (Done was quicker than the check, or someone got it
      // first). It keeps the old username and saves everything else, rather
      // than reopening the panel -- closing that again would reopen it again.
      let takenUsername: string | null = null;
      const oldUsername = lastSaved.current.username;
      if (target.username !== oldUsername && !(await checkUsername(target.username))) {
        takenUsername = target.username;
        target = { ...target, username: oldUsername };
        if (latestDraft.current.username === takenUsername) updateDraft({ username: oldUsername });
      }

      const changes = diffProfile(lastSaved.current, target);
      if (Object.keys(changes).length > 0) await updateProfile.mutateAsync(changes);
      // What was sent, not what the database sends back: a photo still on
      // screen from the phone would otherwise look changed and upload again.
      lastSaved.current = target;
      succeeded = true;
      setSaveState(
        takenUsername
          ? { kind: 'failed', message: `@${takenUsername} is taken, so your username didn't change.`, canRetry: false }
          : { kind: 'saved' },
      );
    } catch {
      setSaveState({ kind: 'failed', message: "Couldn't save your changes.", canRetry: true });
    } finally {
      isSaving.current = false;
    }

    // Another panel closed while this was saving: save its change now. After
    // a failure, "Try again" (or the next panel closing) saves everything.
    const another = saveAgain.current;
    saveAgain.current = false;
    if (succeeded && another) void saveChanges();
  }

  // Closing while a save is still going is fine -- it finishes by itself.
  // Only changes that failed to save need asking about.
  function handleCancel() {
    const unsaved = JSON.stringify(latestDraft.current) !== JSON.stringify(lastSaved.current);
    if (saveState.kind === 'failed' && unsaved) {
      setIsDiscardOpen(true);
    } else {
      backToProfile();
    }
  }

  const closeFriendsPreview = formatStatusText(trimStatus(status, status.sharing.closeFriends));
  const everyonePreview = formatStatusText(trimStatus(status, status.sharing.everyone));

  return (
    // Both edges: the top for the header, the bottom so the save line clears the home indicator.
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <IconButton name="close" variant="surface" accessibilityLabel="Cancel" onPress={handleCancel} />
        <Text accessibilityRole="header" style={styles.topBarTitle}>
          Edit profile
        </Text>
        {/* The same width as the × so the title sits in the middle. */}
        <View style={styles.topBarSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.coverWrapper}>
          <ProfileCover
            coverMode={draft.coverMode}
            coverImage={draft.coverImage}
            coverIsDreamTrip={draft.coverIsDreamTrip}
            visibleStatus={statusForPreview(status)}
            dreamTrip={dreamTripCity?.name}
            dreamTripCityId={draft.dreamTripCityId}
            isOwnProfile
            avatar={
              <Pressable
                style={styles.avatarPressable}
                onPress={() => setOpenPanel('photo')}
                accessibilityRole="button"
                accessibilityLabel="Change profile photo"
              >
                <Avatar
                  name={draft.name}
                  username={draft.username}
                  uri={draft.profilePicture}
                  userId={draft.id}
                  avatarHue={draft.avatarHue}
                  size={96}
                />
                <View style={styles.cameraBadge}>
                  <Icon name="camera" size={14} color={colors.text} />
                </View>
              </Pressable>
            }
          />
          {/* Where ProfileCover's own buttons would be: 8pt down, 18pt in. A
              see-through circle on a photo, a white one on the plain page. */}
          <View style={styles.coverEditButton}>
            <IconButton
              name="edit"
              variant={showsCover ? 'overlay' : 'surface'}
              accessibilityLabel="Change cover photo"
              onPress={() => setOpenPanel('cover')}
            />
          </View>
        </View>

        <View style={[styles.content, showsCover && styles.contentWithCover]}>
          <Pressable
            style={styles.nameBlock}
            onPress={() => setOpenPanel('nameUsername')}
            accessibilityRole="button"
            accessibilityLabel={`Name and username: ${draft.name}, @${draft.username}`}
          >
            <View style={styles.nameRow}>
              <Text style={styles.name}>{draft.name}</Text>
              <Icon name="edit" size={16} color={colors.textMuted} />
            </View>
            <Text style={styles.username}>@{draft.username}</Text>
          </Pressable>

          <Field
            label="Lives in"
            value={homeCity ? `${homeCity.name}, ${homeCity.country}` : undefined}
            placeholder="Choose a city"
            onPress={() => setOpenPanel('homeCity')}
          />

          <Field
            label="Dream trip"
            value={dreamTripCity ? `${dreamTripCity.name}, ${dreamTripCity.country}` : undefined}
            placeholder="Not set"
            onPress={() => setOpenPanel('dreamTrip')}
          />

          {/* The status, as a little boarding pass: what it is on top, and below
              the dashed tear-off line, what each audience sees. */}
          <Pressable
            style={styles.field}
            onPress={() => setOpenPanel('status')}
            accessibilityRole="button"
            accessibilityLabel={`Status: ${STATUS_LABEL[status.kind]}`}
          >
            <View style={styles.fieldRow}>
              <View style={styles.fieldText}>
                <Text style={styles.statusLabel}>{STATUS_LABEL[status.kind]}</Text>
                {status.kind !== 'home' && (
                  <Text style={styles.fieldValue}>
                    {status.city}, {status.country}
                  </Text>
                )}
              </View>
              <Icon name="forward" size={18} color={colors.textMuted} />
            </View>
            <View style={styles.perforation} />
            <Text style={styles.statusPreviewLine}>Close friends see: {closeFriendsPreview ?? 'Nothing'}</Text>
            <Text style={styles.statusPreviewLine}>Everyone sees: {everyonePreview ?? 'Nothing'}</Text>
          </Pressable>

          <Pressable style={styles.field} onPress={() => setOpenPanel('bio')} accessibilityRole="button" accessibilityLabel="Bio">
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Bio · {draft.bio?.length ?? 0}/150</Text>
              <Icon name="forward" size={18} color={colors.textMuted} />
            </View>
            <Text style={[styles.bioText, !draft.bio && styles.placeholder]}>{draft.bio || 'Add a bio'}</Text>
          </Pressable>

          <Pressable
            style={styles.field}
            onPress={() => setOpenPanel('interests')}
            accessibilityRole="button"
            accessibilityLabel="Interests"
          >
            <View style={styles.fieldRow}>
              <Text style={styles.fieldLabel}>Interests</Text>
              <Icon name="forward" size={18} color={colors.textMuted} />
            </View>
            <View style={styles.chipRow}>
              <InterestChipRow ids={draft.interestIds} />
            </View>
          </Pressable>

        </View>
      </ScrollView>

      {/* Where Save used to be: how the last save went. Nothing until the
          first panel closes with a change in it. */}
      {saveState.kind !== 'idle' && (
        <View style={styles.saveStatus} accessibilityLiveRegion="polite">
          {saveState.kind === 'failed' ? (
            <>
              <Text style={[styles.saveStatusText, styles.saveStatusError]}>{saveState.message}</Text>
              {saveState.canRetry && <Button label="Try again" variant="link" onPress={() => void saveChanges()} />}
            </>
          ) : (
            <Text style={styles.saveStatusText}>{saveState.kind === 'saving' ? 'Saving…' : 'Saved'}</Text>
          )}
        </View>
      )}

      <EditCoverPanel
        visible={openPanel === 'cover'}
        onClose={closePanel}
        coverMode={draft.coverMode}
        coverImage={draft.coverImage}
        coverIsDreamTrip={draft.coverIsDreamTrip}
        dreamTripCityId={draft.dreamTripCityId}
        dreamTripCityName={dreamTripCity?.name}
        onChange={(mode, image, isDreamTrip) => updateDraft({ coverMode: mode, coverImage: image, coverIsDreamTrip: !!isDreamTrip })}
      />

      <EditPhotoPanel
        visible={openPanel === 'photo'}
        onClose={closePanel}
        name={draft.name}
        username={draft.username}
        userId={draft.id}
        photoUrl={draft.profilePicture}
        avatarHue={draft.avatarHue}
        onChangePhoto={(uri) => updateDraft({ profilePicture: uri })}
        onChangeHue={(hue) => updateDraft({ avatarHue: hue })}
      />

      <EditNameUsernamePanel
        visible={openPanel === 'nameUsername'}
        onClose={closePanel}
        name={draft.name}
        username={draft.username}
        onChange={(name, username) => updateDraft({ name, username })}
      />

      <EditCityPanel
        visible={openPanel === 'homeCity'}
        title="Lives in"
        selectedCityId={draft.homeCityId}
        onSelect={(city) => updateDraft({ homeCityId: city.id })}
        onClose={closePanel}
      />

      <EditCityPanel
        visible={openPanel === 'dreamTrip'}
        title="Dream trip"
        addLabel="Add trip"
        selectedCityId={draft.dreamTripCityId}
        onSelect={handleDreamTripSelect}
        onClose={closePanel}
      />

      <EditStatusPanel
        visible={openPanel === 'status'}
        onClose={closePanel}
        status={status}
        onChange={(next) => updateDraft({ status: next })}
      />

      <EditBioPanel
        visible={openPanel === 'bio'}
        onClose={closePanel}
        bio={draft.bio ?? ''}
        onChange={(bio) => updateDraft({ bio })}
      />

      <EditInterestsPanel
        visible={openPanel === 'interests'}
        onClose={closePanel}
        userId={draft.id}
        selectedIds={draft.interestIds}
        onChange={(interestIds) => updateDraft({ interestIds })}
      />

      <DiscardChangesModal
        visible={isDiscardOpen}
        onDiscard={() => {
          setIsDiscardOpen(false);
          backToProfile();
        }}
        onKeepEditing={() => setIsDiscardOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // The warm canvas, the same as Profile, so the avatar's page-coloured ring
  // (ProfileCover's AVATAR_RING) matches the page here too.
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  loading: {
    padding: spacing.xl,
    textAlign: 'center',
    fontSize: type.body,
    color: colors.textMuted,
  },
  // No line under it: the page carries on from the header (rule 7, no dividers).
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.page,
    paddingTop: TOP_BUFFER,
    paddingBottom: spacing.sm,
  },
  topBarTitle: {
    fontSize: type.heading,
    fontWeight: '700',
    color: colors.text,
  },
  topBarSpacer: {
    width: 40,
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  coverWrapper: {
    position: 'relative',
  },
  coverEditButton: {
    position: 'absolute',
    top: TOP_BUFFER,
    right: spacing.page,
  },
  avatarPressable: {
    position: 'relative',
  },
  // A white circle with a line-icon camera, ringed in the page colour so it
  // reads as sitting on top of the avatar.
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: radius.round,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 18pt margins; stacked fields 12pt apart (docs/design/README.md, rule 10).
  content: {
    paddingHorizontal: spacing.page,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  // AVATAR_OVERLAP (profile-cover.tsx) + the gap above -- same sum
  // profile.tsx and user/[id].tsx use for their own contentWithCover.
  contentWithCover: {
    paddingTop: spacing.md + AVATAR_OVERLAP,
  },
  nameBlock: {
    alignItems: 'center',
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: {
    fontSize: type.title,
    fontWeight: '800',
    letterSpacing: letterSpacing.title,
    color: colors.text,
  },
  username: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  // A white field with a hairline on the canvas, like the search field.
  // Fields hold two lines, so they take the card radius rather than a pill's.
  field: {
    backgroundColor: colors.card,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
    borderRadius: radius.photoCard,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  fieldText: {
    flex: 1,
    gap: 2,
  },
  fieldLabel: {
    flexShrink: 1,
    fontSize: type.label,
    color: colors.textMuted,
  },
  fieldValue: {
    fontSize: type.body,
    fontWeight: '600',
    color: colors.text,
  },
  placeholder: {
    fontWeight: '400',
    color: colors.textMuted,
  },
  statusLabel: {
    fontSize: type.body,
    fontWeight: '700',
    color: colors.text,
  },
  perforation: {
    borderTopWidth: borderWidth.hairline,
    borderStyle: 'dashed',
    borderTopColor: colors.hairline,
    marginVertical: spacing.sm,
  },
  statusPreviewLine: {
    fontSize: type.label,
    color: colors.textMuted,
  },
  bioText: {
    fontSize: type.body,
    lineHeight: lineHeight.body,
    color: colors.text,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  // A quiet line across the bottom, where Save used to be: grey words while
  // saving and once saved, the darkened pink (the design has no red) and a
  // "Try again" link if it didn't save.
  saveStatus: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.page,
    paddingVertical: spacing.md,
    backgroundColor: colors.canvas,
  },
  saveStatusText: {
    fontSize: type.label,
    color: colors.textMuted,
    textAlign: 'center',
  },
  saveStatusError: {
    color: colors.roseText,
  },
});
