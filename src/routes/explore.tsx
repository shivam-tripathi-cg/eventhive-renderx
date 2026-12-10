import { createFileRoute } from '@tanstack/react-router';
import { ExploreView } from '@/eh/views/ExploreView';
import { useApp } from '@/eh/AppContext';

export const Route = createFileRoute('/explore')({
  head: () => ({
    meta: [
      { title: 'Explore Events — EventHive' },
      { name: 'description', content: 'Browse cultural, tech, sports, workshop and diplomatic events at Swaminarayan University.' },
      { property: 'og:title', content: 'Explore Campus Events — EventHive' },
      { property: 'og:description', content: 'Browse and filter every upcoming event at Swaminarayan University.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: Explore,
});

function Explore() {
  const a = useApp();
  return <ExploreView onNavigate={a.navigateView} onSelectEvent={a.openEvent} onOpenClaimModal={a.openClaim} wishlistIds={a.wishlistIds} onToggleWishlist={(id) => void a.toggleWishlist(id)} />;
}
