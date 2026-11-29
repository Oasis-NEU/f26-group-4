import { useMutation } from '@tanstack/react-query';
import { requestPasswordReset } from '@/services/password-reset';

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: ({ email, redirectTo }: { email: string; redirectTo: string }) =>
      requestPasswordReset(email, redirectTo),
    retry: false,
  });
}
