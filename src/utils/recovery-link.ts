// Only the reset route may establish a password-recovery session.
export type RecoveryLink =
  | { kind: 'unrelated' }
  | { kind: 'invalid' }
  | { kind: 'empty' }
  | { kind: 'tokens'; accessToken: string; refreshToken: string }
  | { kind: 'code'; code: string };

export function parseRecoveryLink(value: string | null): RecoveryLink {
  if (!value) return { kind: 'unrelated' };
  try {
    const url = new URL(value);
    const path = url.pathname.replace(/\/$/, '');
    if (!path.endsWith('/reset-password') && url.hostname !== 'reset-password') {
      return { kind: 'unrelated' };
    }
    const hash = new URLSearchParams(url.hash.slice(1));
    const get = (name: string) => hash.get(name) ?? url.searchParams.get(name);
    if (get('error') || get('error_code')) return { kind: 'invalid' };
    const code = get('code');
    if (code) return { kind: 'code', code };
    const accessToken = get('access_token');
    const refreshToken = get('refresh_token');
    if (get('type') === 'recovery' && accessToken && refreshToken) {
      return { kind: 'tokens', accessToken, refreshToken };
    }
    if (accessToken || refreshToken || get('type')) return { kind: 'invalid' };
    return { kind: 'empty' };
  } catch {
    return { kind: 'unrelated' };
  }
}
