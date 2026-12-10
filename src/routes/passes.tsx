import { createFileRoute } from '@tanstack/react-router';
import { MyPassesView } from '@/eh/views/MyPassesView';
import { useApp } from '@/eh/AppContext';
import { RequireAuth } from '@/eh/AppShell';

export const Route = createFileRoute('/passes')({
  ssr: false,
  head: () => ({ meta: [{ title: 'My Passes — EventHive' }, { name: 'description', content: 'Your digital QR entry passes for Swaminarayan University events.' }, { property: 'og:title', content: 'My Passes — EventHive' }, { property: 'og:description', content: 'Your digital QR entry passes.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: () => <RequireAuth><Passes /></RequireAuth>,
});

function Passes() {
  const a = useApp();
  return <MyPassesView passes={a.passes} userProfile={a.userProfile} onNavigate={a.navigateView} onRefreshPasses={() => { void a.refreshAll(); a.showToast('Passes synced with EventHive.'); }} />;
}
