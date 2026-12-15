import React, { useState, useEffect } from 'react';
import { 
  Search, Filter, Calendar, MapPin, Clock, Users, Sparkles, 
  Radio, Check, ArrowRight, Share2, Bookmark, Eye, ExternalLink,
  Camera, Film, Trophy, Code, Award, Heart, Ticket
} from 'lucide-react';
import { CAMPUS_EVENTS, CONCLUDED_EVENTS, EventItem } from '../data/eventsData';
import { Loader } from '../components/Loader';
import { DatabaseService } from '../data/dbStore';

interface ExploreViewProps {
  onNavigate: (view: 'home' | 'explore' | 'details' | 'passes' | 'profile' | 'wishlist') => void;
  onSelectEvent: (event: EventItem) => void;
  onOpenClaimModal: (event: EventItem) => void;
  wishlistIds: string[];
  onToggleWishlist: (eventId: string) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  onNavigate,
  onSelectEvent,
  onOpenClaimModal,
  wishlistIds,
  onToggleWishlist,
}) => {
  const [eventsList, setEventsList] = useState<EventItem[]>(() => DatabaseService.getEvents());
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const PAGE_SIZE = 6; // two rows of three cards
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loaded, setLoaded] = useState<boolean>(() => DatabaseService.hasLoadedEvents());

  useEffect(() => {
    const handleDbUpdate = () => {
      setEventsList(DatabaseService.getEvents());
      setLoaded(DatabaseService.hasLoadedEvents());
    };
    window.addEventListener('eventhive_db_updated', handleDbUpdate);
    return () => window.removeEventListener('eventhive_db_updated', handleDbUpdate);
  }, []);

  // Keyboard shortcut cmd+k / ctrl+k for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('explore-search-input');
        searchInput?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleWishlistClick = (e: React.MouseEvent, eventId: string, eventTitle: string) => {
    e.stopPropagation();
    onToggleWishlist(eventId);
    const isSaved = wishlistIds.includes(eventId);
    setToastMessage(isSaved ? `Removed "${eventTitle}" from Wishlist` : `Saved "${eventTitle}" to Wishlist!`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Filter events from persistent database store
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [searchQuery, activeCategory]);

  const filteredEvents = eventsList.filter((evt) => {
    const matchCategory = activeCategory === 'all' || evt.category === activeCategory;
    const matchQuery = 
      evt.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.venue.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.categoryLabel.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchQuery;
  });

  return (
    <main className="min-h-screen bg-[#fbfbf9] text-[#111116] pb-16">
      {/* Toast notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#111116] text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-semibold animate-in slide-in-from-bottom border border-[#d4af37]/40">
          <Check className="w-4 h-4 text-[#d4af37]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Header & Search Area */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-[#e8e5dc]">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#111116]">
              Explore <span className="font-serif italic font-normal text-[#b8860b]">events</span>
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#62626e] max-w-xl leading-relaxed">
              Fests, workshops, sports and more at Swaminarayan University. Pick an event to see the details and book your free pass.
            </p>
          </div>

          {/* Quick Search Bar with Hotkey */}
          <div className="relative w-full md:w-80">
            <div className="flex items-center bg-white border border-[#e8e5dc] rounded-2xl px-3.5 py-2.5 shadow-sm focus-within:border-[#b8860b] transition-colors">
              <Search className="w-4 h-4 text-[#62626e] shrink-0 mr-2" />
              <input
                id="explore-search-input"
                type="text"
                placeholder="Search events"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent text-xs sm:text-sm outline-none placeholder:text-[#62626e]"
              />
            </div>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pt-5 pb-1 no-scrollbar">
          {[
            { id: 'all', label: 'All' },
            { id: 'cultural', label: 'Cultural' },
            { id: 'tech', label: 'Tech' },
            { id: 'sports', label: 'Sports' },
            { id: 'workshops', label: 'Workshops' },
            { id: 'diplomatic', label: 'MUN' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeCategory === cat.id
                  ? 'bg-gold-gradient text-white shadow-gold-glow'
                  : 'bg-white border border-[#e8e5dc] text-[#2d2d34] hover:border-[#b8860b] hover:bg-[#fbfbf9]'
              }`}
            >
              {cat.label}
              {cat.id === 'all' && (
                <span className="text-[10px] opacity-80 font-mono">
                  ({eventsList.length})
                </span>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Events grid */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mt-3">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#111116]">Upcoming events</h2>
          <span className="text-sm text-[#62626e]">{filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredEvents.slice(0, visibleCount).map((evt) => {
            const isSaved = wishlistIds.includes(evt.id);
            return (
              <article
                key={evt.id}
                onClick={() => onSelectEvent(evt)}
                className="group cursor-pointer bg-white border border-[#e8e5dc] rounded-2xl overflow-hidden shadow-sm hover:shadow-card-3d hover:-translate-y-1 transition-all flex flex-col"
              >
                <div className={`relative h-44 ${evt.bannerImage ? '' : `bg-gradient-to-br ${evt.gradient}`} text-white overflow-hidden`}>
                  {evt.bannerImage && (
                    <>
                      <img src={evt.bannerImage} alt={evt.title} className="absolute inset-0 w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/10" />
                    </>
                  )}
                  <div className="relative z-10 p-3.5 flex items-start justify-between">
                    <span className="bg-white text-[#111116] px-2.5 py-1.5 rounded-xl text-center shadow-sm">
                      <span className="block text-[10px] font-bold uppercase text-[#7b5800] leading-tight">{evt.shortDate.month}</span>
                      <span className="block text-base font-bold leading-none tabular-nums">{evt.shortDate.day}</span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleWishlistClick(e, evt.id, evt.title)}
                      className={`p-2 rounded-full backdrop-blur-sm transition-colors ${isSaved ? 'bg-rose-500 text-white' : 'bg-black/35 text-white hover:bg-black/55'}`}
                      aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                    >
                      <Heart className={`w-4 h-4 ${isSaved ? 'fill-white' : ''}`} />
                    </button>
                  </div>
                  <span className="absolute bottom-3 left-3.5 z-10 text-xs font-semibold px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-sm border border-white/20">
                    {evt.categoryLabel}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col gap-2">
                  <h3 className="font-serif text-lg font-bold text-[#111116] leading-snug group-hover:text-[#7b5800] transition-colors">{evt.title}</h3>
                  <p className="text-sm text-[#62626e] line-clamp-2 leading-relaxed">{evt.summary}</p>
                  <div className="mt-auto pt-3 space-y-1.5 text-xs text-[#2d2d34]">
                    <div className="flex items-center gap-2"><Clock className="w-3.5 h-3.5 text-[#b8860b] shrink-0" />{evt.dateStr} · {evt.time}</div>
                    <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-[#b8860b] shrink-0" /><span className="truncate">{evt.venue}</span></div>
                  </div>
                </div>

                <div className="px-5 py-3 border-t border-[#f4f3ef] flex items-center gap-1.5 text-xs text-[#62626e]">
                  <Users className="w-3.5 h-3.5 text-[#b8860b]" />
                  <span className="font-semibold text-[#111116] tabular-nums">{evt.attendees}</span> attending
                </div>
              </article>
            );
          })}
        </div>
        {!loaded && <Loader text="Loading events…" />}
        {loaded && filteredEvents.length === 0 && (
          <p className="text-sm text-[#62626e] py-12 text-center">No events match your search.</p>
        )}
        {(filteredEvents.length > visibleCount || visibleCount > PAGE_SIZE) && (
          <div className="mt-8 flex justify-center gap-3">
            {filteredEvents.length > visibleCount && (
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="px-6 py-2.5 rounded-full border border-[#d4af37] text-sm font-bold text-[#7b5800] hover:bg-[#fbf3d6] transition-colors"
              >
                View more
              </button>
            )}
            {visibleCount > PAGE_SIZE && (
              <button
                type="button"
                onClick={() => { setVisibleCount(PAGE_SIZE); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className="px-6 py-2.5 rounded-full border border-[#e8e5dc] text-sm font-bold text-[#2d2d34] hover:bg-[#f4f3ef] transition-colors"
              >
                View less
              </button>
            )}
          </div>
        )}
      </section>

      {/* 4. Concluded Campus Events Archive */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 my-14">
        <div className="border-t border-[#e8e5dc] pt-12">
          <div className="mb-6">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#888894]">Campus History & Archives</span>
            <h2 className="font-serif text-2xl font-bold text-[#111116] mt-1">Concluded Past Highlights</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CONCLUDED_EVENTS.map((c) => (
              <article key={c.id} className="bg-white border border-[#e8e5dc] rounded-2xl overflow-hidden shadow-sm flex flex-col">
                <div className={`relative h-44 bg-gradient-to-br ${c.gradient} text-white overflow-hidden`}>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                  <span className="absolute top-3.5 left-3.5 z-10 bg-white text-[#111116] px-2.5 py-1.5 rounded-xl text-xs font-bold shadow-sm">
                    {c.dateLabel.replace('Concluded ', '')}
                  </span>
                  <span className="absolute bottom-3 left-3.5 z-10 text-xs font-semibold px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-sm border border-white/20">
                    {c.category}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col gap-2">
                  <h3 className="font-serif text-lg font-bold text-[#111116] leading-snug">{c.title}</h3>
                  <p className="text-sm text-[#62626e] line-clamp-2 leading-relaxed">{c.desc}</p>
                </div>
                <div className="px-5 py-3 border-t border-[#f4f3ef] flex items-center gap-1.5 text-xs font-semibold text-[#15803d]">
                  <Check className="w-3.5 h-3.5" />
                  <span>{c.badge}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
};
