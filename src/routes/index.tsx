import { createFileRoute } from '@tanstack/react-router';
import { HomeView } from '@/eh/views/HomeView';
import { useApp } from '@/eh/AppContext';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'EventHive — Swaminarayan University Events & Passes' },
      { name: 'description', content: 'The official cultural and academic event gateway for Swaminarayan University. Discover symposiums, hackathons, sports tournaments, and galas with digital QR entry passes.' },
      { property: 'og:title', content: 'EventHive — Swaminarayan University' },
      { property: 'og:description', content: 'Discover campus events and claim digital QR entry passes at Swaminarayan University.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: Home,
});

function Home() {
  const a = useApp();
  return <HomeView onNavigate={a.navigateView} onSelectEvent={a.openEvent} onOpenClaimModal={a.openClaim} wishlistIds={a.wishlistIds} onToggleWishlist={(id) => void a.toggleWishlist(id)} activePassCount={a.passes.length} />;
}
