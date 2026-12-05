import { Pressable, StyleSheet } from 'react-native';

import { borderWidth, colors } from '@/theme';

import { Icon } from './icon';

import type { ComponentProps } from 'react';

// A round icon-only button. Three variants from the design system
// (docs/design/components.md#icon-buttons), and one of the app's own:
//
//   surface  - 40pt, white fill, ink icon. Header buttons (search, saved).
//   ice      - 50pt, ice fill, periwinkle icon. The + beside a primary action.
//   overlay  - 32pt, translucent white fill, ink icon. Sitting on a photo.
//   floating - surface with the search field's hairline round it, so a white
//              button still stands out on the Map's pale base map.
//
//   <IconButton name="settings" accessibilityLabel="Settings" onPress={...} />
//
// Always a circle, with no shadow and no visible label -- so
// accessibilityLabel is required, not optional. Only `floating` has a border.
// The 32 and 40 sizes get hitSlop so the tappable area still reaches 44pt;
// 50 already clears it.
//
// `active` is the one state override the spec calls out by name: a saved
// bookmark keeps theme.ts's existing "saved" look (a butter circle, ink
// icon) instead of the variant's own fill, whatever variant it's on.

type IconButtonVariant = 'surface' | 'ice' | 'overlay' | 'floating';

type IconButtonProps = {
  name: ComponentProps<typeof Icon>['name'];
  variant?: IconButtonVariant;
  active?: boolean;
  onPress?: () => void;
  accessibilityLabel: string;
};

// How big each variant is, its border included, for lining other things up with one.
export const ICON_BUTTON_SIZE: Record<IconButtonVariant, number> = {
  surface: 40,
  ice: 50,
  overlay: 32,
  floating: 40 + borderWidth.hairline * 2,
};
const ICON_SIZE: Record<IconButtonVariant, number> = { surface: 20, ice: 20, overlay: 16, floating: 20 };
const FILL: Record<IconButtonVariant, string> = {
  // `card`, not `background`: these are white controls SITTING ON the page,
  // so they stay white now the page itself is creme.
  surface: colors.card,
  ice: colors.ice,
  overlay: colors.overlay,
  floating: colors.card,
};
const ICON_COLOR: Record<IconButtonVariant, string> = {
  surface: colors.text,
  ice: colors.periwinkleText,
  overlay: colors.overlayIcon,
  floating: colors.text,
};
// Only ice reaches a 44pt tappable area on its own.
const HIT_SLOP: Record<IconButtonVariant, number | undefined> = { surface: 2, ice: undefined, overlay: 6, floating: 1 };

export function IconButton({ name, variant = 'surface', active = false, onPress, accessibilityLabel }: IconButtonProps) {
  const size = ICON_BUTTON_SIZE[variant];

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
        variant === 'floating' && styles.ring,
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
  ring: {
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
  },
});
