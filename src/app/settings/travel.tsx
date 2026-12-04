import { StyleSheet, Text } from 'react-native';

import { OptionPills } from '@/components/option-pills';
import { SettingsPage, SettingsPills, SettingsSection } from '@/components/settings-page';
import { SettingsGroup, SettingsRow } from '@/components/settings-row';
import { useProfile, useUpdateProfile } from '@/hooks/use-profiles';
import { useUserId } from '@/hooks/use-session';
import { colors, type } from '@/theme';
import type { TravelGoal } from '@/types/profile';

const CURRENT_YEAR = new Date().getFullYear();

const METRIC_OPTIONS: { value: TravelGoal['metric']; label: string }[] = [
  { value: 'countries', label: 'Countries' },
  { value: 'cities', label: 'Cities' },
  { value: 'places', label: 'Places' },
];

const TARGET_OPTIONS: { value: '3' | '5' | '10'; label: string }[] = [
  { value: '3', label: '3' },
  { value: '5', label: '5' },
  { value: '10', label: '10' },
];

export default function TravelScreen() {
  const userId = useUserId();
  const { data: profile } = useProfile(userId);
  const updateProfile = useUpdateProfile();

  if (!profile) return null;

  const savedGoal: TravelGoal = profile.goals?.find((g) => g.year === CURRENT_YEAR) ?? {
    year: CURRENT_YEAR,
    metric: 'countries',
    target: 3,
  };
  // While a change is saving, show it already. If saving fails, the saved goal comes back.
  const goal = (updateProfile.isPending ? updateProfile.variables.goals?.[0] : undefined) ?? savedGoal;

  function saveGoal(next: TravelGoal) {
    // Goals are saved one per year, so this only touches this year's.
    updateProfile.mutate({ goals: [next] });
  }

  return (
    <SettingsPage title="Your travel">
      <SettingsSection title={`${CURRENT_YEAR} goal`}>
        <SettingsPills label="Track">
          <OptionPills options={METRIC_OPTIONS} selected={goal.metric} onSelect={(metric) => saveGoal({ ...goal, metric })} />
        </SettingsPills>
        <SettingsPills label="Target" hint="Shown on the Badges tab. Progress is calculated from your posts.">
          <OptionPills
            options={TARGET_OPTIONS}
            selected={String(goal.target) as '3' | '5' | '10'}
            onSelect={(target) => saveGoal({ ...goal, target: Number(target) })}
          />
        </SettingsPills>
        {updateProfile.isError && <Text style={styles.error}>Couldn&apos;t save. Try again.</Text>}
      </SettingsSection>

      <SettingsSection title="Units">
        <SettingsGroup>
          <SettingsRow title="Distance units" subtitle="TBD" />
        </SettingsGroup>
      </SettingsSection>
    </SettingsPage>
  );
}

const styles = StyleSheet.create({
  // There's no red in the design system; this is the darkened pink AuthInput
  // already uses for errors.
  error: {
    color: colors.roseText,
    fontSize: type.label,
  },
});
