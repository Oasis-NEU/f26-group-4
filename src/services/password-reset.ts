import { supabase } from '@/lib/supabase';

// Ask Supabase to email a password-reset link.
export async function requestPasswordReset(
  email: string,
  redirectTo: string,
): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    { redirectTo },
  );

  if (error) {
    throw error;
  }
}