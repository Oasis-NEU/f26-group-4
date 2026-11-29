import { Pressable, StyleSheet } from 'react-native';

import { colors } from '@/theme';

import { Icon } from './icon';

import type { ComponentProps } from 'react';

// A round, borderless icon-only button. Three variants from the design
// system (docs/design/components.md#icon-buttons):
//
//   surface - 40pt, white fill, ink icon. Header buttons (search, saved).
//   ice     - 50pt, ice fill, periwinkle icon. The + beside a primary action.
//   overlay - 32pt, translucent white fill, ink icon. Sitting on a photo.
//
//   <IconButton name="settings" accessibilityLabel="Settings" onPress={...} />
//
// Always a circle, no border, no shadow, no visible label -- so
// accessibilityLabel is required, not optional. The 32 and 40 sizes get
// hitSlop so the tappable area still reaches 44pt; 50 already clears it.
//
// `active` is the one state override the spec calls out by name: a saved
// bookmark keeps theme.ts's existing "saved" look (a butter circle, ink
// icon) instead of the variant's own fill, whatever variant it's on.

type IconButtonVariant = 'surface' | 'ice' | 'overlay';

type IconButtonProps = {
  name: ComponentProps<typeof Icon>['name'];
  variant?: IconButtonVariant;
  active?: boolean;
  onPress?: () => void;
  accessibilityLabel: string;
};

const SIZE: Record<IconButtonVariant, number> = { surface: 40, ice: 50, overlay: 32 };
const ICON_SIZE: Record<IconButtonVariant, number> = { surface: 20, ice: 20, overlay: 16 };
const FILL: Record<IconButtonVariant, string> = { surface: colors.background, ice: colors.ice, overlay: colors.overlay };
const ICON_COLOR: Record<IconButtonVariant, string> = {
  surface: colors.text,
  ice: colors.periwinkleText,
  overlay: colors.overlayIcon,
};
// Only surface and overlay fall short of a 44pt tappable area on their own.
const HIT_SLOP: Record<IconButtonVariant, number | undefined> = { surface: 2, ice: undefined, overlay: 6 };

export function IconButton({ name, variant = 'surface', active = false, onPress, accessibilityLabel }: IconButtonProps) {
  const size = SIZE[variant];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={HIT_SLOP[variant]}
      style={[
        styles.button,
        { width: size, height: size, borderRadius: size / 2 },
        { backgroundColor: active ? colors.saved : FILL[variant] },
      ]}
    >
      <Icon name={name} size={ICON_SIZE[variant]} color={active ? colors.savedIcon : ICON_COLOR[variant]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
