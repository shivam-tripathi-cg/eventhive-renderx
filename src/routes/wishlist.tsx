import { createFileRoute } from '@tanstack/react-router';
import { WishlistView } from '@/eh/views/WishlistView';
import { DatabaseService } from '@/eh/data/dbStore';
import { useApp } from '@/eh/AppContext';
import { RequireAuth } from '@/eh/AppShell';

export const Route = createFileRoute('/wishlist')({
  ssr: false,
  head: () => ({ meta: [{ title: 'My Wishlist — EventHive' }, { name: 'description', content: 'Events you saved on EventHive.' }, { property: 'og:title', content: 'My Wishlist — EventHive' }, { property: 'og:description', content: 'Events you saved on EventHive.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: () => <RequireAuth><Wishlist /></RequireAuth>,
});

function Wishlist() {
  const a = useApp();
  const events = DatabaseService.getEvents().filter((e) => a.wishlistIds.includes(e.id));
  return <WishlistView wishlistEvents={events} onToggleWishlist={(id) => void a.toggleWishlist(id)} onSelectEvent={a.openEvent} onOpenClaimModal={a.openClaim} onNavigate={a.navigateView} />;
}
