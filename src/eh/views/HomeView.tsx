import React, { useState, useEffect } from 'react';
import { Compass, Ticket, QrCode, ScanLine, Clock, MapPin, Users, Heart, ArrowRight, Music2, Calendar, Trophy, Coffee, Droplet, Lock, PartyPopper } from 'lucide-react';
import { Loader } from '../components/Loader';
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

  const [loaded, setLoaded] = useState<boolean>(() => DatabaseService.hasLoadedEvents());

  useEffect(() => {
    const handleDbUpdate = () => { setEventsList(DatabaseService.getEvents()); setLoaded(DatabaseService.hasLoadedEvents()); };
    window.addEventListener('eventhive_db_updated', handleDbUpdate);
    return () => window.removeEventListener('eventhive_db_updated', handleDbUpdate);
  }, []);

  const featured = eventsList.find((e) => e.id === FEATURED_ID);
  const others = eventsList.filter((e) => e.id !== FEATURED_ID);
  const upcoming = others.slice(0, 4);
  const featuredTitle = featured ? featured.title.replace(/[—–-]+\s*Live Garba Celebration/i, '— Kirtidan Gadhvi') : '';
  const openFeatured = () => (featured ? onNavigate('details') : undefined);

  const steps = [
    { key: 'discover', icon: Compass, title: 'Discover', text: 'Find fests, workshops and matches happening on campus.', onClick: () => onNavigate('explore') },
    { key: 'book', icon: Ticket, title: 'Book', text: 'Pick Normal or Premium and get your free pass in a tap.', onClick: () => onNavigate('explore') },
    { key: 'qr', icon: QrCode, title: 'Get your QR', text: 'Your pass is saved in My Passes, ready on your phone.', onClick: () => onNavigate('passes') },
    { key: 'enter', icon: ScanLine, title: 'Walk in', text: 'Show the QR at the gate. A quick scan and you are in.', onClick: () => onNavigate('passes') },
  ];
  const headline = ["Discover", "what's", "happening", "on", "campus"];

  return (
    <main className="min-h-screen bg-[#fbfbf9] text-[#111116] pb-14">
      {/* Hero: one full screen */}
      <section className="relative isolate min-h-[calc(100vh-3.5rem)] sm:min-h-[calc(100vh-4rem)] flex items-center px-4 sm:px-6 lg:px-8 py-12">
        <div className="hero-bg" aria-hidden>
          <span className="hero-blob b1" />
          <span className="hero-blob b2" />
          <span className="hero-blob b3" />
          {[
            { Icon: Ticket, cls: 'left-[6%] top-[18%]', d: '0s', t: '9s', size: 'w-9 h-9' },
            { Icon: QrCode, cls: 'left-[14%] bottom-[16%]', d: '1.5s', t: '11s', size: 'w-8 h-8' },
            { Icon: Music2, cls: 'right-[8%] top-[16%]', d: '0.8s', t: '10s', size: 'w-9 h-9' },
            { Icon: Calendar, cls: 'right-[15%] bottom-[20%]', d: '2.2s', t: '12s', size: 'w-8 h-8' },
            { Icon: Trophy, cls: 'left-[30%] top-[8%]', d: '3s', t: '13s', size: 'w-7 h-7' },
            { Icon: PartyPopper, cls: 'right-[32%] top-[10%]', d: '1s', t: '14s', size: 'w-7 h-7' },
          ].map(({ Icon, cls, d, t, size }, i) => (
            <span
              key={i}
              className={`float-icon hidden md:flex absolute ${cls}`}
              style={{ ['--delay' as string]: d, ['--dur' as string]: t }}
            >
              <Icon className={size} />
            </span>
          ))}
        </div>

        <div className="relative z-10 w-full max-w-[1440px] mx-auto text-center">
          <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl xl:text-8xl font-bold tracking-tight text-[#111116] max-w-5xl mx-auto leading-[1.1]" style={{ perspective: '600px' }}>
            {headline.map((w, i) => {
              const accent = w === 'happening' || w === "what's";
              return (
                <span
                  key={w + i}
                  className={`anim-word mr-[0.28em] ${accent ? 'italic font-normal text-[#b8860b] underline decoration-[#d4af37]/70 decoration-[3px] underline-offset-[10px]' : ''}`}
                  style={{ ['--d' as string]: `${150 + i * 110}ms` }}
                >
                  {w}
                </span>
              );
            })}
          </h1>
          <p className="anim-up mt-7 font-serif text-xl sm:text-2xl lg:text-[1.7rem] text-[#2d2d34] max-w-3xl mx-auto leading-snug" style={{ ['--d' as string]: '800ms' }}>
            EventHive is your campus event hub. Browse what&apos;s on, book a free QR pass in seconds and walk in with a quick scan.
          </p>
          <p className="anim-up mt-3 font-serif italic text-xl sm:text-2xl text-[#7b5800]" style={{ ['--d' as string]: '1000ms' }}>
            Find it. Book it. Walk in.
          </p>

          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 max-w-6xl mx-auto">
            {steps.map((c, i) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={c.onClick}
                  className="hero-card anim-up group text-left bg-white border border-[#e8e5dc] rounded-2xl p-4 sm:p-5 shadow-sm hover:border-[#d4af37] hover:shadow-card-3d hover:-translate-y-1.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37]"
                  style={{ ['--d' as string]: `${1150 + i * 120}ms` }}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 shrink-0 rounded-xl bg-gold-gradient text-white flex items-center justify-center shadow-gold-glow">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="font-serif font-bold text-lg sm:text-xl text-[#111116] leading-tight">{c.title}</span>
                    <span className="hc-num ml-auto font-serif text-2xl font-bold text-[#e3d9b4] tabular-nums">{i + 1}</span>
                  </div>
                  <p className="hc-text text-sm text-[#2d2d34] mt-3 leading-relaxed">{c.text}</p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {!loaded && <Loader text="Loading campus events…" />}

      {/* Trending now */}
      {loaded && featured && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mt-4 mb-6">
          <h2 className="font-serif text-4xl sm:text-5xl font-bold text-[#111116] mb-6">
            <span className="relative inline-block px-1 -mx-1">
              <span aria-hidden className="absolute inset-x-0 bottom-1 h-3 sm:h-3.5 bg-[#fed65b]/80 rounded-sm" />
              <span className="relative">Trending now</span>
            </span>
          </h2>

          <div className="glow-card">
            <div
              onClick={openFeatured}
              className="group cursor-pointer relative bg-white rounded-[calc(1.5rem-2px)] overflow-hidden transition-all grid grid-cols-1 lg:grid-cols-5 min-h-[460px]"
            >
              {/* Banner */}
              <div className={`lg:col-span-2 relative min-h-[260px] ${featured.bannerImage ? '' : `bg-gradient-to-br ${featured.gradient}`} text-white overflow-hidden`}>
                {featured.bannerImage && (
                  <>
                    <img src={featured.bannerImage} alt={featuredTitle} className="absolute inset-0 w-full h-full object-cover" />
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
                  <div className="bg-white text-[#111116] self-start px-3.5 py-2.5 rounded-xl text-center shadow-md">
                    <span className="block text-[11px] font-bold uppercase tracking-wide text-[#7b5800] leading-tight">{featured.shortDate.month}</span>
                    <span className="block font-serif text-3xl font-bold leading-none tabular-nums">{featured.shortDate.day}</span>
                  </div>
                </div>
              </div>

              {/* Details */}
              <div className="lg:col-span-3 p-6 sm:p-9 flex flex-col justify-center gap-6">
                <div>
                  <h3 className="font-serif text-3xl sm:text-5xl font-bold text-[#111116] leading-tight group-hover:text-[#7b5800] transition-colors">
                    {featuredTitle}
                  </h3>
                  <p className="mt-3 text-base text-[#3d3d47] leading-relaxed max-w-xl">{featured.summary}</p>
                </div>

                <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-3 text-sm text-[#2d2d34]">
                  <li className="flex items-center gap-2.5"><Clock className="w-4 h-4 text-[#b8860b] shrink-0" />{featured.dateStr}</li>
                  <li className="flex items-center gap-2.5"><MapPin className="w-4 h-4 text-[#b8860b] shrink-0" /><span className="truncate">{featured.venue}</span></li>
                  <li className="flex items-center gap-2.5"><Users className="w-4 h-4 text-[#b8860b] shrink-0" /><b className="tabular-nums">{featured.attendees}</b> attending</li>
                </ul>

                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#7b5800] mb-2.5">Key features</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {[
                      { icon: Music2, text: 'Live with Kirtidan Gadhvi' },
                      { icon: Trophy, text: '₹75,000 gala prize pool' },
                      { icon: Coffee, text: '₹100 food court token' },
                      { icon: Droplet, text: 'Free water and medical desk' },
                      { icon: Lock, text: 'Secured cloakroom' },
                      { icon: Ticket, text: 'Free QR entry pass' },
                    ].map(({ icon: Icon, text }) => (
                      <div key={text} className="flex items-center gap-2.5 rounded-xl border border-[#e8e5dc] bg-[#fbfbf9] px-3 py-2.5 text-sm font-medium text-[#111116]">
                        <Icon className="w-4 h-4 text-[#b8860b] shrink-0" />
                        {text}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Upcoming events */}
      {loaded && <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mt-12">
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

                <div className="px-4 py-3 border-t border-[#f4f3ef] flex items-center gap-1.5 text-xs text-[#62626e]">
                  <Users className="w-3.5 h-3.5 text-[#b8860b]" />
                  <span className="font-semibold text-[#111116] tabular-nums">{evt.attendees}</span> attending
                </div>
              </article>
            );
          })}
        </div>
        {upcoming.length === 0 && <p className="text-sm text-[#62626e] py-8 text-center">No upcoming events yet.</p>}
      </section>}
    </main>
  );
};
