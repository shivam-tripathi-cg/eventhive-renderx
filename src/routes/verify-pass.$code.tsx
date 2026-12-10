import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ShieldCheck, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute('/verify-pass/$code')({
  ssr: false,
  head: () => ({ meta: [{ title: 'Pass Verification — EventHive' }, { name: 'description', content: 'Verify an EventHive digital entry pass.' }, { name: 'robots', content: 'noindex' }, { property: 'og:title', content: 'Pass Verification — EventHive' }, { property: 'og:description', content: 'Verify an EventHive digital entry pass.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: VerifyPass,
});

function VerifyPass() {
  const { code } = Route.useParams();
  const [state, setState] = useState<'loading' | 'invalid' | { event_title: string; holder_name: string; is_checked_in: boolean; pass_id: string }>('loading');
  useEffect(() => {
    supabase.rpc('verify_pass', { _pass_id: code }).then(({ data }) => setState(data && data[0] ? (data[0] as any) : 'invalid'));
  }, [code]);
  return (
    <main className="min-h-[70vh] flex items-center justify-center p-4 bg-[#fbfbf9]">
      <div className="bg-white border border-[#e8e5dc] rounded-3xl p-8 max-w-md w-full text-center space-y-3 shadow-card-3d">
        {state === 'loading' && <p className="text-sm text-[#62626e]">Checking pass…</p>}
        {state === 'invalid' && (<><XCircle className="w-12 h-12 text-red-600 mx-auto" /><h1 className="font-serif text-2xl font-bold">Invalid Pass</h1><p className="text-sm text-[#62626e]">No EventHive pass matches <code>{code}</code>.</p></>)}
        {typeof state === 'object' && (
          <>
            <ShieldCheck className="w-12 h-12 text-[#15803d] mx-auto" />
            <h1 className="font-serif text-2xl font-bold">Valid EventHive Pass</h1>
            <p className="font-mono text-xs text-[#b8860b]">{state.pass_id}</p>
            <p className="text-sm font-semibold">{state.event_title}</p>
            <p className="text-sm text-[#62626e]">Holder: {state.holder_name}</p>
            <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold ${state.is_checked_in ? 'bg-amber-50 text-[#b8860b]' : 'bg-emerald-50 text-[#15803d]'}`}>{state.is_checked_in ? 'Already checked in' : 'Not yet checked in'}</span>
          </>
        )}
        <div><Link to="/" className="text-xs font-bold text-[#b8860b]">EventHive Home</Link></div>
      </div>
    </main>
  );
}
