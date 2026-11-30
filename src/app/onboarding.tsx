import { AuthButton as Button } from '@/components/auth-button';
import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AuthInput } from '@/components/auth-input';
import { EditCityPanel } from '@/components/edit-city-panel';
import { useUpdateProfile } from '@/hooks/use-profiles';
import type { ProfileCity } from '@/services/profile-cities';
import { colors, radius, spacing, type } from '@/theme';
import { OnboardingDropdown } from '@/components/onboarding-dropdown';
import { KeyboardSafeView } from '@/components/ui';
import { TagPicker } from '@/components/tag-picker';
import { useSession } from '@/hooks/use-session';
import { INTEREST_GROUPS } from '@/lib/onboarding-interests';
import { COUNTRIES } from '@/lib/countries';
import type { OnboardingFields } from '@/types/onboarding-fields';

const countries = COUNTRIES.map((country) => ({ label: country.name, value: country.code }));

const ageRanges = ['18–24', '25–34', '35–44', '45–54', '55–64', '65+'].map(
  (range) => ({ label: range, value: range }),
);

const steps = ['homeCountry', 'ageRange', 'profilePicture', 'dreamTripCityId', 'interests'] as const;


export default function OnboardingPage() {
  const updateProfile = useUpdateProfile();
  const [dreamTrip, setDreamTrip] = useState<ProfileCity>();
  const [isDreamTripOpen, setIsDreamTripOpen] = useState(false);
  const [answers, setAnswers] = useState<OnboardingFields>({});
  const [stepIndex, setStepIndex] = useState(0);
  const [photoError, setPhotoError] = useState('');
  const { finishOnboarding } = useSession();
  const [isFinishing, setIsFinishing] = useState(false);
  const [finishError, setFinishError] = useState('');

  const [interestSearch, setInterestSearch] = useState('');
  const [showOther, setShowOther] = useState(false);
  const [otherInterest, setOtherInterest] = useState('');

  const field = steps[stepIndex];
  const customInterest = showOther ? otherInterest.trim().toLowerCase() : '';
  const selectedHobbies = answers.interests ?? [];
  const canContinue = field === 'interests'
    ? selectedHobbies.length > 0 || Boolean(customInterest)
    : Boolean(answers[field]?.trim());

  function saveAnswer(value: string) {
    setFinishError('');
    if (field !== 'interests') {
      setAnswers((current) => ({ ...current, [field]: value }));
    }
  }

  function goBack() {
    setFinishError('');
    setPhotoError('');

    if (stepIndex > 0) {
      setStepIndex(stepIndex - 1);
    }
  }

  async function goNext() {
    if (isFinishing) return;
    setPhotoError('');

    if (stepIndex < steps.length - 1) {
      setStepIndex(stepIndex + 1);
    } else {
      setIsFinishing(true);
      setFinishError('');
      try {
        if (answers.dreamTripCityId) {
          await updateProfile.mutateAsync({ dreamTripCityId: answers.dreamTripCityId });
        }
        await finishOnboarding();
      } catch {
        setFinishError('Could not finish setup. Please try again.');
        setIsFinishing(false);
      }
    }
  }

  function skipStep() {
    setAnswers((current) => ({ ...current, [field]: undefined }));

    if (field === 'interests') {
      setOtherInterest('');
      setShowOther(false);
    }
    goNext();
  }

  async function pickPhoto() {
    setPhotoError('');

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: false,
      });

      if (!result.canceled && result.assets[0]) {
        const photo = result.assets[0];
        setAnswers((current) => ({ ...current, profilePicture: photo.uri }));
      }
    } catch {
      setPhotoError('Could not open your photos. Please try again.');
    }
  }

  return (
    <KeyboardSafeView>
      <View style={styles.container}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={goBack}
          disabled={stepIndex === 0 || isFinishing}
          accessibilityState={{ disabled: stepIndex === 0 || isFinishing }}
          style={[styles.pill, styles.back]}
        >
          <Text style={styles.arrow}>←</Text>
        </Pressable>

        <View style={[styles.form, field === 'interests' && styles.interestsForm]}>
          <Text style={styles.progress}>Step {stepIndex + 1} of 5</Text>

          {(field === 'homeCountry' || field === 'ageRange') && (
            <OnboardingDropdown
              key={field}
              searchable={field === 'homeCountry'}
              label={
                field === 'homeCountry'
                  ? 'What country do you live in?'
                  : 'What’s your age range?'
              }
              options={field === 'homeCountry' ? countries : ageRanges}
              value={answers[field]}
              onChange={saveAnswer}
            />
          )}

          {field === 'profilePicture' && (
            <View style={styles.photoSection}>
              <Text style={styles.question}>Add a profile photo</Text>

              {answers.profilePicture ? (
                <Image
                  accessibilityLabel="Selected profile photo"
                  source={{ uri: answers.profilePicture }}
                  style={styles.photo}
                />
              ) : (
                <View
                  accessible
                  accessibilityLabel="No profile photo selected"
                  style={[styles.photo, styles.photoPlaceholder]}
                >
                  <View style={styles.placeholderHead} />
                  <View style={styles.placeholderBody} />
                </View>
              )}

              <Button
                secondary
                title={answers.profilePicture ? 'Change photo' : 'Choose a photo'}
                onPress={pickPhoto}
              />

              {photoError ? <Text>{photoError}</Text> : null}
            </View>
          )}

          {field === 'dreamTripCityId' && (
            <>
              <Text style={styles.question}>What’s your dream trip?</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={dreamTrip ? `Dream trip: ${dreamTrip.name}, ${dreamTrip.country}` : 'Choose your dream trip'}
                style={[styles.destination, styles.outlined]}
                onPress={() => setIsDreamTripOpen(true)}
              >
                <Text style={styles.destinationText}>
                  {dreamTrip && answers.dreamTripCityId
                    ? `${dreamTrip.name}, ${dreamTrip.country}`
                    : 'Choose a destination'}
                </Text>
              </Pressable>
              <EditCityPanel
                visible={isDreamTripOpen}
                title="What’s your dream trip?"
                addLabel="Add trip"
                selectedCityId={answers.dreamTripCityId}
                onSelect={(city) => {
                  setDreamTrip(city);
                  saveAnswer(city.id);
                }}
                onClose={() => setIsDreamTripOpen(false)}
              />
            </>
          )}

          {field === 'interests' && (
            <>
              <Text style={styles.question}>What are you into?</Text>
              <Text style={styles.interestHint}>Pick the hobbies and topics you love. Choose as many as you like.</Text>
              <TextInput
                accessibilityLabel="Search hobbies and interests"
                placeholder="Search hobbies and interests"
                value={interestSearch}
                onChangeText={setInterestSearch}
                style={styles.interestSearch}
                autoCorrect={false}
              />
              <Text style={styles.interestHint}>{selectedHobbies.length} selected</Text>
              <ScrollView style={styles.interestScroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.interestContent}>
                {INTEREST_GROUPS.map((group) => {
                  const options = group.options.filter((option) => option.includes(interestSearch.trim().toLowerCase()));
                  return options.length > 0 ? (
                    <TagPicker
                      key={group.label}
                      label={group.label}
                      options={options}
                      selected={selectedHobbies}
                      multiple
                      disabled={isFinishing}
                      onChange={(choices) => {
                        setFinishError('');
                        setAnswers((current) => ({ ...current, interests: choices }));
                      }}
                    />
                  ) : null;
                })}
                {!INTEREST_GROUPS.some((group) => group.options.some((option) => option.includes(interestSearch.trim().toLowerCase()))) && (
                  <Text style={styles.interestHint}>No matching hobbies. Try another search or add your own below.</Text>
                )}
                <TagPicker
                  label="Something else?"
                  options={['Other']}
                  selected={showOther ? ['Other'] : []}
                  multiple
                  onChange={(choices) => setShowOther(choices.includes('Other'))}
                />
              {showOther && (
                <AuthInput appearance="outlined"
                  label="Type another interest"
                  value={otherInterest}
                  onChangeText={(text) => {
                    setFinishError('');
                    setOtherInterest(text);
                  }}
                />
              )}
              </ScrollView>
            </>
          )}

          <Button
            title={field === 'interests' ? 'Finish' : 'Continue'}
            onPress={goNext}
            disabled={!canContinue || isFinishing}
          />

          {field === 'profilePicture' && (
            <Text style={styles.halfway}>You’re halfway there!</Text>
          )}

          {isFinishing && <Text>Finishing setup…</Text>}
          {finishError ? <Text accessibilityRole="alert">{finishError}</Text> : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip this question"
          onPress={skipStep}
          disabled={isFinishing}
          style={[styles.pill, styles.skip]}
        >
          <Text style={styles.skipText}>Skip →</Text>
        </Pressable>
      </View>
    </KeyboardSafeView>
  );
}

const styles = StyleSheet.create({
  outlined: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  interestsForm: { justifyContent: 'flex-start', minHeight: 0 },
  interestScroll: { flex: 1, minHeight: 0 },
  interestContent: { paddingBottom: spacing.lg },
  interestHint: { color: colors.text, fontSize: type.label },
  interestSearch: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.round,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: type.body,
    color: colors.text,
    minHeight: 44,
  },
  destination: {
    backgroundColor: colors.fill,
    borderRadius: radius.round,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 44,
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  destinationText: {
    color: colors.text,
    fontSize: type.body,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl * 2,
    paddingBottom: spacing.xl,
    gap: 12,
  },
  form: { flex: 1, justifyContent: 'center', gap: 16 },
  progress: { fontSize: type.label, color: colors.textMuted },
  halfway: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'center',
  },
  question: { fontSize: type.screenTitle, fontWeight: '800', color: colors.text, letterSpacing: -0.6 },
  photoSection: { gap: 12 },
  photo: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignSelf: 'center',
    backgroundColor: colors.fill,
  },
  photoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  placeholderHead: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.textMuted,
  },
  placeholderBody: {
    width: 50,
    height: 25,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    backgroundColor: colors.textMuted,
  },
  pill: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: colors.secondaryFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: { alignSelf: 'flex-start' },
  skip: { alignSelf: 'flex-end' },
  arrow: { fontSize: 22, color: colors.secondaryText },
  skipText: { fontSize: 15, fontWeight: '600', color: colors.secondaryText },
});