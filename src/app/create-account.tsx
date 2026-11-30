import { AuthButton as Button } from '@/components/auth-button';
import { authStyles } from '@/components/auth-styles';
import { type ComponentRef, useRef, useState } from 'react';
import { Link } from 'expo-router';
import { Keyboard, ScrollView, Text, View } from 'react-native';

// THEME CODE -- design system. See the note above the styles at the bottom.
import { AuthInput } from '@/components/auth-input';
import { useCheckUsername } from '@/hooks/use-profiles';
import { useSession } from '@/hooks/use-session';
import { KeyboardSafeView } from '@/components/ui';

// The database's rule for usernames (supabase/migrations, profiles.username).
const USERNAME_PATTERN = /^[a-z0-9._]{3,30}$/;

type FieldName = 'email' | 'name' | 'username' | 'password' | 'confirmPassword';
type FieldErrors = Partial<Record<FieldName, string>>;

function validateFields(values: Record<FieldName, string>): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.email.trim()) errors.email = 'Enter your email.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = 'Enter a valid email address.';
  if (!values.name.trim()) errors.name = 'Enter your name.';
  if (!values.username.trim()) errors.username = 'Choose a username.';
  else if (!USERNAME_PATTERN.test(values.username.trim().toLowerCase())) {
    errors.username = 'Use 3 to 30 letters, numbers, dots or underscores.';
  }
  if (!values.password) errors.password = 'Enter a password.';
  else if (values.password.length < 6) errors.password = 'Use at least 6 characters.';
  if (!values.confirmPassword) errors.confirmPassword = 'Confirm your password.';
  else if (values.password !== values.confirmPassword) errors.confirmPassword = 'The passwords do not match.';
  return errors;
}

export default function CreateAccountPage() {
  const { signUp } = useSession();
  const isUsernameAvailable = useCheckUsername();

  // Remember what the person types in each box.
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Message displayed below the button.
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef<Partial<Record<FieldName, number>>>({});
  const values = { email, name, username, password, confirmPassword };
  const errors = { ...(attempted ? validateFields(values) : {}), ...serverErrors };
  const fields = [
    { key: 'email', label: 'Email', setValue: setEmail },
    { key: 'name', label: 'Name', setValue: setName },
    { key: 'username', label: 'Username', setValue: setUsername },
    { key: 'password', label: 'Password', setValue: setPassword },
    { key: 'confirmPassword', label: 'Confirm password', setValue: setConfirmPassword },
  ] as const;

  function showFieldErrors(nextErrors: FieldErrors) {
    const first = fields.find((field) => nextErrors[field.key]);
    if (first) scroll.current?.scrollTo({ y: positions.current[first.key] ?? 0, animated: true });
  }

  // Runs when Create account is pressed.
  async function handleCreateAccount() {
    if (isBusy) return;
    Keyboard.dismiss();
    setAttempted(true);
    setMessage('');
    setServerErrors({});
    const validationErrors = validateFields(values);
    if (Object.keys(validationErrors).length > 0) {
      showFieldErrors(validationErrors);
      return;
    }
    const wantedUsername = username.trim().toLowerCase();

    setIsBusy(true);
    setMessage('');
    try {
      if (!(await isUsernameAvailable(wantedUsername))) {
        const taken = { username: 'That username is taken. Try another.' };
        setServerErrors(taken);
        showFieldErrors(taken);
        setIsBusy(false);
        return;
      }
      const { needsEmailConfirmation } = await signUp({ email: email.trim(), password, username: wantedUsername, name: name.trim() });
      // Without email confirmation, signing up also signs in, and the root
      // layout opens onboarding.
      if (needsEmailConfirmation) {
        setMessage('Check your email to confirm your account, then log in to set up your profile.');
        setIsBusy(false);
      }
    } catch (error) {
      const text = error instanceof Error ? error.message : '';
      if (/already registered|email.*already|already.*email/i.test(text)) {
        const duplicateEmail = { email: 'An account with that email already exists. Log in instead.' };
        setServerErrors(duplicateEmail);
        showFieldErrors(duplicateEmail);
      } else {
        setMessage("Couldn't create the account. Try again.");
      }
      setIsBusy(false);
    }
  }

  return (
    // On iOS the header is see-through, so this keeps the content from starting underneath it.
    <KeyboardSafeView>
      <ScrollView
        ref={scroll}
        keyboardDismissMode="on-drag"
        style={authStyles.screen}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={authStyles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={authStyles.title}>Create an account</Text>

        {fields.map(({ key, label, setValue }) => (
          <View key={key} onLayout={({ nativeEvent }) => { positions.current[key] = nativeEvent.layout.y; }}>
            <AuthInput appearance="outlined"
              label={label}
              value={values[key]}
              onChangeText={(text) => {
                setValue(text);
                setServerErrors((current) => {
                  const next = { ...current };
                  delete next[key];
                  return next;
                });
                setMessage('');
              }}
              isPassword={key === 'password' || key === 'confirmPassword'}
              error={errors[key]}
              disabled={isBusy}
            />
          </View>
        ))}

        <Button
          title={isBusy ? 'Creating account…' : 'Create account'}
          onPress={handleCreateAccount}
          disabled={isBusy}
        />

        <Text style={authStyles.message} accessibilityLiveRegion="polite">
          {message}
        </Text>

        <Link href="/login" style={authStyles.link}>
          Already have an account? Log in
        </Link>
      </ScrollView>
    </KeyboardSafeView>
  );
}
