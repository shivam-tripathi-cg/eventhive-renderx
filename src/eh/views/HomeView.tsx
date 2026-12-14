import React, { useState, useEffect } from 'react';
import { Calendar, Ticket, Bookmark, Clock, MapPin, Users, Heart, ArrowRight, CalendarClock } from 'lucide-react';
import { EventItem } from '../data/eventsData';
import { DatabaseService } from '../data/dbStore';

type ViewName = 'home' | 'explore' | 'details' | 'passes' | 'profile' | 'wishlist';

interface HomeViewProps {
  onNavigate: (view: ViewName) => void;
  onSelectEvent: (event: EventItem) => void;
  onOpenClaimModal: (event: EventItem) => void;
  wishlistIds: string[];
  onToggleWishlist: (eventId: string) => void;
  activePassCount?: number;
}

const FEATURED_ID = 'thanganat-5';

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  onSelectEvent,
  wishlistIds,
  onToggleWishlist,
  activePassCount = 0,
}) => {
  const [eventsList, setEventsList] = useState<EventItem[]>(() => DatabaseService.getEvents());

  useEffect(() => {
    const handleDbUpdate = () => setEventsList(DatabaseService.getEvents());
    window.addEventListener('eventhive_db_updated', handleDbUpdate);
    return () => window.removeEventListener('eventhive_db_updated', handleDbUpdate);
  }, []);

  const featured = eventsList.find((e) => e.id === FEATURED_ID);
  const others = eventsList.filter((e) => e.id !== FEATURED_ID);
  const upcoming = others.slice(0, 4);
  const nextEvent = eventsList[0];

  const openFeatured = () => (featured ? onNavigate('details') : undefined);

  const summaryCards = [
    {
      key: 'events',
      icon: Calendar,
      value: String(eventsList.length),
      label: 'Upcoming events',
      onClick: () => onNavigate('explore'),
    },
    {
      key: 'passes',
      icon: Ticket,
      value: String(activePassCount),
      label: 'Your passes',
      onClick: () => onNavigate('passes'),
    },
    {
      key: 'saved',
      icon: Bookmark,
      value: String(wishlistIds.length),
      label: 'Saved events',
      onClick: () => onNavigate('wishlist'),
    },
    {
      key: 'next',
      icon: CalendarClock,
      value: nextEvent ? `${nextEvent.shortDate.month} ${nextEvent.shortDate.day}` : '—',
      label: nextEvent ? nextEvent.title : 'Next event',
      onClick: () => (nextEvent ? onSelectEvent(nextEvent) : onNavigate('explore')),
    },
  ];

  return (
    <main className="min-h-screen bg-[#fbfbf9] text-[#111116] pb-14">
      {/* Hero */}
      <section className="pt-10 pb-10 md:pt-14 md:pb-12 px-4 sm:px-6 lg:px-8 max-w-[1440px] mx-auto text-center">
        <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#111116] max-w-3xl mx-auto leading-[1.15]">
          Discover what&apos;s <span className="italic font-normal text-[#b8860b]">happening</span> on campus
        </h1>
        <p className="mt-4 text-sm sm:text-base text-[#62626e] max-w-xl mx-auto">
          Browse events and book your QR entry pass.
        </p>

        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto">
          {summaryCards.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.key}
                type="button"
                onClick={c.onClick}
                className="group text-left bg-white border border-[#e8e5dc] rounded-2xl p-4 shadow-sm hover:border-[#d4af37] hover:shadow-md hover:-translate-y-0.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]"
              >
                <Icon className="w-4 h-4 text-[#b8860b]" />
                <div className="font-serif text-2xl sm:text-3xl font-bold text-[#111116] tabular-nums mt-2 leading-none">
                  {c.value}
                </div>
                <div className="text-xs text-[#62626e] mt-1.5 truncate group-hover:text-[#7b5800] transition-colors">{c.label}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Happening now */}
      {featured && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 my-6">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#111116] mb-4">
            <span className="relative inline-block px-1 -mx-1">
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-2.5 sm:h-3 bg-[#fed65b]/80 rounded-sm" />
              <span className="relative">Happening now</span>
            </span>
          </h2>

          <div
            onClick={openFeatured}
            className="group cursor-pointer bg-white border border-[#e8e5dc] rounded-3xl overflow-hidden shadow-card-elevated hover:shadow-card-3d transition-all grid grid-cols-1 lg:grid-cols-5"
          >
            {/* Banner */}
            <div className={`lg:col-span-2 relative min-h-[220px] sm:min-h-[280px] ${featured.bannerImage ? '' : `bg-gradient-to-br ${featured.gradient}`} text-white overflow-hidden`}>
              {featured.bannerImage && (
                <>
                  <img src={featured.bannerImage} alt={featured.title} className="absolute inset-0 w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/10" />
                </>
              )}
              <div className="relative z-10 h-full p-5 flex flex-col justify-between">
                <div className="flex items-start justify-between">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-sm border border-white/20">
                    {featured.categoryLabel}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onToggleWishlist(featured.id); }}
                    className={`p-2 rounded-full backdrop-blur-md transition-colors ${wishlistIds.includes(featured.id) ? 'bg-rose-500 text-white' : 'bg-black/40 text-white hover:bg-black/60'}`}
                    aria-label={wishlistIds.includes(featured.id) ? 'Remove from wishlist' : 'Save to wishlist'}
                  >
                    <Heart className={`w-4 h-4 ${wishlistIds.includes(featured.id) ? 'fill-white' : ''}`} />
                  </button>
                </div>
                <div className="bg-white text-[#111116] self-start px-3 py-2 rounded-xl text-center shadow-md">
                  <span className="block text-[11px] font-bold uppercase tracking-wide text-[#7b5800] leading-tight">{featured.shortDate.month}</span>
                  <span className="block font-serif text-2xl font-bold leading-none tabular-nums">{featured.shortDate.day}</span>
                </div>
              </div>
            </div>

            {/* Details */}
            <div className="lg:col-span-3 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <h3 className="font-serif text-2xl sm:text-4xl font-bold text-[#111116] leading-tight group-hover:text-[#7b5800] transition-colors">
                  {featured.title}
                </h3>
                <p className="text-sm text-[#62626e] leading-relaxed line-clamp-3 max-w-xl">{featured.summary}</p>
                <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-[#2d2d34]">
                  <li className="flex items-center gap-2.5"><Clock className="w-4 h-4 text-[#b8860b] shrink-0" />{featured.dateStr} · {featured.time}</li>
                  <li className="flex items-center gap-2.5"><MapPin className="w-4 h-4 text-[#b8860b] shrink-0" /><span className="truncate">{featured.venue}</span></li>
                  <li className="flex items-center gap-2.5"><Users className="w-4 h-4 text-[#b8860b] shrink-0" />{featured.attendees} going</li>
                </ul>
              </div>
              <div>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); openFeatured(); }}
                  className="bg-gold-gradient text-white px-6 py-3 rounded-full text-sm font-bold shadow-gold-glow hover:opacity-95 transition-all inline-flex items-center gap-2"
                >
                  View details <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Upcoming events */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="flex items-end justify-between mb-6">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#111116]">Upcoming events</h2>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="text-sm font-semibold text-[#7b5800] hover:underline flex items-center gap-1"
          >
            View all <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {upcoming.map((evt) => {
            const isSaved = wishlistIds.includes(evt.id);
            const spotsLeft = typeof evt.capacity === 'number' ? Math.max(evt.capacity - evt.attendees, 0) : null;
            return (
              <article
                key={evt.id}
                onClick={() => onSelectEvent(evt)}
                className="group cursor-pointer bg-white border border-[#e8e5dc] rounded-2xl overflow-hidden shadow-sm hover:shadow-card-3d hover:-translate-y-1 transition-all flex flex-col"
              >
                <div className={`relative h-36 ${evt.bannerImage ? '' : `bg-gradient-to-br ${evt.gradient}`} text-white overflow-hidden`}>
                  {evt.bannerImage && (
                    <>
                      <img src={evt.bannerImage} alt={evt.title} className="absolute inset-0 w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />
                    </>
                  )}
                  <div className="relative z-10 p-3 flex items-start justify-between">
                    <span className="bg-white text-[#111116] px-2 py-1 rounded-lg text-center shadow-sm">
                      <span className="block text-[10px] font-bold uppercase text-[#7b5800] leading-tight">{evt.shortDate.month}</span>
                      <span className="block text-sm font-bold leading-none tabular-nums">{evt.shortDate.day}</span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onToggleWishlist(evt.id); }}
                      className={`p-1.5 rounded-full backdrop-blur-sm transition-colors ${isSaved ? 'bg-rose-500 text-white' : 'bg-black/35 text-white hover:bg-black/55'}`}
                      aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-white' : ''}`} />
                    </button>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col gap-2">
                  <span className="text-xs font-semibold text-[#7b5800]">{evt.categoryLabel}</span>
                  <h3 className="font-serif font-bold text-base text-[#111116] leading-snug group-hover:text-[#7b5800] transition-colors">{evt.title}</h3>
                  <div className="mt-auto pt-2 space-y-1 text-xs text-[#62626e]">
                    <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-[#b8860b] shrink-0" />{evt.time}</div>
                    <div className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-[#b8860b] shrink-0" /><span className="truncate">{evt.venue}</span></div>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-[#f4f3ef] flex items-center justify-between text-xs">
                  <span className="text-[#62626e]">{spotsLeft !== null ? `${spotsLeft} spots left` : `${evt.attendees} going`}</span>
                  <span className="font-semibold text-[#7b5800]">Details →</span>
                </div>
              </article>
            );
          })}
        </div>
        {upcoming.length === 0 && <p className="text-sm text-[#62626e] py-8 text-center">No upcoming events yet.</p>}
      </section>
    </main>
  );
};
