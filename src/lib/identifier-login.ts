import type { SupabaseClient } from '@supabase/supabase-js';

export const normalizePhone = (raw: string) => {
  const digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) return '+' + digits.slice(1).replace(/\D/g, '');
  const d = digits.replace(/\D/g, '');
  return d.length === 10 ? '+91' + d : '+' + d;
};

/** Email credentials belong to Auth, not the editable profile email. */
export async function loginWithIdentifier(
  identifier: string,
  password: string,
  auth: Pick<SupabaseClient['auth'], 'signInWithPassword'>,
  resolvePhone: (phone: string) => Promise<{ email: string | null; failed: boolean }>,
) {
  let email = identifier.trim().toLowerCase();
  if (!email.includes('@')) {
    const resolved = await resolvePhone(normalizePhone(identifier));
    if (resolved.failed) return { status: 'ERROR' as const };
    if (!resolved.email) return { status: 'INVALID_CREDENTIALS' as const };
    email = resolved.email;
  }
  const { data, error } = await auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === 'email_not_confirmed') return { status: 'EMAIL_UNCONFIRMED' as const, email };
    if (error.code === 'invalid_credentials') return { status: 'INVALID_CREDENTIALS' as const };
    return { status: 'ERROR' as const };
  }
  if (!data.session) return { status: 'ERROR' as const };
  return {
    status: 'OK' as const,
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  };
}