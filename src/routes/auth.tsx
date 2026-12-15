import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { ShieldCheck, Lock, Mail, Phone, User, Hash, Eye, EyeOff, ArrowRight, GraduationCap } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { signInWithIdentifier } from '@/lib/auth.functions';
import { hasAdminRole } from '@/lib/admin-access';
import { normalizePhone } from '@/lib/identifier-login';
import { AVAILABLE_COURSES } from '@/eh/data/eventsData';
import { useApp } from '@/eh/AppContext';
import { DatabaseService } from '@/eh/data/dbStore';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/auth')({
  head: () => ({
    meta: [
      { title: 'Sign In — EventHive | Swaminarayan University' },
      { name: 'description', content: 'Sign in or create your EventHive account to book campus event passes at Swaminarayan University.' },
      { property: 'og:title', content: 'Sign In — EventHive' },
      { property: 'og:description', content: 'Sign in or create your EventHive account to book campus event passes.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: AuthPage,
});

type Mode = 'signin' | 'signup' | 'admin' | 'forgot';
const inputCls = 'w-full pl-10 pr-3 py-2.5 text-sm border border-[#e8e5dc] rounded-xl bg-white outline-none focus:border-[#b8860b]';
const strongPw = (p: string) => p.length >= 8 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /\d/.test(p);

function Field({ icon: Icon, label, error, children }: { icon: any; label: string; error?: string | undefined; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#111116] mb-1.5">{label}</label>
      <div className="relative">
        <Icon className="w-4 h-4 text-[#b8860b] absolute left-3 top-1/2 -translate-y-1/2" />
        {children}
      </div>
      {error && <p className="mt-1 text-[11px] font-semibold text-red-600">{error}</p>}
    </div>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const { refreshAll } = useApp();
  const signInFn = useServerFn(signInWithIdentifier);
  const [mode, setMode] = useState<Mode>('signin');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string; cta?: 'signup' | 'verify' | 'signin' } | null>(null);
  const [showPw, setShowPw] = useState(false);

  // sign in
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // sign up
  const [su, setSu] = useState({ name: '', email: '', phone: '+91 ', password: '', confirm: '', accountType: 'student', age: '', gender: '', roll: '', course: AVAILABLE_COURSES[2], department: '' });
  const [errs, setErrs] = useState<Partial<Record<'name' | 'email' | 'phone' | 'password' | 'confirm' | 'roll' | 'age' | 'gender', string>>>({});

  const doSignIn = async (admin: boolean) => {
    if (busy) return;
    setBusy(true); setMsg(null);
    try {
      const r = await signInFn({ data: { identifier, password } });
      if (r.status === 'INVALID_CREDENTIALS') return setMsg({ kind: 'error', text: 'Email/mobile or password is incorrect. If you already signed up, use Forgot password instead of creating another account.' });
      if (r.status === 'EMAIL_UNCONFIRMED') {
        sessionStorage.setItem('eh_pending_email', r.email);
        return setMsg({ kind: 'error', text: 'Your email is not verified yet. Please complete verification.', cta: 'verify' });
      }
      if (r.status !== 'OK') return setMsg({ kind: 'error', text: 'Sign-in failed. Please try again.' });
      const { error: sessionError } = await supabase.auth.setSession({ access_token: r.access_token, refresh_token: r.refresh_token });
      if (sessionError) return setMsg({ kind: 'error', text: 'Could not complete sign-in. Please try again.' });
      if (admin) {
        const { data: { user } } = await supabase.auth.getUser();
        const { data: roles, error: rolesError } = user
          ? await supabase.from('user_roles').select('role').eq('user_id', user.id)
          : { data: null, error: new Error('Missing signed-in user') };
        if (rolesError || !hasAdminRole(roles)) {
          await supabase.auth.signOut();
          return setMsg({ kind: 'error', text: 'This account is not authorized for administrator access.' });
        }
        void DatabaseService.logActivity({ type: 'login', title: 'Admin Login', description: `Signed in via ${identifier.includes('@') ? 'email' : 'mobile'} on ${navigator.userAgent.includes('Mobi') ? 'mobile' : 'desktop'}.` });
        await refreshAll();
        return navigate({ to: '/admin' });
      }
      void DatabaseService.logActivity({ type: 'login', title: 'Logged In', description: `Signed in via ${identifier.includes('@') ? 'email' : 'mobile'} on ${navigator.userAgent.includes('Mobi') ? 'mobile' : 'desktop'}.` });
      await refreshAll();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return setMsg({ kind: 'error', text: 'Could not confirm your sign-in. Please try again.' });
      navigate({ to: user?.email_confirmed_at ? '/' : '/verify' });
    } catch {
      setMsg({ kind: 'error', text: 'Connection interrupted. Please try signing in again; you do not need to sign up again.' });
    } finally {
      setBusy(false);
    }
  };

  const doSignUp = async () => {
    if (busy) return;
    const e: Partial<Record<'name' | 'email' | 'phone' | 'password' | 'confirm' | 'roll' | 'age' | 'gender', string>> = {};
    if (su.name.trim().length < 2) e.name = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(su.email)) e.email = 'Enter a valid email address.';
    const digits = su.phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) e.phone = 'Enter a valid mobile number with country code.';
    if (!strongPw(su.password)) e.password = 'Use 8+ characters with upper, lower case and a number.';
    if (su.password !== su.confirm) e.confirm = 'Passwords do not match.';
    const ageNum = Number(su.age);
    if (!Number.isInteger(ageNum) || ageNum < 10 || ageNum > 100) e.age = 'Enter your age (10–100).';
    if (!su.gender) e.gender = 'Select your gender.';
    if (su.accountType === 'student' && !su.roll.trim()) e.roll = 'Student ID / GR number is required.';
    setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true); setMsg(null);
    try {
      const normalizedPhone = normalizePhone(su.phone);
      const { data, error } = await supabase.auth.signUp({
        email: su.email.trim().toLowerCase(),
        password: su.password,
        options: {
          emailRedirectTo: `${window.location.origin}/verify`,
          data: { full_name: su.name.trim(), phone: normalizedPhone, account_type: su.accountType, age: Number(su.age), gender: su.gender, roll_number: su.roll.trim(), course: su.course, department: su.department.trim() },
        },
      });
      if (error) return setMsg({ kind: 'error', text: 'We could not create an account with those details. Please check the information or sign in if you already have an account.' });
      if (data.user?.identities?.length === 0) {
        setIdentifier(su.email.trim());
        return setMsg({ kind: 'ok', text: 'If an account already exists, sign in with your password or use Forgot password.', cta: 'signin' });
      }
      sessionStorage.setItem('eh_pending_email', su.email.trim().toLowerCase());
      if (data.session) await refreshAll();
      navigate({ to: data.session && data.user?.email_confirmed_at ? '/' : '/verify' });
    } catch {
      setMsg({ kind: 'error', text: 'Connection interrupted. Your account may have been created. Try signing in before signing up again.', cta: 'signin' });
    } finally {
      setBusy(false);
    }
  };

  const doForgot = async () => {
    if (busy) return;
    setBusy(true); setMsg(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(identifier.trim(), { redirectTo: `${window.location.origin}/reset-password` });
      setMsg(error ? { kind: 'error', text: 'Could not send a reset email. Please try again shortly.' } : { kind: 'ok', text: 'If an account exists for that email, a password reset link has been sent.' });
    } catch {
      setMsg({ kind: 'error', text: 'Connection interrupted. Please try again.' });
    } finally { setBusy(false); }
  };

  const tabs: { id: Mode; label: string }[] = [
    { id: 'signin', label: 'Sign In' },
    { id: 'signup', label: 'Create Account' },
    { id: 'admin', label: 'Admin Login' },
  ];

  return (
    <main className="min-h-[80vh] bg-[#fbfbf9] text-[#111116] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-white border border-[#e8e5dc] rounded-3xl shadow-card-3d overflow-hidden">
        <div className="bg-[#111116] text-white p-6 relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-gold-gradient opacity-20 blur-2xl" />
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-[#fed65b]">
            <ShieldCheck className="w-4 h-4" /> Swaminarayan University • Secure Access
          </div>
          <h1 className="font-serif text-2xl font-bold mt-2">
            {mode === 'signup' ? 'Create your EventHive account' : mode === 'admin' ? 'Administrator Login' : mode === 'forgot' ? 'Reset your password' : 'Welcome back to EventHive'}
          </h1>
          <p className="text-xs text-neutral-400 mt-1">Book passes, save events and manage your campus credentials.</p>
        </div>

        {mode !== 'forgot' && (
          <div className="grid grid-cols-3 border-b border-[#e8e5dc]">
            {tabs.map((t) => (
              <button key={t.id} onClick={() => { setMode(t.id); setMsg(null); }}
                className={`py-3 text-xs font-bold uppercase tracking-wider transition-colors ${mode === t.id ? 'text-[#b8860b] border-b-2 border-[#b8860b] bg-[#fdfaf0]' : 'text-[#62626e] hover:text-[#111116]'}`}>
                {t.label}
              </button>
            ))}
          </div>
        )}

        <div className="p-6 space-y-4">
          {msg && (
            <div role="alert" className={`p-3 rounded-xl border text-xs font-semibold ${msg.kind === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-[#15803d]'}`}>
              {msg.text}
              {msg.cta === 'signup' && (
                <button onClick={() => { setMode('signup'); setMsg(null); setSu((s) => ({ ...s, email: identifier.includes('@') ? identifier : s.email })); }} className="mt-2 block bg-[#111116] text-white px-4 py-2 rounded-lg text-[11px] font-bold uppercase">
                  Create Account
                </button>
              )}
              {msg.cta === 'verify' && (
                <Link to="/verify" className="mt-2 inline-block bg-[#111116] text-white px-4 py-2 rounded-lg text-[11px] font-bold uppercase">Continue Verification</Link>
              )}
              {msg.cta === 'signin' && (
                <Button type="button" onClick={() => { setMode('signin'); setMsg(null); }} className="mt-2">Sign in to existing account</Button>
              )}
            </div>
          )}

          {(mode === 'signin' || mode === 'admin') && (
            <form onSubmit={(e) => { e.preventDefault(); void doSignIn(mode === 'admin'); }} className="space-y-4">
              <Field icon={Mail} label="Email or Mobile Number">
                <input required value={identifier} onChange={(e) => setIdentifier(e.target.value)} className={inputCls} placeholder="you@swaminarayanuniversity.ac.in or +91 98…" autoComplete="username" />
              </Field>
              <Field icon={Lock} label="Password">
                <input required type={showPw ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} autoComplete="current-password" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888894]" aria-label="Toggle password">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </Field>
              <button disabled={busy} className="w-full bg-gold-gradient text-white py-3 rounded-xl text-xs font-bold uppercase tracking-wider shadow-gold-glow disabled:opacity-60 flex items-center justify-center gap-2">
                {busy ? 'Please wait…' : mode === 'admin' ? 'Admin Sign In' : 'Sign In'} <ArrowRight className="w-4 h-4" />
              </button>
              {mode === 'signin' && (
                <button type="button" onClick={() => { setMode('forgot'); setMsg(null); }} className="w-full text-center text-xs font-semibold text-[#b8860b] hover:underline">
                  Forgot password?
                </button>
              )}
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={(e) => { e.preventDefault(); void doForgot(); }} className="space-y-4">
              <Field icon={Mail} label="Registered Email">
                <input required type="email" value={identifier} onChange={(e) => setIdentifier(e.target.value)} className={inputCls} />
              </Field>
              <button disabled={busy} className="w-full bg-[#111116] text-white py-3 rounded-xl text-xs font-bold uppercase tracking-wider disabled:opacity-60">Send Reset Link</button>
              <button type="button" onClick={() => setMode('signin')} className="w-full text-xs font-semibold text-[#62626e]">Back to sign in</button>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={(e) => { e.preventDefault(); void doSignUp(); }} className="space-y-4" noValidate>
              <div className="grid grid-cols-3 gap-2">
                {(['student', 'faculty', 'guest'] as const).map((t) => (
                  <button type="button" key={t} onClick={() => setSu({ ...su, accountType: t })}
                    className={`p-2.5 rounded-xl border text-xs font-bold capitalize ${su.accountType === t ? 'border-[#b8860b] bg-[#fdfaf0] text-[#111116]' : 'border-[#e8e5dc] text-[#62626e]'}`}>
                    {t}
                  </button>
                ))}
              </div>
              <Field icon={User} label="Full Name" error={errs.name}>
                <input value={su.name} onChange={(e) => setSu({ ...su, name: e.target.value })} className={inputCls} autoComplete="name" />
              </Field>
              <Field icon={Mail} label="Email Address" error={errs.email}>
                <input type="email" value={su.email} onChange={(e) => setSu({ ...su, email: e.target.value })} className={inputCls} autoComplete="email" />
              </Field>
              <Field icon={Phone} label="Mobile Number (with country code)" error={errs.phone}>
                <input value={su.phone} onChange={(e) => setSu({ ...su, phone: e.target.value })} className={inputCls} autoComplete="tel" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field icon={User} label="Age" error={errs.age}>
                  <input type="number" inputMode="numeric" min={10} max={100} value={su.age} onChange={(e) => setSu({ ...su, age: e.target.value })} className={inputCls} />
                </Field>
                <Field icon={User} label="Gender" error={errs.gender}>
                  <select value={su.gender} onChange={(e) => setSu({ ...su, gender: e.target.value })} className={inputCls}>
                    <option value="">Select</option>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                    <option>Prefer not to say</option>
                  </select>
                </Field>
              </div>
              {su.accountType !== 'guest' && (
                <>
                  <Field icon={Hash} label={su.accountType === 'student' ? 'Student ID / GR Number' : 'Staff ID (optional)'} error={errs.roll}>
                    <input value={su.roll} onChange={(e) => setSu({ ...su, roll: e.target.value })} className={inputCls + ' font-mono'} />
                  </Field>
                  <Field icon={GraduationCap} label={su.accountType === 'student' ? 'Course' : 'Department'}>
                    {su.accountType === 'student' ? (
                      <select value={su.course} onChange={(e) => setSu({ ...su, course: e.target.value })} className={inputCls}>
                        {AVAILABLE_COURSES.map((c) => <option key={c}>{c}</option>)}
                      </select>
                    ) : (
                      <input value={su.department} onChange={(e) => setSu({ ...su, department: e.target.value })} className={inputCls} />
                    )}
                  </Field>
                </>
              )}
              <Field icon={Lock} label="Password" error={errs.password}>
                <input type="password" value={su.password} onChange={(e) => setSu({ ...su, password: e.target.value })} className={inputCls} autoComplete="new-password" />
              </Field>
              <Field icon={Lock} label="Confirm Password" error={errs.confirm}>
                <input type="password" value={su.confirm} onChange={(e) => setSu({ ...su, confirm: e.target.value })} className={inputCls} autoComplete="new-password" />
              </Field>
              <button disabled={busy} className="w-full bg-gold-gradient text-white py-3 rounded-xl text-xs font-bold uppercase tracking-wider shadow-gold-glow disabled:opacity-60">
                {busy ? 'Creating account…' : 'Create Account & Verify'}
              </button>
              <p className="text-[11px] text-[#62626e] text-center">Verify your email before booking passes. Mobile verification is not required.</p>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
