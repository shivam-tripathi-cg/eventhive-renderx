import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, Plus, Search, Edit3, Trash2, CheckCircle2, 
  XCircle, Users, Calendar, Ticket, MessageSquare, 
  Sparkles, Download, Upload, Eye, QrCode, Lock, 
  RefreshCw, Check, Star, Filter,
  Layers, Clock, MapPin, ExternalLink, LayoutDashboard, UserRound
} from 'lucide-react';
import { Loader } from '../components/Loader';
import { AttendeeEventList, AttendeeInsights, type AdminUserLite } from '../components/AdminAttendeesPanels';
import { supabase } from '@/integrations/supabase/client';
import { DetailedEventItem, AttendeeRecord, EventFeedbackRecord, DatabaseService } from '../data/dbStore';
import { AVAILABLE_COURSES, UserProfile } from '../data/eventsData';
import { ScanableQrCode } from '../components/ScanableQrCode';
import { AdminUsersTab } from '../components/AdminUsersTab';

interface AdminPortalViewProps {
  userProfile: UserProfile;
  onNavigate: (view: 'home' | 'explore' | 'details' | 'passes' | 'profile' | 'wishlist' | 'admin') => void;
  onSelectEventForPreview?: (event: DetailedEventItem) => void;
}

export const AdminPortalView: React.FC<AdminPortalViewProps> = ({
  userProfile,
  onNavigate,
  onSelectEventForPreview,
}) => {
  // Active Tab
  const [activeTab, setActiveTab] = useState<'overview' | 'events' | 'users' | 'attendees' | 'feedback'>('overview');

  // Database States
  const [events, setEvents] = useState<DetailedEventItem[]>([]);
  const [attendees, setAttendees] = useState<AttendeeRecord[]>([]);
  const [feedbackList, setFeedbackList] = useState<EventFeedbackRecord[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Search & Filters
  const [eventSearch, setEventSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');
  const [attendeeSearch, setAttendeeSearch] = useState('');
  const [selectedEventFilter, setSelectedEventFilter] = useState('all');

  // Event Modal Editor
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  
  // Event Form State
  const [formTitle, setFormTitle] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formCategory, setFormCategory] = useState<'cultural' | 'tech' | 'sports' | 'workshops' | 'diplomatic'>('cultural');
  const [formCategoryLabel, setFormCategoryLabel] = useState('Cultural & Arts');
  const [formDateStr, setFormDateStr] = useState('');
  const [formMonth, setFormMonth] = useState('OCT');
  const [formDay, setFormDay] = useState('25');
  const [formTime, setFormTime] = useState('06:00 PM - 10:00 PM');
  const [formVenue, setFormVenue] = useState('');
  const [formSummary, setFormSummary] = useState('');
  const [formAboutText, setFormAboutText] = useState('');
  const [formBadge, setFormBadge] = useState('Registrations Open');
  const [formIsFree, setFormIsFree] = useState(true);
  const [formTicketPrice, setFormTicketPrice] = useState(0);
  const [formPassTheme, setFormPassTheme] = useState('gold');
  const [formBannerImage, setFormBannerImage] = useState('');
  const [formOrganizer, setFormOrganizer] = useState('Swaminarayan University Cultural Directorate');
  const [formRules, setFormRules] = useState<string[]>([
    'Valid university credentials mandatory at entrance.',
    'Follow code of conduct inside the campus premises.',
  ]);
  const [formPerks, setFormPerks] = useState<string[]>([
    'Verified Attendance Certificate with QR',
    'Full access to all seminar and session halls',
  ]);
  const [newRuleInput, setNewRuleInput] = useState('');
  const [newPerkInput, setNewPerkInput] = useState('');

  // Free Pass Issuance Modal
  const [isIssuePassModalOpen, setIsIssuePassModalOpen] = useState(false);
  const [issueStudentName, setIssueStudentName] = useState('');
  const [issueStudentRoll, setIssueStudentRoll] = useState('SU202300000');
  const [issueStudentCourse, setIssueStudentCourse] = useState(AVAILABLE_COURSES[0]);
  const [issueStudentEmail, setIssueStudentEmail] = useState('');
  const [issueStudentPhone, setIssueStudentPhone] = useState('');
  const [issueEventId, setIssueEventId] = useState('');
  const [issuePassTier, setIssuePassTier] = useState('Admin Free Pass');

  // Registered users count for the overview (read-only call to the existing admin function)
  const [usersCount, setUsersCount] = useState<number | null>(null);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [usersData, setUsersData] = useState<AdminUserLite[]>([]);
  const [syncing, setSyncing] = useState(true);
  const loadUsersCount = async () => {
    const { data, error } = await supabase.rpc('admin_list_users');
    if (error) { setUsersError(error.message); setUsersCount(null); setUsersData([]); }
    else { setUsersError(null); const rows = (data as AdminUserLite[] | null) ?? []; setUsersCount(rows.length); setUsersData(rows); }
  };
  const refreshAll = async () => {
    setSyncing(true);
    await Promise.allSettled([
      DatabaseService.refreshEvents(),
      DatabaseService.refreshAttendees(),
      DatabaseService.refreshFeedback(),
      loadUsersCount(),
    ]);
    setSyncing(false);
  };

  // Scanner Tool State
  const [scanQuery, setScanQuery] = useState('');
  const [scanResult, setScanResult] = useState<AttendeeRecord | null>(null);
  const [scanStatus, setScanStatus] = useState<'idle' | 'found' | 'notFound'>('idle');

  const loadData = () => {
    setEvents(DatabaseService.getAllEventsForAdmin());
    setAttendees(DatabaseService.getAttendees());
    setFeedbackList(DatabaseService.getFeedback());
  };

  useEffect(() => {
    loadData();
    if (userProfile.role === 'admin') {
      void refreshAll();
    } else {
      setSyncing(false);
    }

    const handleDataUpdate = () => loadData();
    window.addEventListener('eventhive_db_updated', handleDataUpdate);
    window.addEventListener('eventhive_attendees_updated', handleDataUpdate);
    window.addEventListener('eventhive_feedback_updated', handleDataUpdate);

    return () => {
      window.removeEventListener('eventhive_db_updated', handleDataUpdate);
      window.removeEventListener('eventhive_attendees_updated', handleDataUpdate);
      window.removeEventListener('eventhive_feedback_updated', handleDataUpdate);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleLock = () => {
    onNavigate('home');
  };

  // Open Event Creator / Editor
  const handleOpenCreateEvent = () => {
    setEditingEventId(null);
    setFormTitle('');
    setFormSubtitle('');
    setFormCategory('cultural');
    setFormCategoryLabel('Cultural & Arts');
    setFormDateStr('Fri, Nov 15 • 06:00 PM - 10:00 PM');
    setFormMonth('NOV');
    setFormDay('15');
    setFormTime('06:00 PM - 10:00 PM');
    setFormVenue('Central University Amphitheatre');
    setFormSummary('');
    setFormAboutText('');
    setFormBadge('Registrations Open');
    setFormIsFree(true);
    setFormTicketPrice(0);
    setFormPassTheme('gold');
    setFormBannerImage('');
    setFormOrganizer('Swaminarayan University Directorate');
    setFormRules([
      'Valid student or faculty ID required at Gate turnstile.',
      'Maintain campus decorum throughout the event.',
    ]);
    setFormPerks([
      'Official verified attendance certificate',
      'Complimentary refreshment voucher',
    ]);
    setIsEventModalOpen(true);
  };

  const handleOpenEditEvent = (evt: DetailedEventItem) => {
    setEditingEventId(evt.id);
    setFormTitle(evt.title);
    setFormSubtitle(evt.subtitle || '');
    setFormCategory(evt.category);
    setFormCategoryLabel(evt.categoryLabel);
    setFormDateStr(evt.dateStr);
    setFormMonth(evt.shortDate.month);
    setFormDay(evt.shortDate.day);
    setFormTime(evt.time);
    setFormVenue(evt.venue);
    setFormSummary(evt.summary);
    setFormAboutText(evt.aboutText || evt.summary);
    setFormBadge(evt.badge || 'Active');
    setFormIsFree(evt.isFree ?? true);
    setFormTicketPrice(evt.ticketPrice || 0);
    setFormPassTheme(evt.passColorTheme || 'gold');
    setFormBannerImage(evt.bannerImage || '');
    setFormOrganizer(evt.organizer || 'Swaminarayan University Directorate');
    setFormRules(evt.rules || ['Standard university rules apply.']);
    setFormPerks(evt.perks || ['Official entry pass provided.']);
    setIsEventModalOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formVenue.trim()) {
      showToast('Please provide event title and venue.');
      return;
    }

    const eventId = editingEventId || `event-${Date.now()}`;
    const gradientMap = {
      gold: 'from-amber-700 via-yellow-600 to-amber-900',
      indigo: 'from-blue-700 via-indigo-700 to-slate-900',
      emerald: 'from-emerald-700 via-teal-800 to-slate-900',
      rose: 'from-rose-800 via-purple-900 to-black',
      dark: 'from-neutral-800 via-zinc-800 to-black',
    };

    const updatedEvent: DetailedEventItem = {
      id: eventId,
      title: formTitle.trim(),
      subtitle: formSubtitle.trim() || `${formCategoryLabel} Special`,
      category: formCategory,
      categoryLabel: formCategoryLabel,
      dateStr: formDateStr.trim(),
      shortDate: { month: formMonth.toUpperCase(), day: formDay },
      time: formTime.trim(),
      venue: formVenue.trim(),
      summary: formSummary.trim() || formAboutText.trim(),
      aboutText: formAboutText.trim() || formSummary.trim(),
      attendees: editingEventId ? (events.find((e) => e.id === editingEventId)?.attendees || 120) : 0,
      badge: formBadge.trim(),
      gradient: gradientMap[formPassTheme as keyof typeof gradientMap] || 'from-amber-700 to-black',
      iconName: formCategory === 'tech' ? 'Code' : formCategory === 'sports' ? 'Trophy' : 'Sparkles',
      isFree: formIsFree,
      ticketPrice: formIsFree ? 0 : Number(formTicketPrice) || 0,
      passColorTheme: formPassTheme,
      rules: formRules,
      perks: formPerks,
      status: 'active',
      organizer: formOrganizer.trim() || 'Swaminarayan University Directorate',
      bannerImage: formBannerImage.trim(),
    };

    const err = editingEventId
      ? await DatabaseService.updateEvent(editingEventId, updatedEvent)
      : await DatabaseService.addEvent(updatedEvent);
    if (err) { showToast(`Save failed: ${err}`); return; }
    showToast(editingEventId ? `Event "${formTitle}" updated successfully!` : `New Event "${formTitle}" published!`);

    setIsEventModalOpen(false);
  };

  const handleDeleteEvent = (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete "${title}"?`)) {
      void DatabaseService.deleteEvent(id).then((err) => showToast(err ? `Delete failed: ${err}` : `Event "${title}" removed.`));
    }
  };

  const handleAddRule = () => {
    if (newRuleInput.trim()) {
      setFormRules([...formRules, newRuleInput.trim()]);
      setNewRuleInput('');
    }
  };

  const handleRemoveRule = (index: number) => {
    setFormRules(formRules.filter((_, i) => i !== index));
  };

  const handleAddPerk = () => {
    if (newPerkInput.trim()) {
      setFormPerks([...formPerks, newPerkInput.trim()]);
      setNewPerkInput('');
    }
  };

  const handleRemovePerk = (index: number) => {
    setFormPerks(formPerks.filter((_, i) => i !== index));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormBannerImage(reader.result as string);
        showToast('Event banner photo uploaded!');
      };
      reader.readAsDataURL(file);
    }
  };

  const PRESET_BANNERS = [
    { label: 'Garba Night Gala', url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80' },
    { label: 'Tech Hackathon / AI', url: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop&q=80' },
    { label: 'Sports Turf & Meet', url: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&auto=format&fit=crop&q=80' },
    { label: 'Academic Convocation', url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80' },
  ];

  // Free Pass Issuance Handler
  const handleOpenIssuePass = (defaultEventId?: string) => {
    setIssueEventId(defaultEventId || (events[0]?.id ?? 'thanganat-5'));
    setIssueStudentName('');
    setIssueStudentRoll('SU2024' + Math.floor(10000 + Math.random() * 90000));
    setIssueStudentEmail('');
    setIssueStudentPhone('+91 9');
    setIssuePassTier('Admin Free Pass');
    setIsIssuePassModalOpen(true);
  };

  const handleIssuePassSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueStudentName.trim()) {
      showToast('Please enter the student name.');
      return;
    }

    showToast('Passes are issued to verified accounts only. Ask the attendee to sign up and claim the free pass.');
    setIsIssuePassModalOpen(false);
  };

  // Check-In Toggle
  const handleToggleAttendeeCheckIn = async (attendeeId: string) => {
    const updated = await DatabaseService.toggleCheckIn(attendeeId);
    if (updated && scanResult?.id === updated.id) setScanResult(updated);
    if (!updated) showToast('Check-in update failed.');
    if (updated) {
      showToast(`Pass ${updated.passId} marked as ${updated.isCheckedIn ? 'Checked-In (Verified)' : 'Pending Entry'}`);
    }
  };

  // Live Pass Verification Lookup
  const handleScanLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const q = scanQuery.trim().toLowerCase();
    if (!q) return;

    const matched = attendees.find(
      (a) => a.passId.toLowerCase() === q || 
             a.studentRoll.toLowerCase() === q || 
             a.studentName.toLowerCase().includes(q) ||
             (q.includes(a.passId.toLowerCase()))
    );

    if (matched) {
      setScanResult(matched);
      setScanStatus('found');
    } else {
      setScanResult(null);
      setScanStatus('notFound');
    }
  };

  const filteredEvents = events.filter((evt) => {
    const matchCat = selectedCategoryFilter === 'all' || evt.category === selectedCategoryFilter;
    const matchQ = evt.title.toLowerCase().includes(eventSearch.toLowerCase()) || 
                   evt.venue.toLowerCase().includes(eventSearch.toLowerCase());
    return matchCat && matchQ;
  });

  const filteredAttendees = attendees.filter((att) => {
    const matchEvt = selectedEventFilter === 'all' || att.eventId === selectedEventFilter;
    const matchQ = att.studentName.toLowerCase().includes(attendeeSearch.toLowerCase()) ||
                   att.studentRoll.toLowerCase().includes(attendeeSearch.toLowerCase()) ||
                   att.passId.toLowerCase().includes(attendeeSearch.toLowerCase());
    return matchEvt && matchQ;
  });

  return (
    <main className="min-h-screen bg-[#fbfbf9] text-[#111116] pb-20">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed top-20 right-6 z-50 bg-[#111116] text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-semibold border border-[#d4af37]/40 animate-in slide-in-from-top duration-300">
          <Check className="w-4 h-4 text-[#fed65b]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Admin Header */}
      <section className="bg-[#111116] text-white border-b border-[#d4af37]/30 pt-7 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-white">EventHive Admin</h1>
            <p className="text-sm text-neutral-400 mt-0.5">Events, users and passes</p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={handleOpenCreateEvent}
              className="bg-gold-gradient text-white px-4 py-2.5 rounded-xl font-bold text-sm shadow-gold-glow hover:opacity-95 transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>New event</span>
            </button>
            <button
              onClick={() => handleOpenIssuePass()}
              className="bg-white/10 hover:bg-white/20 border border-white/20 text-white px-3.5 py-2.5 rounded-xl font-semibold text-sm transition-colors flex items-center gap-2"
            >
              <Ticket className="w-4 h-4 text-[#fed65b]" />
              <span>Free pass</span>
            </button>
            <button
              onClick={() => void refreshAll()}
              disabled={syncing}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-neutral-300 hover:text-white transition-colors disabled:opacity-60"
              title="Refresh data"
              aria-label="Refresh data"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleLock}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-neutral-300 hover:text-white transition-colors"
              title="Lock admin"
              aria-label="Lock admin"
            >
              <Lock className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-[1440px] mx-auto mt-6 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {([
            { id: 'overview', label: 'Overview', icon: LayoutDashboard, count: null },
            { id: 'events', label: 'Events', icon: Calendar, count: events.length },
            { id: 'users', label: 'Users', icon: UserRound, count: usersCount },
            { id: 'attendees', label: 'Attendees', icon: Users, count: attendees.length },
            { id: 'feedback', label: 'Feedback', icon: MessageSquare, count: feedbackList.length },
          ] as const).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 text-sm font-semibold flex items-center gap-2 shrink-0 border-b-2 transition-colors ${
                  active ? 'border-[#fed65b] text-white' : 'border-transparent text-neutral-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span className={`px-1.5 rounded-full text-[11px] ${active ? 'bg-[#fed65b] text-[#111116] font-bold' : 'bg-white/15 text-neutral-200'}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Admin Content Container */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 mt-8">

        {/* ===================== OVERVIEW ===================== */}
        {syncing && activeTab !== 'users' && (
          <Loader compact text={activeTab === 'overview' ? 'Loading dashboard…' : activeTab === 'events' ? 'Loading events…' : activeTab === 'attendees' ? 'Loading attendees…' : 'Loading feedback…'} />
        )}

        {!syncing && activeTab === 'overview' && (() => {
          const checkedIn = attendees.filter((a) => a.isCheckedIn).length;
          const avgRating = feedbackList.length
            ? (feedbackList.reduce((sum, f) => sum + f.rating, 0) / feedbackList.length).toFixed(1)
            : '—';
          const stats = [
            { label: 'Events', value: events.length, icon: Calendar, tab: 'events' as const },
            { label: 'Users', value: usersCount ?? '—', icon: UserRound, tab: 'users' as const },
            { label: 'Passes issued', value: attendees.length, icon: Ticket, tab: 'attendees' as const },
            { label: 'Checked in', value: checkedIn, icon: CheckCircle2, tab: 'attendees' as const },
            { label: 'Avg. rating', value: avgRating, icon: Star, tab: 'feedback' as const },
          ];
          const recent = [...attendees]
            .sort((x, y) => new Date(y.bookingDate).getTime() - new Date(x.bookingDate).getTime())
            .slice(0, 6);
          return (
            <div className="space-y-6">
              {usersError && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 text-rose-800 px-4 py-3 text-sm">
                  User list could not be loaded: {usersError}
                </div>
              )}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                {stats.map((st) => {
                  const Icon = st.icon;
                  return (
                    <button
                      key={st.label}
                      onClick={() => setActiveTab(st.tab)}
                      className="text-left bg-white border border-[#e8e5dc] rounded-2xl p-4 shadow-sm hover:border-[#d4af37] hover:shadow-md transition-all"
                    >
                      <Icon className="w-4 h-4 text-[#b8860b]" />
                      <div className="font-serif text-3xl font-bold tabular-nums mt-2 text-[#111116]">{st.value}</div>
                      <div className="text-xs text-[#62626e] mt-0.5">{st.label}</div>
                    </button>
                  );
                })}
              </div>

              <div className="grid lg:grid-cols-5 gap-6">
                <div className="lg:col-span-3 bg-white border border-[#e8e5dc] rounded-2xl p-5 shadow-sm">
                  <h2 className="font-serif text-lg font-bold mb-3">Events</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="text-left text-xs text-[#62626e]">
                        <tr><th className="py-2 pr-3 font-semibold">Event</th><th className="pr-3 font-semibold">Date</th><th className="pr-3 font-semibold text-right">Passes</th><th className="font-semibold text-right">Checked in</th></tr>
                      </thead>
                      <tbody>
                        {events.map((ev) => {
                          const list = attendees.filter((a) => a.eventId === ev.id);
                          return (
                            <tr key={ev.id} className="border-t border-[#f4f3ef]">
                              <td className="py-2.5 pr-3 font-semibold text-[#111116]">{ev.title}</td>
                              <td className="pr-3 text-[#62626e] whitespace-nowrap">{ev.dateStr}</td>
                              <td className="pr-3 text-right tabular-nums">{list.length}</td>
                              <td className="text-right tabular-nums">{list.filter((a) => a.isCheckedIn).length}</td>
                            </tr>
                          );
                        })}
                        {!events.length && <tr><td colSpan={4} className="py-6 text-center text-[#62626e]">No events yet.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-2 bg-white border border-[#e8e5dc] rounded-2xl p-5 shadow-sm">
                  <h2 className="font-serif text-lg font-bold mb-3">Recent passes</h2>
                  <ul className="space-y-2.5">
                    {recent.map((a) => (
                      <li key={a.id} className="flex items-center justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <div className="font-semibold text-[#111116] truncate">{a.studentName}</div>
                          <div className="text-xs text-[#62626e] truncate">{a.eventTitle}</div>
                        </div>
                        <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${a.isCheckedIn ? 'bg-emerald-50 text-emerald-700' : 'bg-[#f4f3ef] text-[#62626e]'}`}>
                          {a.isCheckedIn ? 'Checked in' : 'Booked'}
                        </span>
                      </li>
                    ))}
                    {!recent.length && <li className="py-6 text-center text-sm text-[#62626e]">No passes yet.</li>}
                  </ul>
                </div>
              </div>
            </div>
          );
        })()}

        {activeTab === 'events' && (
          <div className="space-y-6">
            {/* Search and Category Filter Toolbar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-4 bg-white border border-[#e8e5dc] rounded-2xl shadow-sm">
              <div className="flex items-center gap-2 flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#888894]" />
                <input
                  type="text"
                  placeholder="Search events by title, venue, or keywords..."
                  value={eventSearch}
                  onChange={(e) => setEventSearch(e.target.value)}
                  className="w-full text-xs sm:text-sm bg-transparent outline-none"
                />
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'cultural', label: 'Cultural' },
                  { id: 'tech', label: 'Tech' },
                  { id: 'sports', label: 'Sports' },
                  { id: 'workshops', label: 'Workshops' },
                  { id: 'diplomatic', label: 'Diplomatic' },
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCategoryFilter(c.id)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                      selectedCategoryFilter === c.id
                        ? 'bg-[#111116] text-white'
                        : 'bg-[#f4f3ef] text-[#62626e] hover:bg-[#e8e5dc]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Events Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((evt) => (
                <div
                  key={evt.id}
                  className="bg-white border border-[#e8e5dc] rounded-3xl overflow-hidden shadow-sm hover:shadow-card-elevated transition-all flex flex-col justify-between"
                >
                  {/* Top Badge & Header */}
                  <div>
                    <div className={`p-4 ${evt.bannerImage ? 'relative min-h-[140px]' : `bg-gradient-to-r ${evt.gradient}`} text-white relative overflow-hidden flex flex-col justify-between`}>
                      {evt.bannerImage && (
                        <>
                          <img src={evt.bannerImage} alt={evt.title} className="absolute inset-0 w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/30" />
                        </>
                      )}
                      <div className="relative z-10 flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-sm">
                          {evt.categoryLabel}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500 text-white">
                          {evt.isFree ? 'Free Pass' : `₹${evt.ticketPrice || 199}`}
                        </span>
                      </div>
                      <div className="relative z-10 mt-3">
                        <h3 className="font-serif font-bold text-lg text-white leading-snug drop-shadow-sm">
                          {evt.title}
                        </h3>
                        {evt.subtitle && (
                          <p className="text-xs text-amber-200 mt-0.5 line-clamp-1 drop-shadow-sm">{evt.subtitle}</p>
                        )}
                      </div>
                    </div>

                    {/* Details Body */}
                    <div className="p-4 space-y-3">
                      <div className="space-y-1 text-xs text-[#62626e]">
                        <p className="flex items-center gap-1.5 font-medium text-[#111116]">
                          <Calendar className="w-3.5 h-3.5 text-[#b8860b]" />
                          <span>{evt.dateStr}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#888894]" />
                          <span className="line-clamp-1">{evt.venue}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#888894]" />
                          <span>{evt.attendees} Registered Attendees</span>
                        </p>
                      </div>

                      <p className="text-xs text-[#62626e] line-clamp-2 leading-relaxed">
                        {evt.summary}
                      </p>

                      {/* Perks Preview */}
                      {evt.perks && evt.perks.length > 0 && (
                        <div className="pt-2 border-t border-[#f4f3ef] flex flex-wrap gap-1">
                          {evt.perks.slice(0, 2).map((perk, pi) => (
                            <span key={pi} className="text-[10px] bg-amber-50 text-[#7b5800] px-2 py-0.5 rounded border border-[#d4af37]/30">
                              ✓ {perk}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Bottom Controls */}
                  <div className="p-4 bg-[#fbfbf9] border-t border-[#e8e5dc] flex items-center justify-between">
                    <button
                      onClick={() => handleOpenIssuePass(evt.id)}
                      className="text-xs font-bold text-[#b8860b] hover:underline flex items-center gap-1"
                    >
                      <Ticket className="w-3.5 h-3.5" />
                      Issue Free Pass
                    </button>
                    
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenEditEvent(evt)}
                        className="p-2 rounded-lg bg-white border border-[#e8e5dc] text-[#111116] hover:bg-[#f4f3ef] transition-colors"
                        title="Edit Event Details"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteEvent(evt.id, evt.title)}
                        className="p-2 rounded-lg bg-white border border-[#e8e5dc] text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete Event"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===================== TAB 2: ATTENDEES DIRECTORY ===================== */}
        {activeTab === 'attendees' && (
          <div className="space-y-6">
            {selectedEventFilter !== 'all' && (
              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={() => { setSelectedEventFilter('all'); setAttendeeSearch(''); }}
                  className="text-sm font-semibold text-[#7b5800] hover:underline"
                >
                  ← All events
                </button>
                <h2 className="font-serif text-xl font-bold text-[#111116] truncate">
                  {events.find((e) => e.id === selectedEventFilter)?.title}
                </h2>
              </div>
            )}

            {selectedEventFilter !== 'all' && (
              <AttendeeInsights
                attendees={attendees.filter((a) => a.eventId === selectedEventFilter)}
                users={usersData}
                usersError={usersError}
              />
            )}

            {/* Search */}
            <div className="flex items-center gap-2 p-4 bg-white border border-[#e8e5dc] rounded-2xl shadow-sm">
              <Search className="w-4 h-4 text-[#888894]" />
              <input
                type="text"
                placeholder="Search by name, roll number or pass ID"
                value={attendeeSearch}
                onChange={(e) => setAttendeeSearch(e.target.value)}
                className="w-full text-sm bg-transparent outline-none"
              />
            </div>

            {selectedEventFilter === 'all' && !attendeeSearch && (
              <AttendeeEventList events={events} attendees={attendees} onPick={setSelectedEventFilter} />
            )}

            {/* Attendees Table / Card List */}
            {(selectedEventFilter !== 'all' || attendeeSearch) && (
            <div className="bg-white border border-[#e8e5dc] rounded-3xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#fbfbf9] border-b border-[#e8e5dc] text-[#62626e] uppercase tracking-wider font-semibold text-[10px]">
                    <tr>
                      <th className="py-3.5 px-4">Attendee / Scholar</th>
                      <th className="py-3.5 px-4">Event Program</th>
                      <th className="py-3.5 px-4">Pass ID & Tier</th>
                      <th className="py-3.5 px-4">Gate / Seat</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f4f3ef]">
                    {filteredAttendees.map((att) => (
                      <tr key={att.id} className="hover:bg-[#fcfbf7] transition-colors">
                        {/* Student Column */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#fed65b] to-[#d4af37] text-[#745c00] font-bold text-xs flex items-center justify-center shrink-0">
                              {att.studentAvatar ? (
                                <img src={att.studentAvatar} alt={att.studentName} className="w-full h-full rounded-full object-cover" />
                              ) : (
                                att.studentName[0]
                              )}
                            </div>
                            <div>
                              <div className="font-bold text-[#111116]">{att.studentName}</div>
                              <div className="text-[10px] font-mono text-[#888894]">{att.studentRoll}</div>
                              <div className="text-[10px] text-[#62626e] truncate max-w-[180px]">{att.studentCourse}</div>
                            </div>
                          </div>
                        </td>

                        {/* Event Column */}
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#111116] line-clamp-1">{att.eventTitle}</div>
                          <div className="text-[10px] text-[#888894]">{att.bookingDate}</div>
                        </td>

                        {/* Pass ID & Tier */}
                        <td className="py-3.5 px-4">
                          <div className="font-mono font-bold text-[#b8860b]">{att.passId}</div>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-[#7b5800] border border-[#d4af37]/30">
                            {att.passType}
                          </span>
                        </td>

                        {/* Gate / Seat */}
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-[#111116]">{att.gateInfo}</div>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          {att.isCheckedIn ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3 h-3" />
                              Checked-In ({att.checkedInAt || 'Verified'})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              <Clock className="w-3 h-3" />
                              Pending Entry
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handleToggleAttendeeCheckIn(att.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                              att.isCheckedIn
                                ? 'bg-neutral-100 text-[#62626e] hover:bg-neutral-200'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
                            }`}
                          >
                            {att.isCheckedIn ? 'Undo Check-In' : 'Mark Entry'}
                          </button>
                        </td>
                      </tr>
                    ))}

                    {filteredAttendees.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#888894]">
                          No attendees found matching current filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            )}
          </div>
        )}

        {activeTab === 'users' && <AdminUsersTab notify={(m) => { setToastMsg(m); setTimeout(() => setToastMsg(null), 3500); }} />}

        {/* ===================== TAB 3: STUDENT FEEDBACK ===================== */}
        {activeTab === 'feedback' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#e8e5dc] rounded-3xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#e8e5dc]">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-[#111116]">
                    Student & Attendee Feedback
                  </h3>
                  <p className="text-xs text-[#62626e] mt-1">
                    Real reviews and suggestions submitted by attendees across all campus events.
                  </p>
                </div>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-50 text-[#b8860b] border border-[#d4af37]/30">
                  {feedbackList.length} Submissions
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {feedbackList.map((fb) => (
                  <div
                    key={fb.id}
                    className="p-5 rounded-2xl bg-[#fbfbf9] border border-[#e8e5dc] space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-amber-500">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < fb.rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-300'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] text-[#888894] font-mono">{fb.createdAt}</span>
                    </div>

                    <p className="text-xs text-[#111116] leading-relaxed italic">
                      &ldquo;{fb.message}&rdquo;
                    </p>

                    <div className="pt-2 border-t border-[#e8e5dc] flex items-center justify-between text-[11px]">
                      <div>
                        <strong className="text-[#111116] block">{fb.studentName}</strong>
                        <span className="text-[#888894] font-mono">{fb.studentRoll}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-white border border-[#e8e5dc] text-[#62626e] font-medium text-[10px]">
                        {fb.category}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ===================== MODAL: CREATE / EDIT EVENT ===================== */}
      {isEventModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
          <div 
            className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] shadow-2xl overflow-y-auto border border-[#e8e5dc]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-[#e8e5dc] px-6 py-4 flex items-center justify-between z-10">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#b8860b]" />
                <h3 className="font-serif font-bold text-lg text-[#111116]">
                  {editingEventId ? 'Edit Event Details' : 'Upload New Campus Event'}
                </h3>
              </div>
              <button
                onClick={() => setIsEventModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#f4f3ef] hover:bg-[#e8e5dc] flex items-center justify-center transition-colors text-[#111116]"
              >
                &times;
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveEvent} className="p-6 space-y-5 text-xs">
              {/* Event Title & Subtitle */}
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-[#111116] mb-1">
                    Event Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Thanganat 2026 — Live Garba Mahotsav"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#e8e5dc] rounded-xl outline-none focus:border-[#b8860b]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#111116] mb-1">
                    Subtitle / Theme Line
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 9 Nights of Traditional Folk Rhythm"
                    value={formSubtitle}
                    onChange={(e) => setFormSubtitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#e8e5dc] rounded-xl outline-none focus:border-[#b8860b]"
                  />
                </div>
              </div>

              {/* Category & Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#111116] mb-1">
                    Category *
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => {
                      const val = e.target.value as any;
                      setFormCategory(val);
                      const map: Record<string, string> = {
                        cultural: 'Cultural & Arts',
                        tech: 'Tech & Coding',
                        sports: 'Sports & E-Sports',
                        workshops: 'Workshops & Seminars',
                        diplomatic: 'Diplomatic Club',
                      };
                      setFormCategoryLabel(map[val] || 'Campus Event');
                    }}
                    className="w-full px-3 py-2 border border-[#e8e5dc] rounded-xl outline-none focus:border-[#b8860b] bg-white"
                  >
                    <option value="cultural">Cultural & Arts</option>
                    <option value="tech">Tech & Coding</option>
                    <option value="sports">Sports & E-Sports</option>
                    <option value="workshops">Workshops & Seminars</option>
                    <option value="diplomatic">Diplomatic Club</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#111116] mb-1">
                    Badge / Status Tag
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Happening Now / Flagship Event"
                    value={formBadge}
                    onChange={(e) => setFormBadge(e.target.value)}
                    className="w-full px-3 py-2 border border-[#e8e5dc] rounded-xl outline-none focus:border-[#b8860b]"
                  />
                </div>
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#111116] mb-1">
                    Date & Timing Label *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Wed, Oct 4 • 7:00 PM - 12:00 AM"
                    value={formDateStr}
                    onChange={(e) => setFormDateStr(e.target.value)}
                    className="w-full px-3 py-2 border border-[#e8e5dc] rounded-xl outline-none focus:border-[#b8860b]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111116] mb-1">
                    Short Tag (Mon / Day)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="OCT"
                      value={formMonth}
                      onChange={(e) => setFormMonth(e.target.value)}
                      className="w-1/2 px-2 py-2 border border-[#e8e5dc] rounded-xl text-center uppercase font-bold"
                    />
                    <input
                      type="text"
                      placeholder="04"
                      value={formDay}
                      onChange={(e) => setFormDay(e.target.value)}
                      className="w-1/2 px-2 py-2 border border-[#e8e5dc] rounded-xl text-center font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Venue */}
              <div>
                <label className="block font-semibold text-[#111116] mb-1">
                  Venue & Gate Instructions *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. New Cricket Ground, SU Campus (Gate 02 Turnstile)"
                  value={formVenue}
                  onChange={(e) => setFormVenue(e.target.value)}
                  className="w-full px-3 py-2 border border-[#e8e5dc] rounded-xl outline-none focus:border-[#b8860b]"
                />
              </div>

              {/* Summary / About */}
              <div>
                <label className="block font-semibold text-[#111116] mb-1">
                  Summary & About Section *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Write full details about the fest, what attendees can expect, attire, acoustic arrangements..."
                  value={formAboutText}
                  onChange={(e) => {
                    setFormAboutText(e.target.value);
                    setFormSummary(e.target.value);
                  }}
                  className="w-full px-3 py-2 border border-[#e8e5dc] rounded-xl outline-none focus:border-[#b8860b]"
                />
              </div>

              {/* Ticketing & Free Pass Settings */}
              <div className="p-4 bg-[#fbfbf9] rounded-2xl border border-[#e8e5dc] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <strong className="block text-[#111116]">Ticket Pricing Policy</strong>
                    <span className="text-[11px] text-[#62626e]">Toggle whether attendees can claim free pass or pay via UPI QR</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFormIsFree(true);
                        setFormTicketPrice(0);
                      }}
                      className={`px-3 py-1 rounded-lg font-bold text-xs ${
                        formIsFree ? 'bg-[#111116] text-white' : 'bg-white border text-[#62626e]'
                      }`}
                    >
                      Free Pass
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormIsFree(false)}
                      className={`px-3 py-1 rounded-lg font-bold text-xs ${
                        !formIsFree ? 'bg-[#b8860b] text-white' : 'bg-white border text-[#62626e]'
                      }`}
                    >
                      Paid Pass (UPI)
                    </button>
                  </div>
                </div>

                {!formIsFree && (
                  <div className="flex items-center gap-3 pt-2">
                    <span className="font-semibold text-[#111116]">Ticket Fee (₹ INR):</span>
                    <input
                      type="number"
                      min={10}
                      value={formTicketPrice}
                      onChange={(e) => setFormTicketPrice(Number(e.target.value))}
                      className="w-28 px-3 py-1.5 border rounded-lg font-mono font-bold text-[#b8860b]"
                    />
                  </div>
                )}
              </div>

              {/* Pass Color Theme */}
              <div>
                <label className="block font-semibold text-[#111116] mb-1.5">
                  Digital Pass Color Theme
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {[
                    { id: 'gold', label: 'Gold (Garba)', class: 'bg-amber-600' },
                    { id: 'indigo', label: 'Indigo (Tech)', class: 'bg-indigo-600' },
                    { id: 'emerald', label: 'Emerald (Sports)', class: 'bg-emerald-600' },
                    { id: 'rose', label: 'Rose (Music)', class: 'bg-rose-600' },
                    { id: 'dark', label: 'Dark (Classic)', class: 'bg-neutral-900' },
                  ].map((thm) => (
                    <button
                      key={thm.id}
                      type="button"
                      onClick={() => setFormPassTheme(thm.id)}
                      className={`p-2 rounded-xl border text-center transition-all ${
                        formPassTheme === thm.id ? 'border-[#111116] ring-2 ring-[#d4af37]' : 'border-[#e8e5dc]'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full mx-auto mb-1 ${thm.class}`} />
                      <span className="text-[10px] font-semibold">{thm.label.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Event Visual Photo / Banner (Visible to users) */}
              <div className="p-4 bg-[#fbfbf9] rounded-2xl border border-[#e8e5dc] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <label className="block font-bold text-[#111116]">
                      Event Cover Photo / Visual Banner *
                    </label>
                    <span className="text-[11px] text-[#62626e]">
                      Upload an image file from device, paste a URL, or choose a campus preset.
                    </span>
                  </div>
                  {formBannerImage && (
                    <button
                      type="button"
                      onClick={() => setFormBannerImage('')}
                      className="text-[11px] text-rose-600 font-semibold hover:underline"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>

                {/* Banner Preview */}
                {formBannerImage && (
                  <div className="relative h-32 rounded-xl overflow-hidden border border-[#d4af37]/40 shadow-sm">
                    <img src={formBannerImage} alt="Event Preview" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
                    <span className="absolute bottom-2 left-3 text-white text-[11px] font-bold">
                      ✓ Photo Active — Visible on Campus Gateways
                    </span>
                  </div>
                )}

                {/* File Upload & URL Input */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="block text-[11px] font-semibold text-[#111116] mb-1">
                      Option A: Upload From Computer / Phone
                    </span>
                    <label className="cursor-pointer flex items-center justify-center gap-2 px-3 py-2 border-2 border-dashed border-[#d4af37]/60 hover:border-[#b8860b] bg-white rounded-xl text-xs font-semibold text-[#7b5800] transition-colors">
                      <Upload className="w-4 h-4" />
                      <span>Choose Image File</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div>
                    <span className="block text-[11px] font-semibold text-[#111116] mb-1">
                      Option B: Image Web URL
                    </span>
                    <input
                      type="url"
                      placeholder="https://images.unsplash.com/..."
                      value={formBannerImage}
                      onChange={(e) => setFormBannerImage(e.target.value)}
                      className="w-full px-3 py-2 border border-[#e8e5dc] rounded-xl outline-none focus:border-[#b8860b] text-xs bg-white"
                    />
                  </div>
                </div>

                {/* Preset University Event Banners */}
                <div>
                  <span className="block text-[11px] font-semibold text-[#62626e] mb-1.5">
                    Or select a university banner preset:
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {PRESET_BANNERS.map((pre, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setFormBannerImage(pre.url)}
                        className={`text-[10px] font-semibold px-2 py-1.5 rounded-lg border text-center transition-all truncate ${
                          formBannerImage === pre.url
                            ? 'bg-[#111116] text-[#fed65b] border-[#111116]'
                            : 'bg-white text-[#2d2d34] border-[#e8e5dc] hover:border-[#b8860b]'
                        }`}
                      >
                        {pre.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Organizer / Directorate */}
              <div>
                <label className="block font-semibold text-[#111116] mb-1">
                  Organizing Body / Directorate *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Swaminarayan University Cultural Directorate, Dept of CSE"
                  value={formOrganizer}
                  onChange={(e) => setFormOrganizer(e.target.value)}
                  className="w-full px-3 py-2 border border-[#e8e5dc] rounded-xl outline-none focus:border-[#b8860b]"
                />
              </div>

              {/* Dynamic Rules Builder */}
              <div className="space-y-2">
                <label className="block font-semibold text-[#111116]">
                  Event Rules & Guidelines ({formRules.length})
                </label>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {formRules.map((r, ri) => (
                    <div key={ri} className="flex items-center justify-between p-2 rounded-xl bg-[#fbfbf9] border border-[#e8e5dc] text-xs">
                      <span className="text-[#2d2d34]">• {r}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveRule(ri)}
                        className="text-rose-500 hover:text-rose-700 font-bold ml-2"
                        title="Remove"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add specific rule (e.g. Traditional dress mandatory, gates close at 8 PM)"
                    value={newRuleInput}
                    onChange={(e) => setNewRuleInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddRule(); }}}
                    className="flex-1 px-3 py-2 border border-[#e8e5dc] rounded-xl outline-none focus:border-[#b8860b] text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddRule}
                    className="px-3 py-2 rounded-xl bg-[#f4f3ef] hover:bg-[#e8e5dc] text-[#111116] font-bold text-xs"
                  >
                    + Add Rule
                  </button>
                </div>
              </div>

              {/* Dynamic Perks Builder */}
              <div className="space-y-2">
                <label className="block font-semibold text-[#111116]">
                  Perks & Privileges ({formPerks.length})
                </label>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {formPerks.map((p, pi) => (
                    <div key={pi} className="flex items-center justify-between p-2 rounded-xl bg-[#fbfbf9] border border-[#e8e5dc] text-xs">
                      <span className="text-[#2d2d34]">✓ {p}</span>
                      <button
                        type="button"
                        onClick={() => handleRemovePerk(pi)}
                        className="text-rose-500 hover:text-rose-700 font-bold ml-2"
                        title="Remove"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add attendee perk (e.g. Verified digital certificate, Dinner box voucher)"
                    value={newPerkInput}
                    onChange={(e) => setNewPerkInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddPerk(); }}}
                    className="flex-1 px-3 py-2 border border-[#e8e5dc] rounded-xl outline-none focus:border-[#b8860b] text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddPerk}
                    className="px-3 py-2 rounded-xl bg-[#f4f3ef] hover:bg-[#e8e5dc] text-[#111116] font-bold text-xs"
                  >
                    + Add Perk
                  </button>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEventModalOpen(false)}
                  className="px-4 py-2 font-semibold text-[#62626e]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-gold-gradient text-white px-6 py-2.5 rounded-xl font-bold uppercase tracking-wider shadow-gold-glow hover:opacity-95"
                >
                  {editingEventId ? 'Save Changes' : 'Publish Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== MODAL: ISSUE FREE PASS ===================== */}
      {isIssuePassModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
          <div 
            className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-6 border border-[#e8e5dc] space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Ticket className="w-5 h-5 text-[#b8860b]" />
                <h3 className="font-serif font-bold text-base text-[#111116]">
                  Issue Complimentary Free Pass
                </h3>
              </div>
              <button
                onClick={() => setIsIssuePassModalOpen(false)}
                className="w-7 h-7 rounded-full bg-[#f4f3ef] hover:bg-[#e8e5dc] flex items-center justify-center"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleIssuePassSubmit} className="space-y-3.5">
              <div>
                <label className="block font-semibold text-[#111116] mb-1">
                  Select Event *
                </label>
                <select
                  value={issueEventId}
                  onChange={(e) => setIssueEventId(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl bg-white outline-none font-medium"
                >
                  {events.map((e) => (
                    <option key={e.id} value={e.id}>{e.title}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#111116] mb-1">
                  Student Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shivam Tripathi"
                  value={issueStudentName}
                  onChange={(e) => setIssueStudentName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#111116] mb-1">
                  Enrollment / Roll Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="SU202204192"
                  value={issueStudentRoll}
                  onChange={(e) => setIssueStudentRoll(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl font-mono outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#111116] mb-1">
                  Course *
                </label>
                <select
                  value={issueStudentCourse}
                  onChange={(e) => setIssueStudentCourse(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl bg-white outline-none"
                >
                  {AVAILABLE_COURSES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#111116] mb-1">
                  Pass Clearance Tier
                </label>
                <select
                  value={issuePassTier}
                  onChange={(e) => setIssuePassTier(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl bg-white outline-none font-medium"
                >
                  <option value="Admin Free Pass">Admin Free Pass (Full Access)</option>
                  <option value="VIP Student FastPass">VIP Student FastPass</option>
                  <option value="Special Guest Pass">Special Guest Pass</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t">
                <button
                  type="button"
                  onClick={() => setIsIssuePassModalOpen(false)}
                  className="px-3 py-2 text-[#62626e] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-gold-gradient text-white px-5 py-2 rounded-xl font-bold uppercase tracking-wider shadow-gold-glow hover:opacity-95"
                >
                  Issue Pass Now
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};
