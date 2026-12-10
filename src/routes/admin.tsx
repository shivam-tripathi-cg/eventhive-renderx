import { createFileRoute } from '@tanstack/react-router';
import { AdminPortalView } from '@/eh/views/AdminPortalView';
import { useApp } from '@/eh/AppContext';
import { RequireAuth } from '@/eh/AppShell';

export const Route = createFileRoute('/admin')({
  ssr: false,
  head: () => ({ meta: [{ title: 'Admin Portal — EventHive' }, { name: 'description', content: 'EventHive administration dashboard.' }, { name: 'robots', content: 'noindex' }, { property: 'og:title', content: 'Admin Portal — EventHive' }, { property: 'og:description', content: 'EventHive administration dashboard.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: () => <RequireAuth admin><Admin /></RequireAuth>,
});

function Admin() {
  const a = useApp();
  return <AdminPortalView userProfile={a.userProfile} onNavigate={a.navigateView} onSelectEventForPreview={a.openEvent} />;
}
