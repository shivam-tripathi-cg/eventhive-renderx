import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { hasAdminRole } from '@/lib/admin-access';
import { tierLabel } from './data/passTiers';
import { DatabaseService } from './data/dbStore';
import type { EventItem, PassItem, UserProfile } from './data/eventsData';

export type ViewName = 'home' | 'explore' | 'details' | 'passes' | 'profile' | 'login' | 'wishlist' | 'admin';

const VIEW_PATHS: Record<Exclude<ViewName, 'details'>, string> = {
  home: '/', explore: '/explore', passes: '/passes', profile: '/profile', login: '/auth', wishlist: '/wishlist', admin: '/admin',
};

export const GUEST_PROFILE: UserProfile = {
  name: 'Guest Visitor', rollNumber: '', age: 0, gender: 'Prefer not to say', course: '', department: '',
  email: '', contactNumber: '', avatar: '', role: 'guest', isLoggedIn: false,
};

export interface Verification {
  emailConfirmed: boolean;
  phoneVerified: boolean;
}

interface Ctx {
  ready: boolean;
  userId: string | null;
  userProfile: UserProfile;
  isAdmin: boolean;
  verification: Verification;
  isVerified: boolean;
  passes: PassItem[];
  wishlistIds: string[];
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  toast: string | null;
  showToast: (m: string) => void;
  navigateView: (v: ViewName) => void;
  openEvent: (e: EventItem) => void;
  selectedEvent: EventItem | null;
  detailEvent: EventItem | null;
  closeEventDetails: () => void;
  bookFromDetails: (e: EventItem) => void;
  claimEvent: EventItem | null;
  openClaim: (e: EventItem) => void;
  closeClaim: () => void;
  feedbackOpen: boolean;
  setFeedbackOpen: (b: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (b: boolean) => void;
  toggleWishlist: (eventId: string) => Promise<void>;
  bookEvent: (eventId: string, tier?: string) => Promise<{ pass?: PassItem | undefined; error?: string | undefined }>;
  updateProfile: (p: UserProfile) => Promise<string | null>;
  logout: () => Promise<void>;
  refreshAll: () => Promise<void>;
}

const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp outside provider');
  return c;
};

const BOOK_ERRORS: Record<string, string> = {
  AUTH_REQUIRED: 'Please sign in to book a pass.',
  VERIFICATION_REQUIRED: 'Verify your email address before booking.',
  EVENT_NOT_FOUND: 'This event is no longer available.',
  PAID_BOOKING_DISABLED: 'Booking unavailable — online payments are not yet enabled for paid events.',
  ALREADY_BOOKED: 'You already hold a pass for this event.',
  SOLD_OUT: 'Sorry, this event is fully booked.',
};

export const passFromRow = (b: any): PassItem => {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return {
    ...(b.pass || {}),
    passType: tierLabel(b.pass?.seatZone),
    id: b.id,
    passId: b.pass_id,
    status: b.is_checked_in ? 'past' : 'active',
    qrCodeSeed: `${origin}/verify-pass/${b.pass_id}`,
    studentName: b.holder_name,
    studentRoll: b.holder_roll,
    studentCourse: b.holder_course,
  };
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile>(GUEST_PROFILE);
  const [isAdmin, setIsAdmin] = useState(false);
  const [verification, setVerification] = useState<Verification>({ emailConfirmed: false, phoneVerified: false });
  const [passes, setPasses] = useState<PassItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [toast, setToast] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [detailEvent, setDetailEvent] = useState<EventItem | null>(null);
  const [claimEvent, setClaimEvent] = useState<EventItem | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const showToast = useCallback((m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 3500);
  }, []);

  // theme (preference only; not security relevant)
  useEffect(() => {
    try {
      const t = localStorage.getItem('eventhive_theme');
      if (t === 'dark' || t === 'light') setTheme(t);
    } catch {}
  }, []);
  useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle('dark', theme === 'dark');
    el.setAttribute('data-theme', theme);
    try { localStorage.setItem('eventhive_theme', theme); } catch {}
  }, [theme]);

  const loadUser = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setUserId(null); setUserProfile(GUEST_PROFILE); setIsAdmin(false); setPasses([]); setWishlistIds([]);
      setVerification({ emailConfirmed: false, phoneVerified: false });
      return;
    }
    setUserId(user.id);
    const [{ data: prof }, { data: roles }, { data: books }, { data: wl }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', user.id),
      supabase.from('bookings').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('wishlist').select('event_id').eq('user_id', user.id),
    ]);
    // Age and gender are asked at signup. The signup trigger doesn't store them, so copy them
    // from the account's signup details into the profile the first time they are missing.
    const meta = (user.user_metadata || {}) as Record<string, unknown>;
    const metaAge = Number(meta['age']) || null;
    const metaGender = typeof meta['gender'] === 'string' ? (meta['gender'] as string) : null;
    if (prof && ((!prof.age && metaAge) || (!prof.gender && metaGender))) {
      const patch: { age?: number; gender?: string } = {};
      if (!prof.age && metaAge) { patch.age = metaAge; prof.age = metaAge; }
      if (!prof.gender && metaGender) { patch.gender = metaGender; prof.gender = metaGender; }
      void supabase.from('profiles').update(patch).eq('id', user.id);
    }
    const admin = hasAdminRole(roles);
    setIsAdmin(admin);
    setVerification({ emailConfirmed: !!user.email_confirmed_at, phoneVerified: !!prof?.phone_verified });
    setUserProfile({
      name: prof?.full_name || user.email || 'Member',
      rollNumber: prof?.roll_number || '',
      age: prof?.age || 0,
      gender: (prof?.gender as UserProfile['gender']) || 'Prefer not to say',
      course: prof?.course || '',
      department: prof?.department || '',
      email: prof?.email || user.email || '',
      contactNumber: prof?.phone || '',
      avatar: prof?.avatar || '',
      role: admin ? 'admin' : ((prof?.account_type as UserProfile['role']) || 'student'),
      isLoggedIn: true,
    });
    setPasses((books || []).map(passFromRow));
    setWishlistIds((wl || []).map((w) => w.event_id));
    if (admin) {
      void DatabaseService.refreshAttendees();
      void DatabaseService.refreshFeedback();
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([DatabaseService.refreshEvents(), loadUser()]);
  }, [loadUser]);

  useEffect(() => {
    refreshAll().finally(() => setReady(true));
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        setTimeout(() => { void loadUser(); void DatabaseService.refreshEvents(); }, 0);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [refreshAll, loadUser]);

  const isVerified = isAdmin || verification.emailConfirmed;

  const navigateView = useCallback((v: ViewName) => {
    if (v === 'details') {
      // Navbar "Thanganat 5.0" button: open the Thanganat event page directly
      navigate({ to: '/events/$eventId', params: { eventId: 'thanganat-5' } });
    } else {
      navigate({ to: VIEW_PATHS[v] });
    }
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [navigate]);

  // The featured main event keeps its dedicated page; every other event opens a large detail popup
  // on the page the user is already on, so the navbar highlight stays on that page.
  const openEvent = useCallback((e: EventItem) => {
    setSelectedEvent(e);
    if (e.id === 'thanganat-5') {
      navigate({ to: '/events/$eventId', params: { eventId: e.id } });
      if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
    } else {
      setDetailEvent(e);
    }
  }, [navigate]);

  const closeEventDetails = useCallback(() => setDetailEvent(null), []);

  const requireVerified = useCallback((): boolean => {
    if (!userId) {
      showToast('Please sign in to continue.');
      navigate({ to: '/auth' });
      return false;
    }
    if (!isVerified) {
      showToast('Verify your email address to continue.');
      navigate({ to: '/verify' });
      return false;
    }
    return true;
  }, [userId, isVerified, navigate, showToast]);

  const openClaim = useCallback((e: EventItem) => {
    if (!requireVerified()) return;
    setSelectedEvent(e);
    setClaimEvent(e);
  }, [requireVerified]);

  // "Book pass" inside the detail popup: close the popup, then open the pass-booking popup.
  const bookFromDetails = useCallback((e: EventItem) => {
    setDetailEvent(null);
    openClaim(e);
  }, [openClaim]);

  const toggleWishlist = useCallback(async (eventId: string) => {
    if (!requireVerified() || !userId) return;
    const has = wishlistIds.includes(eventId);
    setWishlistIds((p) => (has ? p.filter((i) => i !== eventId) : [...p, eventId]));
    const { error } = has
      ? await supabase.from('wishlist').delete().eq('user_id', userId).eq('event_id', eventId)
      : await supabase.from('wishlist').insert({ user_id: userId, event_id: eventId });
    if (error) {
      setWishlistIds((p) => (has ? [...p, eventId] : p.filter((i) => i !== eventId)));
      showToast('Could not update wishlist. Please try again.');
      return;
    }
    void DatabaseService.logActivity({
      type: has ? 'wishlist_remove' : 'wishlist_add',
      title: has ? 'Removed from Wishlist' : 'Saved to Wishlist',
      description: `${has ? 'Removed' : 'Added'} event to your university wishlist.`,
      eventId,
    });
  }, [requireVerified, userId, wishlistIds, showToast]);

  const bookEvent = useCallback(async (eventId: string, tier?: string) => {
    const { data, error } = await supabase.rpc('book_event', { _event_id: eventId, ...(tier ? { _seat_zone: tier } : {}) });
    if (error) {
      const key = Object.keys(BOOK_ERRORS).find((k) => error.message.includes(k));
      return { error: key ? BOOK_ERRORS[key] : 'Booking failed. Please try again.' };
    }
    const pass = passFromRow(data);
    setPasses((p) => [pass, ...p]);
    void DatabaseService.refreshEvents();
    return { pass };
  }, []);

  const updateProfile = useCallback(async (p: UserProfile) => {
    if (!userId) return 'Not signed in';
    const { error } = await supabase.from('profiles').update({
      full_name: p.name.trim().slice(0, 120), roll_number: p.rollNumber.trim() || null, course: p.course,
      department: p.department, age: p.age || null, gender: p.gender, avatar: p.avatar?.slice(0, 500000) || '',
    }).eq('id', userId);
    if (error) return error.message.includes('roll') ? 'That student ID is already registered.' : error.message;
    await loadUser();
    void DatabaseService.logActivity({ type: 'profile_updated', title: 'Profile Updated', description: 'Updated academic profile details.' });
    return null;
  }, [userId, loadUser]);

  const logout = useCallback(async () => {
    await DatabaseService.logActivity({ type: 'logout', title: 'Logged Out', description: 'Signed out of EventHive.' });
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setUserId(null); setUserProfile(GUEST_PROFILE); setPasses([]); setWishlistIds([]); setIsAdmin(false);
    showToast('Signed out of EventHive.');
    navigate({ to: '/auth', replace: true });
  }, [queryClient, navigate, showToast]);

  const value = useMemo<Ctx>(() => ({
    ready, userId, userProfile, isAdmin, verification, isVerified, passes, wishlistIds, theme,
    toggleTheme: () => setTheme((t) => (t === 'light' ? 'dark' : 'light')),
    toast, showToast, navigateView, openEvent, selectedEvent, detailEvent, closeEventDetails, bookFromDetails, claimEvent, openClaim, closeClaim: () => setClaimEvent(null),
    feedbackOpen, setFeedbackOpen, settingsOpen, setSettingsOpen, toggleWishlist, bookEvent, updateProfile, logout, refreshAll,
  }), [ready, userId, userProfile, isAdmin, verification, isVerified, passes, wishlistIds, theme, toast, showToast, navigateView, openEvent, selectedEvent, detailEvent, closeEventDetails, bookFromDetails, claimEvent, openClaim, feedbackOpen, settingsOpen, toggleWishlist, bookEvent, updateProfile, logout, refreshAll]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
