import { type ComponentRef, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';

import { colors, radius, spacing, type } from '@/theme';
import { AuthInput } from '@/components/auth-input';
import { DiscardChangesModal } from '@/components/discard-changes-modal';
import { RatingStars } from '@/components/rating-stars';
import { SearchTagField } from '@/components/search-tag-field';
import { FilterPill, KeyboardSafeView } from '@/components/ui';
import { UploadMediaPicker } from '@/components/upload-media-picker';
import { useSession } from '@/hooks/use-session';
import { useCitySearch } from '@/hooks/use-cities';
import { useFilterOptions, usePlace } from '@/hooks/use-places';
import { useTags } from '@/hooks/use-tags';
import { useCreatePost } from '@/hooks/use-reviews';
import { COUNTRY_NAMES } from '@/lib/countries';
import type { UploadFields } from '@/types/upload-fields';
import { validatePost } from '@/utils/validate-post';
import { WEBSITE_LABELS } from '@/utils/validate-website';

// ---------------------------------------------------------------------------
// NOTE (Ruby, from the collections work) -- this page isn't mine, so here's
// what changed and why. Revert any of it if you disagree.
//
// There used to be two hardcoded lists here: five place types and five
// "suited for" options. That capped what anyone could ever post -- you could
// not add a museum or a garden, and the collection rules on the Saved tab
// could only ever offer the same five things back.
//
// They now come from the database. Place type is the fixed place_types list
// (it's a foreign key, so only a migration can grow it). "Suited for" is the
// SHARED TAG VOCABULARY from src/services/tags.ts: the suited_for_tags list
// AND everyone's profile interests, as one list. They're the same words --
// `photography` and `adventure` are literally rows in both tables -- and
// keeping them together is what will let the app say "this place suits you"
// by comparing a person's interests to a place's tags. The New collection
// screen offers the same list, so a post and a "Cafes in Japan" collection
// use the same words. City and Country changed from free text to the same
// kind of picker, so a place's country is spelled the same way every time and
// a "Places in Japan" collection can actually match it. Any city can still be
// typed in; create_review() adds it if it's new. The photo's location still
// fills both in.
// ---------------------------------------------------------------------------

const locationHint =
  'Add a photo with GPS data to fill the location automatically.';

const textFields = [
  { key: 'placeName', label: 'Place name *' },
  { key: 'address', label: 'Address (optional)' },
] as const;

type PhotoLocation = {
  latitude: number;
  longitude: number;
};

function emptyFields(): UploadFields {
  return {
    placeName: '',
    address: '',
    city: '',
    country: '',
    rating: 0,
    reviewText: '',
    media: [],
    placeType: '',
    suitedFor: [],
    website: '',
    websiteLabel: '',
  };
}

// A new place's coordinates: the photo's GPS data if there was any, otherwise
// the typed address looked up on the phone (iOS and Android only). Without
// either, the post still saves; the place just stays off the map.
async function findCoordinates(fields: UploadFields): Promise<{ latitude?: number; longitude?: number }> {
  if (fields.latitude !== undefined && fields.longitude !== undefined) {
    return { latitude: fields.latitude, longitude: fields.longitude };
  }
  if (Platform.OS === 'web') return {};

  try {
    if (Platform.OS === 'android') {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) return {};
    }
    const address = [fields.address, fields.city, fields.country].filter((part) => part.trim()).join(', ');
    const [match] = await Location.geocodeAsync(address);
    return match ? { latitude: match.latitude, longitude: match.longitude } : {};
  } catch {
    return {};
  }
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <Text accessibilityRole="alert" style={styles.fieldError}>
      {message}
    </Text>
  );
}

export default function UploadPage() {
  const createPost = useCreatePost();
  const { user } = useSession();
  const isPreview = __DEV__ && !user;
  const filterOptions = useFilterOptions();

  // The shared vocabulary for "suited for". Slugs, not labels, because that's
  // what places.suited_for stores and what collection rules match against.
  const peopleTags = useTags('interest');
  const suitedForOptions = (peopleTags.data ?? []).map((tag) => tag.slug);
  const knownCities = useCitySearch('');
  const cityNames = [...new Set((knownCities.data ?? []).map((city) => city.name))];
  const [fields, setFields] = useState<UploadFields>(emptyFields);

  // Posting from a place's page: that page passes ?placeId=... so the review
  // attaches to THAT place instead of making a second copy of it. Without it,
  // posting about a place you were already looking at would create "Cafe de
  // Flore" all over again, because create_review() only reuses a place when
  // it's given a place_id.
  const { placeId: linkedPlaceId } = useLocalSearchParams<{ placeId?: string }>();
  const linkedPlace = usePlace(linkedPlaceId);

  // If the place can't be loaded, fall back to the normal blank form rather
  // than showing a form with its place fields hidden and empty -- that would
  // fail validation on fields nobody can see.
  const isLinkedPlace = linkedPlaceId !== undefined && !linkedPlace.isError;

  // The place's details, folded in on top of what's on the form. This is
  // worked out as it renders rather than copied into `fields`: the form hides
  // those boxes when the place is known, so nothing can edit them and there's
  // no second copy to keep in step. `post` is what gets checked and sent;
  // `fields` stays exactly what the person typed.
  const place = linkedPlace.data;
  const post: UploadFields =
    isLinkedPlace && place
      ? {
          ...fields,
          placeId: place.id,
          placeName: place.name,
          address: place.address,
          city: place.city,
          country: place.country,
          placeType: place.placeType,
        }
      : fields;
  const [attempted, setAttempted] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [saved, setSaved] = useState(false);
  const [previewValidated, setPreviewValidated] = useState(false);
  const [discarded, setDiscarded] = useState(false);
  const [showDiscard, setShowDiscard] = useState(false);
  const pendingExit = useRef<(() => void) | null>(null);

  const [locationMessage, setLocationMessage] =
    useState(locationHint);
  const [isFindingLocation, setIsFindingLocation] =
    useState(false);

  const latestLookup = useRef(0);
  const posting = useRef(false);
  const scrollView = useRef<ComponentRef<typeof ScrollView>>(null);

  const errors = attempted ? validatePost(post) : {};
  const hasErrors = Object.keys(errors).length > 0;
  const busy = isPosting || isFindingLocation;

  // What the PERSON has entered. When the place came from its own page, its
  // details were filled in for them, so they don't count -- otherwise leaving
  // a form you never typed in would ask "discard your changes?".
  const hasDraft = Boolean(
    fields.rating || fields.reviewText || fields.media.length || fields.suitedFor.length ||
    (!isLinkedPlace &&
      (fields.placeName || fields.address || fields.city || fields.country || fields.placeType))
  );

  usePreventRemove(isPosting || (!saved && !discarded && hasDraft), ({ repeat }) => {
    if (posting.current) return;
    pendingExit.current = repeat;
    setShowDiscard(true);
  });

  function cancelPost() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  function updateField<K extends keyof UploadFields>(
    key: K,
    value: UploadFields[K]
  ) {
    if (posting.current) return;

    setFields((current) => ({
      ...current,
      [key]: value,
    }));
    setSubmitError('');
    setPreviewValidated(false);
  }

  async function fillPhotoLocation(coordinates: PhotoLocation) {
    if (posting.current) return;

    const lookupId = ++latestLookup.current;

    // Keep the photo's coordinates for the new place, so it can go on the map.
    setFields((current) => ({ ...current, latitude: coordinates.latitude, longitude: coordinates.longitude }));

    setIsFindingLocation(true);
    setLocationMessage('Finding the photo’s location…');

    try {
      if (Platform.OS === 'web') {
        setLocationMessage(
          'Photo location autofill is available in the mobile app. Enter the location manually.'
        );
        return;
      }

      if (Platform.OS === 'android') {
        const permission =
          await Location.requestForegroundPermissionsAsync();

        if (lookupId !== latestLookup.current) return;

        if (!permission.granted) {
          setLocationMessage(
            'Address lookup permission was denied. Enter the location manually.'
          );
          return;
        }
      }

      const [place] =
        await Location.reverseGeocodeAsync(coordinates);

      if (lookupId !== latestLookup.current) return;

      if (!place) {
        setLocationMessage(
          'No address found for this photo. Enter the location manually.'
        );
        return;
      }

      const address = [place.streetNumber, place.street]
        .filter(Boolean)
        .join(' ');
      const city = place.city || place.subregion || '';
      const country = place.country || '';

      if (!address && !city && !country) {
        setLocationMessage(
          'No address found for this photo. Enter the location manually.'
        );
        return;
      }

      setFields((current) => ({
        ...current,
        address: current.address.trim()
          ? current.address
          : address,
        city: current.city.trim() ? current.city : city,
        country: current.country.trim()
          ? current.country
          : country,
      }));

      setLocationMessage(
        'Photo location found. Check the details below. Existing entries have been kept.'
      );
    } catch {
      if (lookupId === latestLookup.current) {
        setLocationMessage(
          'Could not look up the photo’s location. Enter it manually below.'
        );
      }
    } finally {
      if (lookupId === latestLookup.current) {
        setIsFindingLocation(false);
      }
    }
  }

  async function handlePost() {
    if (posting.current || isFindingLocation) return;

    Keyboard.dismiss();
    setAttempted(true);
    setSubmitError('');
    setPreviewValidated(false);

    const validationErrors = validatePost(post);

    if (Object.keys(validationErrors).length > 0) {
      scrollView.current?.scrollTo({ y: 0, animated: true });
      return;
    }

    if (isPreview) {
      setPreviewValidated(true);
      return;
    }

    // The ref blocks repeated taps immediately.
    posting.current = true;
    setIsPosting(true);

    try {
      await createPost.mutateAsync({ ...post, ...(await findCoordinates(post)) });
      setSaved(true);
      scrollView.current?.scrollTo({ y: 0, animated: true });
    } catch {
      setSubmitError(
        'Your post could not be saved. Your entries are still here. Please try again.'
      );
    } finally {
      posting.current = false;
      setIsPosting(false);
    }
  }

  function startNewPost() {
    latestLookup.current += 1;
    setFields(emptyFields());
    setAttempted(false);
    setSubmitError('');
    setPreviewValidated(false);
    setLocationMessage(locationHint);
    setIsFindingLocation(false);
    setSaved(false);
  }

  if (saved) {
    return (
      <View style={styles.successContainer}>
        <Text style={styles.title}>Post saved</Text>

        <Text accessibilityLiveRegion="polite" style={styles.hint}>
          Your review is now on the place&apos;s page and in the Feed.
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={startNewPost}
          style={styles.postButton}
        >
          <Text style={styles.postButtonText}>
            Create another post
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardSafeView>
      <ScrollView
        ref={scrollView}
        style={styles.screen}
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>{isLinkedPlace ? 'Write a review' : 'New post'}</Text>

        <Text style={styles.hint}>
          {isLinkedPlace
            ? 'Fields marked * are required.'
            : 'Share a place worth discovering. Fields marked * are required.'}
        </Text>

        {/* Which place this is about, when you came here from its page. It's
            shown rather than typed because the place already exists -- its name
            and location aren't yours to change from here. */}
        {isLinkedPlace && (
          <View style={styles.linkedPlace}>
            <Text style={styles.linkedPlaceLabel}>You&apos;re reviewing</Text>
            {place ? (
              <>
                <Text style={styles.linkedPlaceName}>{place.name}</Text>
                <Text style={styles.linkedPlaceWhere}>
                  {place.city}, {place.country} · {place.placeType}
                </Text>
              </>
            ) : (
              <Text style={styles.linkedPlaceWhere}>Loading…</Text>
            )}
          </View>
        )}

        {hasErrors && (
          <Text accessibilityRole="alert" style={styles.errorBanner}>
            Please complete the highlighted fields below.
          </Text>
        )}

        <View
          style={{ pointerEvents: isPosting ? 'none' : 'auto' }}
          accessibilityElementsHidden={isPosting}
          importantForAccessibility={
            isPosting ? 'no-hide-descendants' : 'auto'
          }
        >
          <UploadMediaPicker
            media={fields.media}
            disabled={busy}
            onChange={(media) => {
              updateField('media', media);

              if (media.length === 0) {
                setLocationMessage(locationHint);
              }
            }}
            onPhotoLocation={fillPhotoLocation}
          />

          <FieldError message={errors.media} />

          <Text
            accessibilityLiveRegion="polite"
            style={styles.hint}
          >
            {locationMessage}
          </Text>

          {!isLinkedPlace && (
            <>
          <Text style={styles.sectionTitle}>Place details</Text>

          {textFields.map(({ key, label }) => (
            <View key={key}>
              <AuthInput
                appearance="outlined"
                error={errors[key]}
                disabled={isPosting}
                label={label}
                value={fields[key]}
                onChangeText={(text) => updateField(key, text)}
              />

            </View>
          ))}

          <SearchTagField
            appearance="outlined"
            showAllResults
            label="City *"
            placeholder="Search cities"
            hint="Choose a city or enter its full name."
            multiple={false}
            allowNew
            selected={fields.city === '' ? [] : [fields.city]}
            onChange={(selected) => updateField('city', selected[0] ?? '')}
            options={cityNames}
            disabled={isPosting}
          />

          <FieldError message={errors.city} />

          <SearchTagField
            appearance="outlined"
            showAllResults
            label="Country *"
            placeholder="Search countries"
            multiple={false}
            selected={fields.country === '' ? [] : [fields.country]}
            onChange={(selected) => updateField('country', selected[0] ?? '')}
            options={COUNTRY_NAMES}
            disabled={isPosting}
          />

          <FieldError message={errors.country} />

          {/* Optional. Somewhere to book a table, buy a ticket, or just the
              place's own site. https:// is added for you if you leave it off,
              and an http:// address is turned away -- see
              src/utils/validate-website.ts. */}
          <AuthInput
            appearance="outlined"
            error={errors.website}
            disabled={isPosting}
            label="Website"
            value={fields.website}
            onChangeText={(text) => updateField('website', text)}
          />

          {/* What kind of link it is. Only worth asking once there IS a link. */}
          {fields.website.trim() !== '' && (
            <View style={styles.linkTypes}>
              {WEBSITE_LABELS.map((option) => (
                <FilterPill
                  surface
                  key={option}
                  label={option}
                  selected={fields.websiteLabel === option}
                  onPress={() =>
                    updateField('websiteLabel', fields.websiteLabel === option ? '' : option)
                  }
                />
              ))}
            </View>
          )}
            </>
          )}

          <Text style={styles.sectionTitle}>Your experience</Text>

          <RatingStars
            rating={fields.rating}
            onChange={(rating) => updateField('rating', rating)}
          />

          <FieldError message={errors.rating} />

          <Text style={styles.label}>Your post *</Text>

          <TextInput
            accessibilityLabel="Your post, required"
            style={[
              styles.review,
              errors.reviewText ? styles.invalidInput : undefined,
            ]}
            placeholderTextColor={colors.textMuted}
            multiline
            editable={!isPosting}
            placeholder="What was your experience?"
            value={fields.reviewText}
            onChangeText={(text) =>
              updateField('reviewText', text)
            }
          />

          <FieldError message={errors.reviewText} />

          {!isLinkedPlace && (
            <>
              <SearchTagField
                appearance="outlined"
                showAllResults
                label="Place type *"
                placeholder="Cafe, museum, garden…"
                multiple={false}
                selected={fields.placeType ? [fields.placeType] : []}
                onChange={(selected) =>
                  updateField('placeType', selected[0] ?? '')
                }
                options={filterOptions.placeTypes}
                disabled={isPosting}
              />

              <FieldError message={errors.placeType} />
            </>
          )}

          {/* allowNew: type a tag that isn't in the list and it's offered as
              "Add …". The list is meant to grow -- see docs/tags-and-filters.md.

              Nothing here has to create the tag first. create_review() does it:
              since
              supabase/migrations/20261121211934_growable_suited_for_tags.sql
              (pushed Nov 22) it adds any tag it doesn't recognise instead of
              dropping it, so this just sends what was typed and one place
              decides what a tag is. */}
          <SearchTagField
            appearance="outlined"
            showAllResults
            label="Suited for"
            placeholder="Solo, adventure, budget…"
            selected={fields.suitedFor}
            onChange={(selected) =>
              updateField('suitedFor', selected)
            }
            options={suitedForOptions}
            allowNew
            disabled={isPosting}
          />
        </View>

        {!!submitError && (
          <Text accessibilityRole="alert" style={styles.errorBanner}>
            {submitError}
          </Text>
        )}

        {previewValidated && (
          <Text accessibilityLiveRegion="polite" style={styles.hint}>
            Your form passed validation. Preview mode does not publish posts.
          </Text>
        )}

        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{
              disabled: busy,
              busy: isPosting,
            }}
            disabled={busy}
            onPress={handlePost}
            style={({ pressed }) => [
              styles.postButton,
              styles.actionButton,
              busy ? styles.disabledButton : undefined,
              pressed && !busy ? styles.pressedButton : undefined,
            ]}
          >
            {isPosting && <ActivityIndicator color={colors.textOnDark} />}

            <Text style={styles.postButtonText}>
              {isPosting
                ? 'Posting…'
                : isFindingLocation
                  ? 'Finding location…'
                  : submitError
                    ? 'Try again'
                    : 'Post'}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isPosting }}
            disabled={isPosting}
            onPress={cancelPost}
            style={({ pressed }) => [
              styles.postButton,
              styles.actionButton,
              styles.cancelButton,
              isPosting && styles.disabledButton,
              pressed && styles.pressedButton,
            ]}
          >
            <Text style={[styles.postButtonText, styles.cancelText]}>Cancel</Text>
          </Pressable>

        </View>
        <DiscardChangesModal
          visible={showDiscard}
          title="Discard this post?"
          onKeepEditing={() => {
            pendingExit.current = null;
            setShowDiscard(false);
          }}
          onDiscard={() => {
            latestLookup.current += 1;
            setDiscarded(true);
            setShowDiscard(false);
            pendingExit.current?.();
            pendingExit.current = null;
          }}
        />
      </ScrollView>
    </KeyboardSafeView>
  );
}

const styles = StyleSheet.create({
  // The "you're reviewing X" card, shown instead of the place fields when the
  // post came from a place's own page.
  linkedPlace: {
    backgroundColor: colors.fill,
    borderRadius: radius.card,
    padding: spacing.lg,
    marginTop: spacing.md,
    gap: 2,
  },
  linkedPlaceLabel: {
    fontSize: type.small,
    color: colors.textMuted,
  },
  linkedPlaceName: {
    fontWeight: 'bold',
    fontSize: type.heading,
    letterSpacing: -0.4,
    color: colors.text,
  },
  linkedPlaceWhere: {
    fontSize: type.body,
    color: colors.secondaryText,
  },
  screen: { flex: 1, backgroundColor: colors.background },
  container: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  title: { fontSize: type.screenTitle, fontWeight: '800', color: colors.text, marginBottom: spacing.sm, letterSpacing: -0.6 },
  sectionTitle: { fontSize: type.heading, fontWeight: '700', color: colors.text, marginTop: spacing.lg, marginBottom: spacing.lg },
  hint: { color: colors.textMuted, fontSize: type.label, lineHeight: 21, marginBottom: spacing.lg },
  label: { color: colors.text, fontSize: type.body, fontWeight: '600', marginBottom: spacing.sm },
  review: { minHeight: 144, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: radius.card, padding: spacing.lg, fontSize: type.body, lineHeight: 22, color: colors.text, textAlignVertical: 'top', marginBottom: spacing.lg },
  invalidInput: { borderColor: colors.roseText },
  // The "what kind of link is it" pills under the Website box.
  linkTypes: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xl },
  fieldError: { color: colors.roseText, fontSize: type.label, lineHeight: 20, marginBottom: spacing.md },
  errorBanner: { color: colors.roseText, backgroundColor: colors.fill, padding: spacing.lg, borderRadius: radius.card, marginBottom: spacing.lg, lineHeight: 21 },
  actions: { gap: spacing.sm, marginTop: spacing.xl },
  actionButton: { marginTop: 0 },
  postButton: { backgroundColor: colors.ink, borderRadius: radius.round, minHeight: 48, padding: spacing.md, marginTop: spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  postButtonText: { color: colors.textOnDark, fontSize: type.body, fontWeight: '600' },
  cancelButton: { backgroundColor: colors.secondaryFill },
  cancelText: { color: colors.secondaryText },
  disabledButton: { opacity: 0.4 },
  pressedButton: { opacity: 0.7 },
  successContainer: { flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: spacing.lg },
});
