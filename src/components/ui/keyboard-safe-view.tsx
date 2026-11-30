import { KeyboardAvoidingView, Platform, StyleSheet, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

// Keeps the thing you're typing in above the on-screen keyboard.
//
// WRAP EVERY SCREEN THAT HAS A TEXT BOX IN THIS. Without it the keyboard
// slides up over the bottom of the screen and covers whatever you were about
// to type into, with no way to scroll it back into view.
//
//   export default function MyScreen() {
//     return (
//       <KeyboardSafeView>
//         <ScrollView keyboardShouldPersistTaps="handled">
//           ...
//         </ScrollView>
//       </KeyboardSafeView>
//     );
//   }
//
// WHY NOT automaticallyAdjustKeyboardInsets
//
// Several screens used that ScrollView prop instead. It works, but it's
// declared in ScrollViewPropsIOS -- it is iOS ONLY, and does nothing at all on
// Android. That's why the keyboard covered things on Android everywhere and on
// iOS only where nobody had added it. Don't use both: on iOS they'd each move
// the content and it would jump twice as far as it should.
//
// WHY NOT react-native-keyboard-controller
//
// Expo's keyboard guide suggests it for forms with lots of inputs, and it is
// nicer -- it follows the keyboard as it animates instead of snapping. But
// it's a native module, so the app would need a development build and everyone
// on the team would have to stop using Expo Go. Worth revisiting together if
// this isn't smooth enough; not worth deciding on your own.
//
// Expo's guide: https://docs.expo.dev/guides/keyboard-handling/

type KeyboardSafeViewProps = {
  children: ReactNode;
  style?: ViewStyle;

  // How far down the screen the content starts, when something sits above it
  // that the keyboard shouldn't push. Most screens don't need it: a Stack
  // header isn't part of the screen, so the screen already starts below it.
  offset?: number;

  // Whether to take the whole screen. True for a normal screen. Set it FALSE
  // for a bottom sheet: those sit under a flex:1 backdrop that pushes them to
  // the bottom, so a full-height wrapper would leave the sheet no room and it
  // would collapse to nothing.
  fill?: boolean;
};

export function KeyboardSafeView({ children, style, offset = 0, fill = true }: KeyboardSafeViewProps) {
  return (
    <KeyboardAvoidingView
      style={[fill && styles.fill, style]}
      // Expo's guide says to set a behaviour on BOTH platforms. iOS pads the
      // bottom; Android shrinks the view, which works with the window resizing
      // that Expo turns on by default. (With softwareKeyboardLayoutMode set to
      // "pan" in app.json, "padding" would fight the pan -- it isn't set.)
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={offset}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
