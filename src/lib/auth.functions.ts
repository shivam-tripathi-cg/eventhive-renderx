import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { loginWithIdentifier, normalizePhone } from './identifier-login';

const OTP_TTL_MIN = 5;
const MAX_SENDS_PER_HOUR = 5;
const MAX_ATTEMPTS = 5;

async function sha256(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Authenticate email directly; phone lookup stays private on the server. */
export const signInWithIdentifier = createServerFn({ method: 'POST' })
  .inputValidator((d: unknown) =>
    z.object({ identifier: z.string().trim().min(3).max(200), password: z.string().min(1).max(200) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { createClient } = await import('@supabase/supabase-js');
    const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
    const pub = createClient(process.env['SUPABASE_URL']!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith('sb_') && h.get('Authorization') === `Bearer ${key}`) h.delete('Authorization');
          h.set('apikey', key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });
    return loginWithIdentifier(data.identifier, data.password, pub.auth, async (phone) => {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const { data: prof, error } = await supabaseAdmin.from('profiles').select('id').eq('phone', phone).maybeSingle();
      if (error || !prof) return { email: null, failed: !!error };
      // Admins can edit profile information; use the actual Auth email for credentials.
      const { data: account, error: accountError } = await supabaseAdmin.auth.admin.getUserById(prof.id);
      return { email: account.user?.email ?? null, failed: !!accountError };
    });
  });

/** Pre-signup duplicate check (email / phone / student id). */
export const checkSignupAvailability = createServerFn({ method: 'POST' })
  .inputValidator((d: unknown) =>
    z.object({ email: z.string().email().max(200), phone: z.string().min(8).max(20), roll: z.string().max(40).optional() }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const phone = normalizePhone(data.phone);
    const [e, p, r] = await Promise.all([
      supabaseAdmin.from('profiles').select('id').eq('email', data.email.trim().toLowerCase()).maybeSingle(),
      supabaseAdmin.from('profiles').select('id').eq('phone', phone).maybeSingle(),
      data.roll ? supabaseAdmin.from('profiles').select('id').ilike('roll_number', data.roll).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    if (e.error || p.error || ('error' in r && r.error)) throw new Error('Could not check account details. Please try again.');
    return { emailTaken: !!e.data, phoneTaken: !!p.data, rollTaken: !!r.data, phone };
  });

export const sendPhoneOtp = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: prof } = await supabaseAdmin.from('profiles').select('phone, phone_verified').eq('id', context.userId).maybeSingle();
    if (!prof?.phone) return { ok: false, error: 'No mobile number on your account.' };
    if (prof.phone_verified) return { ok: true, alreadyVerified: true };

    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await supabaseAdmin.from('phone_otps').select('id', { count: 'exact', head: true }).eq('user_id', context.userId).gte('created_at', since);
    if ((count ?? 0) >= MAX_SENDS_PER_HOUR) return { ok: false, error: 'Too many codes requested. Try again in an hour.' };

    const lovableKey = process.env['LOVABLE_API_KEY'];
    const twilioKey = process.env['TWILIO_API_KEY'];
    const from = process.env['TWILIO_FROM_NUMBER'];
    if (!lovableKey || !twilioKey || !from) {
      return { ok: false, error: 'SMS delivery is not configured yet. Please contact the EventHive administrator.' };
    }

    const random = crypto.getRandomValues(new Uint32Array(1));
    const code = String((random[0] ?? 0) % 1_000_000).padStart(6, '0');
    await supabaseAdmin.from('phone_otps').update({ consumed_at: new Date().toISOString() }).eq('user_id', context.userId).is('consumed_at', null);
    const { error: insErr } = await supabaseAdmin.from('phone_otps').insert({
      user_id: context.userId, phone: prof.phone, code_hash: await sha256(`${context.userId}:${code}`),
      expires_at: new Date(Date.now() + OTP_TTL_MIN * 60_000).toISOString(),
    });
    if (insErr) return { ok: false, error: 'Could not create code.' };

    const res = await fetch('https://connector-gateway.lovable.dev/twilio/Messages.json', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        'X-Connection-Api-Key': twilioKey,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ To: prof.phone, From: from, Body: `Your EventHive verification code is ${code}. It expires in ${OTP_TTL_MIN} minutes.` }),
    });
    if (!res.ok) {
      console.error(`Twilio send failed [${res.status}]: ${await res.text()}`);
      return { ok: false, error: 'SMS could not be sent. Please try again shortly.' };
    }
    return { ok: true };
  });

export const verifyPhoneOtp = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ code: z.string().regex(/^\d{6}$/) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: otp } = await supabaseAdmin
      .from('phone_otps').select('*').eq('user_id', context.userId).is('consumed_at', null)
      .order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (!otp) return { ok: false, error: 'No active code. Request a new one.' };
    if (new Date(otp.expires_at) < new Date()) return { ok: false, error: 'Code expired. Request a new one.' };
    if (otp.attempts >= MAX_ATTEMPTS) return { ok: false, error: 'Too many attempts. Request a new code.' };
    const match = (await sha256(`${context.userId}:${data.code}`)) === otp.code_hash;
    if (!match) {
      await supabaseAdmin.from('phone_otps').update({ attempts: otp.attempts + 1 }).eq('id', otp.id);
      return { ok: false, error: 'Incorrect code.' };
    }
    await supabaseAdmin.from('phone_otps').update({ consumed_at: new Date().toISOString() }).eq('id', otp.id);
    await supabaseAdmin.from('profiles').update({ phone_verified: true }).eq('id', context.userId).eq('phone', otp.phone);
    return { ok: true };
  });
