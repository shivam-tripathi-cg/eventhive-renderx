import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute('/reset-password')({
  ssr: false,
  head: () => ({
    meta: [
      { title: 'Reset Password — EventHive' },
      { name: 'description', content: 'Choose a new password for your EventHive account.' },
      { property: 'og:title', content: 'Reset Password — EventHive' },
      { property: 'og:description', content: 'Choose a new password for your EventHive account.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 8 || !/[A-Z]/.test(pw) || !/\d/.test(pw)) return setMsg('Use 8+ characters with an uppercase letter and a number.');
    if (pw !== pw2) return setMsg('Passwords do not match.');
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setMsg('This reset link is invalid or expired. Request a new one.');
    navigate({ to: '/' });
  };
  return (
    <main className="min-h-[70vh] flex items-center justify-center p-4 bg-[#fbfbf9]">
      <form onSubmit={submit} className="bg-white border border-[#e8e5dc] rounded-3xl p-8 max-w-md w-full space-y-4 shadow-card-3d">
        <h1 className="font-serif text-2xl font-bold text-[#111116]">Set a new password</h1>
        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password" className="w-full px-3 py-2.5 border border-[#e8e5dc] rounded-xl text-sm outline-none focus:border-[#b8860b]" />
        <input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="Confirm password" className="w-full px-3 py-2.5 border border-[#e8e5dc] rounded-xl text-sm outline-none focus:border-[#b8860b]" />
        {msg && <p className="text-xs font-semibold text-red-600">{msg}</p>}
        <button disabled={busy} className="w-full bg-gold-gradient text-white py-3 rounded-xl text-xs font-bold uppercase shadow-gold-glow disabled:opacity-60">Update Password</button>
      </form>
    </main>
  );
}
