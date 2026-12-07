import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { loginWithIdentifier } from './identifier-login';

const session = { access_token: 'test-access', refresh_token: 'test-refresh' };
const authWith = (result: unknown) => ({ signInWithPassword: vi.fn().mockResolvedValue(result) }) as unknown as Pick<SupabaseClient['auth'], 'signInWithPassword'>;

describe('signup account login regressions', () => {
  it('logs in with verified email even when the profile lookup is unavailable', async () => {
    const auth = authWith({ data: { session }, error: null });
    const lookup = vi.fn().mockRejectedValue(new Error('profile unavailable'));
    const result = await loginWithIdentifier(' New.Student@Example.com ', 'original-password', auth, lookup);
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'new.student@example.com', password: 'original-password' });
    expect(lookup).not.toHaveBeenCalled();
    expect(result.status).toBe('OK');
  });

  it('uses the resolved Auth email for mobile login', async () => {
    const auth = authWith({ data: { session }, error: null });
    const lookup = vi.fn().mockResolvedValue({ email: 'actual.auth@example.com', failed: false });
    expect((await loginWithIdentifier('9876543210', 'original-password', auth, lookup)).status).toBe('OK');
    expect(lookup).toHaveBeenCalledWith('+919876543210');
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'actual.auth@example.com', password: 'original-password' });
  });

  it('does not report a lookup failure as a missing account', async () => {
    const auth = authWith({ data: { session }, error: null });
    expect((await loginWithIdentifier('9876543210', 'password', auth, async () => ({ email: null, failed: true }))).status).toBe('ERROR');
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('keeps unconfirmed accounts on verification instead of claiming they are missing', async () => {
    const auth = authWith({ data: { session: null }, error: { code: 'email_not_confirmed' } });
    expect(await loginWithIdentifier('student@example.com', 'password', auth, vi.fn())).toEqual({ status: 'EMAIL_UNCONFIRMED', email: 'student@example.com' });
  });

  it('rejects an auth response without a session', async () => {
    const auth = authWith({ data: { session: null }, error: null });
    expect((await loginWithIdentifier('student@example.com', 'password', auth, vi.fn())).status).toBe('ERROR');
  });

  it('does not disclose account existence on invalid credentials', async () => {
    const auth = authWith({ data: { session: null }, error: { code: 'invalid_credentials' } });
    expect((await loginWithIdentifier('student@example.com', 'wrong-password', auth, vi.fn())).status).toBe('INVALID_CREDENTIALS');
  });
});