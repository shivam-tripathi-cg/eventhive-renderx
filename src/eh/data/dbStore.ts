/**
 * CampusConnect Central Database & State Store
 * Persistent storage for Events, Users, Booked Passes, Attendees Directory, Activity Logs, and Feedback
 */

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
  checkedInAt?: string;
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

const STORAGE_KEYS = {
  EVENTS: 'eventhive_db_events',
  ATTENDEES: 'eventhive_db_attendees',
  ACTIVITY_LOGS: 'eventhive_db_activity_logs',
  FEEDBACK: 'eventhive_db_feedback',
  USERS: 'eventhive_db_registered_accounts',
  CURRENT_USER: 'eventhive_user_profile',
};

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
