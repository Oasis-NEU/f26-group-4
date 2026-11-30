import { StyleSheet, Text } from 'react-native';

import { colors, type } from '@/theme';

// A section heading inside a page -- "Places I've been", "Collections",
// "Suggested friends" (docs/design/components.md#section-heading). One
// style so screens stop drifting apart; no "See all" link in the reference.
//
//   <SectionHeading>Collections</SectionHeading>

type SectionHeadingProps = {
  children: string;
};

export function SectionHeading({ children }: SectionHeadingProps) {
  return (
    <Text accessibilityRole="header" style={styles.heading}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontSize: type.heading,
    fontWeight: '700',
    color: colors.text,
  },
});
