import { Platform, Switch as NativeSwitch } from 'react-native';

import { colors } from '@/theme';

// The on/off switch (docs/design/components.md#toggle-row): a black track with
// a white thumb when it's on, instead of each platform's own green. Black is
// this design's "on" colour everywhere -- the selected filter pill, the main
// button -- so a switch that's on matches them (docs/design/README.md, rule 2).
//
//   <Switch value={isOn} onValueChange={setIsOn} accessibilityLabel="Pause all" />

type SwitchProps = {
  value: boolean;
  onValueChange?: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

// On the web, react-native-web colours the thumb of a switch that's on with
// its own `activeThumbColor` (teal unless you say otherwise) and ignores
// thumbColor. React Native's types don't know that prop, so it's added here,
// on the web only.
const WEB_THUMB = Platform.OS === 'web' ? ({ activeThumbColor: colors.card } as object) : {};

export function Switch({ value, onValueChange, disabled = false, accessibilityLabel }: SwitchProps) {
  return (
    <NativeSwitch
      {...WEB_THUMB}
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      trackColor={{ false: colors.hairline, true: colors.ink }}
      thumbColor={colors.card}
      // iOS paints the "off" track from this instead of trackColor.false.
      ios_backgroundColor={colors.hairline}
    />
  );
}
