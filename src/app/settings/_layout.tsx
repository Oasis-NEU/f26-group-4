import { Stack } from 'expo-router';

import { colors } from '@/theme';

export const unstable_settings = { anchor: 'index' };

// Settings' own Stack, so the settings screens push and swipe back like any
// other stack without the root layout needing to know about each one.
//
// The Stack draws no header. Every screen draws the design's large-title
// header itself instead -- a white back circle above a 32pt title
// (LargeTitleHeader, via SettingsPage) -- so it looks the same on the web as
// on a phone, and the title scrolls with the page
// (docs/design/screens.md, "Settings").
//
// The first screen, index, has no Settings screen under it, so its back
// circle goes to Profile (SettingsPage's `isRoot`). The others go back to the
// screen under them -- index is always there, thanks to the anchor above,
// even when a link opens a settings page directly.
//
// The titles below aren't drawn any more (each screen passes its own to
// SettingsPage); they're left so every screen still has its name here too.
export default function SettingsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, gestureEnabled: true, contentStyle: { backgroundColor: colors.canvas } }}>
      <Stack.Screen name="index" options={{ title: 'Settings' }} />
      <Stack.Screen name="privacy" options={{ title: 'Privacy' }} />
      <Stack.Screen name="close-friends" options={{ title: 'Close friends' }} />
      <Stack.Screen name="blocked" options={{ title: 'Blocked accounts' }} />
      <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
      <Stack.Screen name="account" options={{ title: 'Account' }} />
      <Stack.Screen name="travel" options={{ title: 'Your travel' }} />
      <Stack.Screen name="help" options={{ title: 'Help & about' }} />
    </Stack>
  );
}
