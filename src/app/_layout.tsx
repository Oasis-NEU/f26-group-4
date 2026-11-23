import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';

import { SessionProvider, useSession } from '@/hooks/use-session';
import { queryClient } from '@/lib/query-client';

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <RootStack />
      </SessionProvider>
    </QueryClientProvider>
  );
}

function RootStack() {
  const { user, isLoading, isRecovering } = useSession();

  const needsOnboarding =
    user?.user_metadata.onboarding_pending === true;

  const previewUpload =
    __DEV__ &&
    process.env.EXPO_PUBLIC_PREVIEW_UPLOAD === 'true' &&
    !user;

  // Wait until the saved session has been checked.
  if (isLoading) {
    return null;
  }

  return (
    <Stack>
      <Stack.Protected guard={isRecovering}>
        <Stack.Screen name="reset-password" options={{ title: 'Reset password', headerBackVisible: false, gestureEnabled: false }} />
      </Stack.Protected>

      <Stack.Protected guard={!user && !isRecovering}>
        <Stack.Screen
          name="login"
          options={{ title: 'Log in' }}
        />

        <Stack.Screen
          name="create-account"
          options={{ title: 'Create account' }}
        />

        <Stack.Screen
          name="forgot-password"
          options={{ title: 'Forgot password' }}
        />
      </Stack.Protected>

      <Stack.Protected guard={!!user && needsOnboarding && !isRecovering}>
        <Stack.Screen
          name="onboarding"
          options={{ headerShown: false }}
        />
      </Stack.Protected>

      <Stack.Protected guard={!!user && !needsOnboarding && !isRecovering}>
        <Stack.Screen
          name="edit-profile"
          options={{
            presentation: 'modal',
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="settings"
          options={{ headerShown: false }}
        />
      </Stack.Protected>

      <Stack.Protected
        guard={!isRecovering && (previewUpload || (!!user && !needsOnboarding))}
      >
        <Stack.Screen
          name="(tabs)"
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="upload"
          options={{
            title: 'Upload',
            presentation: 'modal',
          }}
        />
      </Stack.Protected>
    </Stack>
  );
}