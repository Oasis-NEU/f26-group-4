import { router, type Href } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/ui';
import { colors, letterSpacing, lineHeight, spacing, TOP_BUFFER, type } from '@/theme';

// The "large title" header from the design (docs/design/components.md#headers):
// a white back circle, then the screen's name 16pt below it in the 32pt
// screen-title style, at the page margin. A screen draws it at the top of its
// own scrolling content, with the Stack's header turned off, so the title
// scrolls away with the page and looks the same on the web as on a phone.
//
//   <LargeTitleHeader title="Privacy" fallbackHref="/settings" />

type LargeTitleHeaderProps = {
  title: string;
  // Where Back goes when there's no history to go back through -- a refreshed
  // browser tab, or a link straight to this screen.
  fallbackHref: Href;
  backLabel?: string;
};

export function LargeTitleHeader({ title, fallbackHref, backLabel = 'Back' }: LargeTitleHeaderProps) {
  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(fallbackHref);
    }
  }

  return (
    <View style={styles.header}>
      <IconButton name="back" variant="surface" accessibilityLabel={backLabel} onPress={goBack} />
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // 8pt below the status bar, like every page's first content (TOP_BUFFER).
  header: {
    alignItems: 'flex-start',
    gap: spacing.lg,
    paddingTop: TOP_BUFFER,
  },
  title: {
    fontSize: type.largeTitle,
    lineHeight: lineHeight.largeTitle,
    fontWeight: '800',
    letterSpacing: letterSpacing.largeTitle,
    color: colors.text,
  },
});
