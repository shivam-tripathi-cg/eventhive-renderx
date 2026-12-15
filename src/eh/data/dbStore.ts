/**
 * CampusConnect Central Database & State Store
 * Persistent storage for Events, Users, Booked Passes, Attendees Directory, Activity Logs, and Feedback
 */

import { tierLabel } from './passTiers';
import { EventItem, CAMPUS_EVENTS } from './eventsData';
import { supabase } from '@/integrations/supabase/client';

export interface UserActivityLog {
  id: string;
  userId: string;
  type: 'view_event' | 'wishlist_add' | 'wishlist_remove' | 'pass_claimed' | 'payment_completed' | 'profile_updated' | 'feedback_submitted' | 'login' | 'logout';
  title: string;
  description: string;
  timestamp: string;
  eventId?: string;
  passId?: string;
}

export interface AttendeeRecord {
  id: string;
  passId: string;
  eventId: string;
  eventTitle: string;
  studentName: string;
  studentRoll: string;
  studentCourse: string;
  studentEmail: string;
  studentPhone: string;
  studentAvatar: string;
  passType: string;
  bookingDate: string;
  isCheckedIn: boolean;
  checkedInAt?: string | undefined;
  seatZone: string;
  gateInfo: string;
  pricePaid?: number;
  paymentMethod?: string;
}

export interface EventFeedbackRecord {
  id: string;
  eventId: string;
  eventTitle: string;
  studentName: string;
  studentRoll: string;
  rating: number; // 1 to 5
  category: string;
  message: string;
  createdAt: string;
}

export interface DetailedEventItem extends EventItem {
  subtitle?: string;
  aboutText?: string;
  schedule?: { time: string; title: string; desc?: string }[];
  rules?: string[];
  perks?: string[];
  isFree?: boolean;
  ticketPrice?: number;
  organizer?: string;
  passColorTheme?: string;
  customBadge?: string;
  bannerImage?: string;
  status?: 'active' | 'draft' | 'archived';
}

// Initial Detailed Events with Thanganat-level comprehensive metadata
export const INITIAL_DETAILED_EVENTS: DetailedEventItem[] = CAMPUS_EVENTS.map((evt) => {
  if (evt.id === 'thanganat-5') {
    return {
      ...evt,
      subtitle: 'Mega Navratri Mahotsav — 9 Nights of Sacred Rhythm',
      aboutText: 'Thanganat 5.0 is Gujarat’s grandest collegiate Ras-Garba mahotsav organized annually at the Swaminarayan University cricket grounds. Featuring high-fidelity acoustics, live traditional folk singers, and luminous festival decor.',
      schedule: [
        { time: '06:30 PM', title: 'Gate Entry & RFID Wristband Scanning' },
        { time: '07:00 PM', title: 'Maha Aarti of Maa Ambe' },
        { time: '07:45 PM', title: 'Traditional Dodhiya & Raas Rounds Begin' },
        { time: '10:30 PM', title: 'Sanedo & Western Fusion Garba Beats' },
        { time: '11:45 PM', title: 'Best Traditional Attire & Kedia Award Ceremony' },
      ],
      rules: [
        'Mandatory traditional Gujarati attire (Kedia / Kurta for boys, Chaniya Choli for girls).',
        'Physical University ID or Digital QR Pass scan required at Gate 02 turnstile.',
        'Strictly zero alcohol, tobacco, or non-vegetarian items permitted on campus.',
        'Re-entry requires biometric or RFID validation band.',
      ],
      perks: [
        'Exclusive VIP Pit Access near the central acoustic stage',
        'Complimentary traditional refreshment voucher (Fafda, Jalebi & Masala Chaas)',
        'Free high-resolution event photo downloads from the official press gallery',
      ],
      isFree: false,
      ticketPrice: 199,
      organizer: 'SU Cultural & Youth Activities Directorate',
      passColorTheme: 'gold',
      customBadge: 'Flagship Cultural Festival',
      status: 'active',
    };
  }

  if (evt.id === 'hacksu-2025') {
    return {
      ...evt,
      subtitle: '36-Hour National Collegiate Hackathon',
      aboutText: 'HackSU gathers over 500 elite coders, designers, and AI researchers across Western India. Build working solutions under 36 uninterrupted hours with mentorship from industry tech leads.',
      schedule: [
        { time: '08:00 AM', title: 'Hacker Check-in & Hardware Kit Distribution' },
        { time: '10:00 AM', title: 'Opening Keynote & Problem Statements Unveiled' },
        { time: '12:00 PM', title: 'Hacking Commences (36-Hour Clock Starts)' },
        { time: '09:00 PM', title: 'Midnight Review & Pizza Feast' },
        { time: '04:00 PM (Day 2)', title: 'Final Pitch to Venture Capitalist Panel' },
      ],
      rules: [
        'All code repositories must be initiated after opening keynote.',
        'Teams must consist of 2 to 4 enrolled university scholars.',
        'Overnight hostel lodging and high-speed Wi-Fi provided on premise.',
      ],
      perks: [
        '24/7 Red Bull energy lounge and meals included',
        '₹1,50,000 Total Cash Prize Pool & Direct Summer Internships',
        'Cloud GPU compute vouchers worth $200 per hacker',
      ],
      isFree: true,
      ticketPrice: 0,
      organizer: 'SU Dept of Computer Science & ACM Student Chapter',
      passColorTheme: 'indigo',
      customBadge: 'National Hackathon',
      status: 'active',
    };
  }

  return {
    ...evt,
    subtitle: `${evt.categoryLabel} Showcase`,
    aboutText: evt.summary,
    schedule: [
      { time: '15 Mins Prior', title: 'Gate Registration & Security Turnstile Clearance' },
      { time: 'Event Start', title: 'Inaugural Session & Welcome Address' },
      { time: 'Main Session', title: 'Core Activity & Showcase Performances' },
      { time: 'Conclude', title: 'Valedictory & Certificate Distribution' },
    ],
    rules: [
      'Valid student or faculty ID card must be presented upon entry.',
      'Maintain discipline and adhere to university code of conduct.',
      'Entry gates close 30 minutes after scheduled commencement.',
    ],
    perks: [
      'Official verified attendance credit stamped on scholar portal',
      'Digital participation certificate with verifiable QR signature',
    ],
    isFree: true,
    ticketPrice: 0,
    organizer: 'Swaminarayan University Student Council',
    passColorTheme: 'blue',
    customBadge: 'Campus Verified',
    status: 'active',
  };
});

// Initial Attendees Seeded Data
// ---------------------------------------------------------------------------
// Cloud-backed store. Views keep their original synchronous read API
// (getEvents/getAttendees/...) served from an in-memory cache that is
// refreshed from Lovable Cloud; writes go to the database and re-sync.
// ---------------------------------------------------------------------------

type Row = { id: string; data: any; is_free: boolean; ticket_price: number; capacity: number; status: string };

const cache = {
  events: [] as DetailedEventItem[],
  attendees: [] as AttendeeRecord[],
  feedback: [] as EventFeedbackRecord[],
  logs: [] as UserActivityLog[],
  eventsLoaded: false,
};

const emit = (name: string) => {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(name));
};

export const rowToEvent = (r: Row, bookedCounts?: Record<string, number>): DetailedEventItem => ({
  ...(r.data || {}),
  id: r.id,
  isFree: r.is_free && r.ticket_price === 0,
  ticketPrice: r.ticket_price,
  status: r.status as DetailedEventItem['status'],
  capacity: r.capacity,
  attendees: (r.data?.attendees ?? 0) + (bookedCounts?.[r.id] ?? 0),
});

const relTime = (iso: string) => {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} mins ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hrs ago`;
  return new Date(iso).toLocaleDateString();
};

export class DatabaseService {
  static hasLoadedEvents() {
    return cache.eventsLoaded;
  }

  static async refreshEvents(): Promise<void> {
    const { data, error } = await supabase.from('events').select('id,data,is_free,ticket_price,capacity,status').order('sort_order').order('created_at', { ascending: false });
    if (error) {
      console.error('Failed to load events', error.message);
      return;
    }
    cache.events = (data as Row[]).map((r) => rowToEvent(r));
    cache.eventsLoaded = true;
    emit('eventhive_db_updated');
  }

  // Events
  static getEvents(): DetailedEventItem[] {
    return cache.events.filter((e) => e.status === 'active' || !e.status);
  }
  static getAllEventsForAdmin(): DetailedEventItem[] {
    return cache.events;
  }
  static getEventById(id: string): DetailedEventItem | undefined {
    return cache.events.find((e) => e.id === id);
  }

  private static toRow(e: DetailedEventItem) {
    const { id, isFree, ticketPrice, status, ...rest } = e as any;
    const price = isFree ? 0 : Math.max(0, Number(ticketPrice) || 0);
    return { id, data: { ...rest, isFree: price === 0, ticketPrice: price }, is_free: price === 0, ticket_price: price, status: status || 'active' };
  }

  static async addEvent(newEvent: DetailedEventItem): Promise<string | null> {
    const { error } = await supabase.from('events').insert({ ...this.toRow(newEvent), sort_order: -1 });
    await this.refreshEvents();
    return error?.message ?? null;
  }
  static async updateEvent(eventId: string, updatedFields: Partial<DetailedEventItem>): Promise<string | null> {
    const current = cache.events.find((e) => e.id === eventId);
    if (!current) return 'Event not found';
    const row = this.toRow({ ...current, ...updatedFields, id: eventId });
    const { error } = await supabase.from('events').update({ data: row.data, is_free: row.is_free, ticket_price: row.ticket_price, status: row.status }).eq('id', eventId);
    await this.refreshEvents();
    return error?.message ?? null;
  }
  static async deleteEvent(eventId: string): Promise<string | null> {
    const { error } = await supabase.from('events').delete().eq('id', eventId);
    await this.refreshEvents();
    return error?.message ?? null;
  }

  // Attendees (admin view of bookings)
  static async refreshAttendees(): Promise<void> {
    const { data, error } = await supabase.from('bookings').select('*').order('created_at', { ascending: false });
    if (error) return;
    cache.attendees = (data || []).map((b: any) => ({
      id: b.id,
      passId: b.pass_id,
      eventId: b.event_id,
      eventTitle: b.pass?.eventTitle || '',
      studentName: b.holder_name,
      studentRoll: b.holder_roll || '',
      studentCourse: b.holder_course || '',
      studentEmail: b.holder_email || '',
      studentPhone: b.holder_phone || '',
      studentAvatar: '',
      passType: tierLabel(b.pass?.seatZone),
      bookingDate: new Date(b.created_at).toISOString().replace('T', ' ').slice(0, 16),
      isCheckedIn: b.is_checked_in,
      checkedInAt: b.checked_in_at ? new Date(b.checked_in_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined,
      seatZone: b.pass?.seatZone || '',
      gateInfo: b.pass?.gateInfo || '',
      pricePaid: 0,
      paymentMethod: 'Free Pass',
    }));
    emit('eventhive_attendees_updated');
  }
  static getAttendees(): AttendeeRecord[] {
    return cache.attendees;
  }
  static async toggleCheckIn(attendeeId: string, customStatus?: boolean): Promise<AttendeeRecord | null> {
    const att = cache.attendees.find((a) => a.id === attendeeId || a.passId === attendeeId);
    if (!att) return null;
    const next = customStatus ?? !att.isCheckedIn;
    const { error } = await supabase.from('bookings').update({ is_checked_in: next, checked_in_at: next ? new Date().toISOString() : null }).eq('id', att.id);
    if (error) return null;
    await this.refreshAttendees();
    return cache.attendees.find((a) => a.id === att.id) ?? null;
  }

  // Activity logs (current user, or all for admin)
  static async refreshActivityLogs(userId?: string): Promise<void> {
    let q = supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(50);
    if (userId) q = q.eq('user_id', userId);
    const { data } = await q;
    cache.logs = (data || []).map((l: any) => ({
      id: l.id, userId: l.user_id, type: l.type, title: l.title, description: l.description,
      timestamp: relTime(l.created_at), eventId: l.event_id ?? undefined, passId: l.pass_id ?? undefined,
    }));
    emit('eventhive_activity_updated');
  }
  static getActivityLogs(_userId?: string): UserActivityLog[] {
    return cache.logs;
  }
  static async logActivity(log: Omit<UserActivityLog, 'id' | 'userId' | 'timestamp'> & { userId?: string; timestamp?: string }): Promise<void> {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    await supabase.from('activity_logs').insert({
      user_id: u.user.id, type: log.type, title: log.title, description: log.description,
      event_id: log.eventId ?? null, pass_id: log.passId ?? null,
    });
    await this.refreshActivityLogs(u.user.id);
  }

  // Feedback
  static async refreshFeedback(): Promise<void> {
    const { data } = await supabase.from('feedback').select('*').order('created_at', { ascending: false });
    cache.feedback = (data || []).map((f: any) => ({
      id: f.id, eventId: f.event_id || '', eventTitle: f.event_title || '', studentName: f.student_name || '',
      studentRoll: f.student_roll || '', rating: f.rating, category: f.category, message: f.message,
      createdAt: String(f.created_at).split('T')[0] ?? '',
    }));
    emit('eventhive_feedback_updated');
  }
  static getFeedback(): EventFeedbackRecord[] {
    return cache.feedback;
  }
  static async addFeedback(fb: Omit<EventFeedbackRecord, 'id' | 'createdAt'>): Promise<string | null> {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return 'Please sign in to send feedback.';
    const { error } = await supabase.from('feedback').insert({
      user_id: u.user.id, event_id: fb.eventId || null, event_title: fb.eventTitle, student_name: fb.studentName,
      student_roll: fb.studentRoll, rating: fb.rating, category: fb.category, message: fb.message.slice(0, 2000),
    });
    if (!error) await this.refreshFeedback();
    return error?.message ?? null;
  }
}

export const FALLBACK_EVENT_IDS = CAMPUS_EVENTS.map((e) => e.id);
