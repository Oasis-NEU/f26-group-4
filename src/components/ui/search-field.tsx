import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { borderWidth, colors, radius, spacing, type } from '@/theme';

import { Icon } from './icon';

// The search box (docs/design/components.md#search-field): a white oval with a
// hairline around it and a search icon, sitting on the canvas. The only thing
// that tells it apart from the page is that line, so there's no shadow.
//
//   <SearchField value={query} onChangeText={setQuery} placeholder="Search places" />
//
// The placeholder should say what you're searching ("Search your places"),
// and it doubles as the screen-reader label.

type SearchFieldProps = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onSubmit?: () => void; // the keyboard's "search" key
  // Off by default. Turn on 'words' where what's typed can become a name --
  // Edit profile's city search adds a new city under exactly what you typed.
  autoCapitalize?: TextInputProps['autoCapitalize'];
};

export function SearchField({ value, onChangeText, placeholder = 'Search', onSubmit, autoCapitalize = 'none' }: SearchFieldProps) {
  return (
    <View style={styles.field}>
      <Icon name="search" size={18} color={colors.textMuted} />
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={placeholder}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        clearButtonMode="while-editing"
        returnKeyType="search"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    // 10pt between the icon and the text, from the reference. There's no token
    // for it: the spacing scale goes 8, 12.
    gap: 10,
    minHeight: 46,
    backgroundColor: colors.card,
    borderWidth: borderWidth.hairline,
    borderColor: colors.hairline,
    borderRadius: radius.round,
    paddingHorizontal: spacing.lg,
  },
  input: {
    flex: 1,
    fontSize: type.body,
    color: colors.text,
    // The field's own height does the centring; the input's default padding
    // would push the text off-centre on Android.
    paddingVertical: 0,
  },
});
