import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Mail, CheckCircle2, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useApp } from '@/eh/AppContext';

export const Route = createFileRoute('/verify')({
  ssr: false,
  head: () => ({
    meta: [
      { title: 'Verify Your Account — EventHive' },
      { name: 'description', content: 'Verify your email address to activate your EventHive account.' },
      { property: 'og:title', content: 'Verify Your Account — EventHive' },
      { property: 'og:description', content: 'Complete email verification for EventHive.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: VerifyPage,
});

const box = 'bg-white border border-[#e8e5dc] rounded-2xl p-5 space-y-3 shadow-card-elevated';
const otpInput = 'w-full text-center tracking-[0.5em] font-mono text-lg px-3 py-2.5 border border-[#e8e5dc] rounded-xl outline-none focus:border-[#b8860b]';

function VerifyPage() {
  const navigate = useNavigate();
  const app = useApp();
  const [email, setEmail] = useState('');
  const [emailCode, setEmailCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [emailMsg, setEmailMsg] = useState<string | null>(null);

  useEffect(() => {
    setEmail(app.userProfile.email || sessionStorage.getItem('eh_pending_email') || '');
  }, [app.userProfile.email]);

  const emailDone = !!app.userId && app.verification.emailConfirmed;

  useEffect(() => {
    if (app.ready && app.userId && app.isVerified) {
      sessionStorage.removeItem('eh_pending_email');
    }
  }, [app.ready, app.userId, app.isVerified]);

  // Auto-detect confirmation: when the user clicks the email link (any tab) or returns here, refresh status.
  useEffect(() => {
    if (!app.userId || emailDone) return;
    const onFocus = () => void app.refreshAll();
    window.addEventListener('focus', onFocus);
    const t = setInterval(() => void app.refreshAll(), 8000);
    return () => { window.removeEventListener('focus', onFocus); clearInterval(t); };
  }, [app.userId, emailDone, app.refreshAll]);

  const verifyEmail = async () => {
    setBusy(true); setEmailMsg(null);
    const { error } = await supabase.auth.verifyOtp({ email, token: emailCode.trim(), type: 'signup' });
    setBusy(false);
    if (error) return setEmailMsg('That code is invalid or expired. Request a new one or use the link in the email.');
    await app.refreshAll();
  };
  const resendEmail = async () => {
    setBusy(true);
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${window.location.origin}/verify` } });
    setBusy(false);
    setEmailMsg(error ? (/rate|seconds/i.test(error.message) ? 'Please wait a minute before requesting another email.' : 'Could not resend email.') : 'Verification email sent. Check your inbox.');
  };

  return (
    <main className="min-h-[80vh] bg-[#fbfbf9] px-4 py-12">
      <div className="max-w-lg mx-auto space-y-5">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-[10px] font-bold uppercase tracking-wider text-[#b8860b] border border-[#d4af37]/30">
            <ShieldCheck className="w-3.5 h-3.5" /> Account activation
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#111116]">Verify your account</h1>
          <p className="text-sm text-[#62626e]">Your email address must be verified before you can book passes.</p>
        </div>

        <section className={box}>
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm flex items-center gap-2"><Mail className="w-4 h-4 text-[#b8860b]" /> Email verification</h2>
            {emailDone && <span className="text-xs font-bold text-[#15803d] flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Verified</span>}
          </div>
          {!emailDone && (
            <>
              <p className="text-xs text-[#62626e]">We sent a confirmation email to <b>{email || 'your inbox'}</b>. <b>Click the "Confirm your email" link in that email</b> — this page will detect it automatically within a few seconds. If your email contains a code instead, enter it below.</p>
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="w-full px-3 py-2.5 border border-[#e8e5dc] rounded-xl text-sm outline-none focus:border-[#b8860b]" />
              <input inputMode="numeric" maxLength={10} value={emailCode} onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, ''))} placeholder="Email code" className={otpInput} />
              <div className="flex gap-2">
                <button disabled={busy || emailCode.length < 6 || !email} onClick={verifyEmail} className="flex-1 bg-[#111116] text-white py-2.5 rounded-xl text-xs font-bold uppercase disabled:opacity-50">Verify Email</button>
                <button disabled={busy || !email} onClick={resendEmail} className="px-4 py-2.5 rounded-xl border border-[#e8e5dc] text-xs font-bold text-[#b8860b] disabled:opacity-50">Resend</button>
              </div>
              {emailMsg && <p className="text-[11px] font-semibold text-[#62626e]">{emailMsg}</p>}
              {!app.userId && <p className="text-[11px] text-[#62626e]">Already confirmed via the link? <Link to="/auth" className="text-[#b8860b] font-bold">Sign in</Link> to continue.</p>}
            </>
          )}
        </section>

        {app.isVerified && app.userId && (
          <button onClick={() => navigate({ to: '/' })} className="w-full bg-gold-gradient text-white py-3 rounded-xl text-xs font-bold uppercase shadow-gold-glow">
            Account active — Continue to EventHive
          </button>
        )}
      </div>
    </main>
  );
}
