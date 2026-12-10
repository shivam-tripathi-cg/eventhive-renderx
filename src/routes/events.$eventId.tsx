import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { EventDetailsView } from '@/eh/views/EventDetailsView';
import { DatabaseService } from '@/eh/data/dbStore';
import { CAMPUS_EVENTS } from '@/eh/data/eventsData';
import { useApp } from '@/eh/AppContext';

export const Route = createFileRoute('/events/$eventId')({
  head: ({ params }) => {
    const e = CAMPUS_EVENTS.find((x) => x.id === params.eventId);
    const title = e ? `${e.title} — EventHive` : 'Event — EventHive';
    const desc = e?.summary ?? 'Event details, schedule and passes at Swaminarayan University.';
    return { meta: [{ title }, { name: 'description', content: desc }, { property: 'og:title', content: title }, { property: 'og:description', content: desc }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] };
  },
  component: EventPage,
});

function EventPage() {
  const { eventId } = Route.useParams();
  const a = useApp();
  const [, force] = useState(0);
  useEffect(() => {
    const h = () => force((n) => n + 1);
    window.addEventListener('eventhive_db_updated', h);
    return () => window.removeEventListener('eventhive_db_updated', h);
  }, []);
  const event = DatabaseService.getEventById(eventId);
  if (!event) {
    if (!DatabaseService.hasLoadedEvents()) return <div className="min-h-[60vh] flex items-center justify-center text-xs text-[#62626e]">Loading event…</div>;
    return (
      <main className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <h1 className="font-serif text-2xl font-bold">Event not found</h1>
        <Link to="/explore" className="text-[#b8860b] font-bold text-sm">Browse all events</Link>
      </main>
    );
  }
  return <EventDetailsView event={event} onNavigate={a.navigateView} onOpenClaimModal={a.openClaim} wishlistIds={a.wishlistIds} onToggleWishlist={(id) => void a.toggleWishlist(id)} userProfile={a.userProfile} />;
}
