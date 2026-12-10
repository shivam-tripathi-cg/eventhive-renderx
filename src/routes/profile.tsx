import { createFileRoute } from '@tanstack/react-router';
import { ProfileView } from '@/eh/views/ProfileView';
import { useApp } from '@/eh/AppContext';
import { RequireAuth } from '@/eh/AppShell';

export const Route = createFileRoute('/profile')({
  ssr: false,
  head: () => ({ meta: [{ title: 'My Profile — EventHive' }, { name: 'description', content: 'Manage your EventHive profile and activity.' }, { property: 'og:title', content: 'My Profile — EventHive' }, { property: 'og:description', content: 'Manage your EventHive profile and activity.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: () => <RequireAuth><Profile /></RequireAuth>,
});

function Profile() {
  const a = useApp();
  return <ProfileView userProfile={a.userProfile} onNavigate={a.navigateView} onUpdateProfile={(p) => void a.updateProfile(p).then((err) => a.showToast(err ?? `Profile updated for ${p.name}.`))} />;
}
