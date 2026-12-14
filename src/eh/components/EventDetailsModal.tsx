import React, { useEffect } from 'react';
import { X, Calendar, Clock, MapPin, Users, Ticket, ListChecks, ShieldCheck, Gift, Building2 } from 'lucide-react';
import type { EventItem } from '../data/eventsData';
import { DatabaseService, type DetailedEventItem } from '../data/dbStore';

interface EventDetailsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onBookPass: (event: EventItem) => void;
}

/**
 * Large detail popup shown when any non-featured event card is clicked.
 * Every field is read from the clicked event (via the DatabaseService cache),
 * so each event shows its own information.
 */
export const EventDetailsModal: React.FC<EventDetailsModalProps> = ({ event, onClose, onBookPass }) => {
  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [event, onClose]);

  if (!event) return null;

  // Prefer the full record from the database cache; fall back to the card's data.
  const d: DetailedEventItem = (DatabaseService.getEventById(event.id) ?? event) as DetailedEventItem;

  const priceLabel = d.isFree === false && d.ticketPrice ? `₹${d.ticketPrice}` : 'Free entry';
  const spotsLeft = typeof d.capacity === 'number' ? Math.max(d.capacity - d.attendees, 0) : null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bg-[#111116]/70 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${d.title} details`}
    >
      <div
        className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-white rounded-3xl shadow-card-3d border border-[#e8e5dc]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Banner */}
        <div className={`relative h-48 sm:h-60 ${d.bannerImage ? '' : `bg-gradient-to-br ${d.gradient}`} text-white overflow-hidden`}>
          {d.bannerImage && (
            <>
              <img src={d.bannerImage} alt={d.title} className="absolute inset-0 w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/20" />
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fed65b]"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
            <span className="inline-block px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-[11px] font-semibold">
              {d.customBadge || d.categoryLabel}
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold leading-tight mt-2">{d.title}</h2>
            {d.subtitle && <p className="text-sm sm:text-base text-white/85 mt-1">{d.subtitle}</p>}
          </div>
        </div>

        {/* Key facts */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-5 sm:p-7 border-b border-[#e8e5dc] bg-[#fbfbf9]">
          <Fact icon={Calendar} label="Date" value={d.dateStr} />
          <Fact icon={Clock} label="Time" value={d.time} />
          <Fact icon={MapPin} label="Venue" value={d.venue} />
          <Fact icon={Users} label="Going" value={spotsLeft !== null ? `${d.attendees} · ${spotsLeft} spots left` : `${d.attendees}`} />
        </div>

        {/* Body */}
        <div className="p-5 sm:p-7 space-y-7">
          <section>
            <h3 className="font-serif text-xl font-bold mb-2">About this event</h3>
            <p className="text-sm leading-relaxed text-[#3d3d47] max-w-prose">{d.aboutText || d.summary}</p>
            {d.organizer && (
              <p className="mt-3 flex items-center gap-2 text-xs text-[#62626e]">
                <Building2 className="w-4 h-4 text-[#b8860b]" /> Organised by {d.organizer}
              </p>
            )}
          </section>

          {d.schedule && d.schedule.length > 0 && (
            <section>
              <h3 className="font-serif text-xl font-bold mb-3">Schedule</h3>
              <ol className="space-y-2">
                {d.schedule.map((s, i) => (
                  <li key={`${s.time}-${i}`} className="flex gap-4 rounded-2xl border border-[#e8e5dc] bg-[#fbfbf9] px-4 py-3">
                    <span className="w-20 shrink-0 text-xs font-bold text-[#7b5800] pt-0.5">{s.time}</span>
                    <span className="text-sm text-[#111116]">
                      {s.title}
                      {s.desc && <span className="block text-xs text-[#62626e] mt-0.5">{s.desc}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="grid sm:grid-cols-2 gap-6">
            {d.perks && d.perks.length > 0 && (
              <section>
                <h3 className="font-serif text-lg font-bold mb-2 flex items-center gap-2"><Gift className="w-4 h-4 text-[#b8860b]" />What you get</h3>
                <ul className="space-y-1.5 text-sm text-[#3d3d47] list-disc pl-5">
                  {d.perks.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </section>
            )}
            {d.rules && d.rules.length > 0 && (
              <section>
                <h3 className="font-serif text-lg font-bold mb-2 flex items-center gap-2"><ListChecks className="w-4 h-4 text-[#b8860b]" />Entry rules</h3>
                <ul className="space-y-1.5 text-sm text-[#3d3d47] list-disc pl-5">
                  {d.rules.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </section>
            )}
          </div>
        </div>

        {/* Sticky action bar */}
        <div className="sticky bottom-0 flex items-center justify-between gap-4 px-5 sm:px-7 py-4 bg-white/95 backdrop-blur border-t border-[#e8e5dc]">
          <div>
            <div className="text-[11px] text-[#62626e]">Pass</div>
            <div className="font-serif text-xl font-bold text-[#111116] leading-none">{priceLabel}</div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#62626e]">
              <ShieldCheck className="w-4 h-4 text-[#b8860b]" /> Digital QR entry pass
            </span>
            <button
              type="button"
              onClick={() => onBookPass(event)}
              className="bg-gold-gradient text-white px-6 py-3 rounded-xl text-sm font-bold shadow-gold-glow flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111116]"
            >
              <Ticket className="w-4 h-4" /> Book pass
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

function Fact({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5 min-w-0">
      <Icon className="w-4 h-4 mt-0.5 shrink-0 text-[#b8860b]" />
      <div className="min-w-0">
        <div className="text-[11px] text-[#62626e]">{label}</div>
        <div className="text-sm font-semibold text-[#111116] break-words">{value}</div>
      </div>
    </div>
  );
}
