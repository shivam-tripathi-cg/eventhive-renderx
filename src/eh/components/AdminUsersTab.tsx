import React, { useEffect, useMemo, useState } from 'react';
import { Loader } from './Loader';
import { Search, X, Save, Heart, Ticket, Clock, ShieldCheck, RefreshCw, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { DatabaseService } from '../data/dbStore';
import { AVAILABLE_COURSES } from '../data/eventsData';

type UserRow = {
  id: string; full_name: string; email: string | null; phone: string | null; account_type: string;
  roll_number: string | null; course: string | null; department: string | null; age: number | null; gender: string | null;
  created_at: string; last_sign_in_at: string | null; email_confirmed: boolean; is_admin: boolean;
  bookings_count: number; wishlist_count: number;
};

const fmt = (d?: string | null) => (d ? new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—');

export function AdminUsersTab({ notify }: { notify: (m: string) => void }) {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<UserRow | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc('admin_list_users');
    setLoadError(error ? error.message : null);
    setUsers(error ? [] : ((data as UserRow[]) || []));
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => {
    const s = q.toLowerCase().trim();
    if (!s) return users;
    return users.filter((u) => [u.full_name, u.email, u.phone, u.roll_number].some((v) => (v || '').toLowerCase().includes(s)));
  }, [users, q]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#e8e5dc] rounded-3xl p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-[#e8e5dc]">
          <div>
            <h2 className="font-serif text-xl font-bold">Users</h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#62626e]" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone, ID…" className="pl-9 pr-3 py-2 rounded-xl border border-[#e8e5dc] text-xs w-64" />
            </div>
            <button onClick={load} className="p-2 rounded-xl border border-[#e8e5dc] hover:bg-amber-50" aria-label="Refresh"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /></button>
          </div>
        </div>
        {loadError && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 px-4 py-3 text-sm flex items-center justify-between gap-3">
            <span>Could not load users: {loadError}</span>
            <button onClick={load} className="font-semibold underline">Retry</button>
          </div>
        )}
        {loading ? <Loader compact text="Loading users…" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-left text-[#62626e] uppercase tracking-wider text-[10px]">
                <tr><th className="py-2 pr-3">User</th><th className="pr-3">Type</th><th className="pr-3">Phone</th><th className="pr-3">Joined</th><th className="pr-3">Last login</th><th className="pr-3">Passes</th><th className="pr-3">Saved</th><th>Status</th></tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id} onClick={() => setSelected(u)} className="border-t border-[#e8e5dc] hover:bg-amber-50 cursor-pointer">
                    <td className="py-3 pr-3"><div className="font-bold">{u.full_name || '(no name)'}</div><div className="text-[#62626e]">{u.email}</div></td>
                    <td className="pr-3 capitalize">{u.account_type}{u.is_admin && <span className="ml-1 px-1.5 rounded bg-[#fed65b]/40 text-[#7b5800] font-bold">Admin</span>}</td>
                    <td className="pr-3">{u.phone || '—'}</td>
                    <td className="pr-3">{fmt(u.created_at)}</td>
                    <td className="pr-3">{fmt(u.last_sign_in_at)}</td>
                    <td className="pr-3 font-bold">{u.bookings_count}</td>
                    <td className="pr-3 font-bold">{u.wishlist_count}</td>
                    <td>{u.email_confirmed ? <span className="text-[#b8860b] font-bold">Verified</span> : <span className="text-[#62626e]">Pending</span>}</td>
                  </tr>
                ))}
                {!filtered.length && <tr><td colSpan={8} className="py-8 text-center text-[#62626e]">No users found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {selected && <UserDetail user={selected} onClose={() => setSelected(null)} onSaved={() => { notify('User profile updated.'); void load(); }} notify={notify} />}
    </div>
  );
}

function UserDetail({ user, onClose, onSaved, notify }: { user: UserRow; onClose: () => void; onSaved: () => void; notify: (m: string) => void }) {
  const [form, setForm] = useState({
    full_name: user.full_name || '', phone: user.phone || '', account_type: user.account_type, roll_number: user.roll_number || '',
    course: user.course || '', department: user.department || '', age: user.age?.toString() || '', gender: user.gender || '',
  });
  const [bookings, setBookings] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    const [b, w, l] = await Promise.all([
      supabase.from('bookings').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('wishlist').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      supabase.from('activity_logs').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(100),
    ]);
    setBookings(b.data || []); setWishlist(w.data || []); setLogs(l.data || []);
  };
  useEffect(() => { void loadAll(); }, [user.id]);

  const save = async () => {
    setSaving(true);
    const age = form.age.trim() ? parseInt(form.age, 10) : null;
    const { error } = await supabase.from('profiles').update({
      full_name: form.full_name.trim(), phone: form.phone.trim() || null, account_type: form.account_type,
      roll_number: form.roll_number.trim() || null, course: form.course, department: form.department.trim(),
      age: Number.isFinite(age as number) ? age : null, gender: form.gender || null,
    }).eq('id', user.id);
    setSaving(false);
    if (error) return notify('Save failed: ' + error.message);
    onSaved();
  };

  const removeSaved = async (eventId: string) => {
    const { error } = await supabase.from('wishlist').delete().eq('user_id', user.id).eq('event_id', eventId);
    if (error) return notify(error.message);
    void loadAll();
  };

  const toggleCheckIn = async (b: any) => {
    const next = !b.is_checked_in;
    const { error } = await supabase.from('bookings').update({ is_checked_in: next, checked_in_at: next ? new Date().toISOString() : null }).eq('id', b.id);
    if (error) return notify(error.message);
    void loadAll();
  };

  const title = (id: string) => DatabaseService.getEventById(id)?.title || id;
  const inp = 'w-full px-3 py-2 rounded-xl border border-[#e8e5dc] text-xs';
  const F = (k: keyof typeof form, label: string, el?: React.ReactNode) => (
    <label className="space-y-1 block"><span className="text-[10px] uppercase tracking-wider font-bold text-[#62626e]">{label}</span>
      {el ?? <input className={inp} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />}
    </label>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-end" onClick={onClose}>
      <div className="bg-[#fbfbf9] w-full max-w-2xl h-full overflow-y-auto p-6 space-y-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-serif text-2xl font-bold">{user.full_name || '(no name)'}</h2>
            <p className="text-xs text-[#62626e]">{user.email} · Joined {fmt(user.created_at)} · Last login {fmt(user.last_sign_in_at)}</p>
            {user.is_admin && <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-[#7b5800]"><ShieldCheck className="w-3 h-3" />Admin</span>}
          </div>
          <button onClick={onClose} aria-label="Close" className="p-2 rounded-xl hover:bg-amber-50"><X className="w-5 h-5" /></button>
        </div>

        <section className="bg-white border border-[#e8e5dc] rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-sm">Profile info</h3>
          <div className="grid grid-cols-2 gap-3">
            {F('full_name', 'Full name')}
            {F('phone', 'Phone')}
            {F('account_type', 'Account type', <select className={inp} value={form.account_type} onChange={(e) => setForm({ ...form, account_type: e.target.value })}><option value="student">Student</option><option value="faculty">Faculty</option><option value="guest">Guest</option></select>)}
            {F('roll_number', 'Student ID / Roll')}
            {F('course', 'Course', <select className={inp} value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })}><option value="">—</option>{AVAILABLE_COURSES.map((c) => <option key={c}>{c}</option>)}</select>)}
            {F('department', 'Department')}
            {F('age', 'Age')}
            {F('gender', 'Gender', <select className={inp} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option value="">—</option><option>Male</option><option>Female</option><option>Other</option></select>)}
          </div>
          <p className="text-[10px] text-[#62626e]">Email can't be changed here — it is the user's sign-in address.</p>
          <button onClick={save} disabled={saving} className="bg-gold-gradient text-white px-5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-gold-glow disabled:opacity-60"><Save className="w-4 h-4" />{saving ? 'Saving…' : 'Save changes'}</button>
        </section>

        <section className="bg-white border border-[#e8e5dc] rounded-2xl p-5 space-y-2">
          <h3 className="font-bold text-sm flex items-center gap-2"><Ticket className="w-4 h-4 text-[#b8860b]" />Passes ({bookings.length})</h3>
          {bookings.map((b) => (
            <div key={b.id} className="flex items-center justify-between border-t border-[#e8e5dc] pt-2 text-xs">
              <div><div className="font-bold">{b.pass?.eventTitle || title(b.event_id)}</div><div className="text-[#62626e]">{b.pass_id} · booked {fmt(b.created_at)}</div></div>
              <button onClick={() => toggleCheckIn(b)} className={`px-3 py-1 rounded-lg font-bold ${b.is_checked_in ? 'bg-[#fed65b]/40 text-[#7b5800]' : 'border border-[#e8e5dc]'}`}>{b.is_checked_in ? 'Checked in' : 'Mark checked in'}</button>
            </div>
          ))}
          {!bookings.length && <p className="text-xs text-[#62626e]">No passes yet.</p>}
        </section>

        <section className="bg-white border border-[#e8e5dc] rounded-2xl p-5 space-y-2">
          <h3 className="font-bold text-sm flex items-center gap-2"><Heart className="w-4 h-4 text-[#b8860b]" />Saved events ({wishlist.length})</h3>
          {wishlist.map((w) => (
            <div key={w.event_id} className="flex items-center justify-between border-t border-[#e8e5dc] pt-2 text-xs">
              <div><div className="font-bold">{title(w.event_id)}</div><div className="text-[#62626e]">saved {fmt(w.created_at)}</div></div>
              <button onClick={() => removeSaved(w.event_id)} aria-label="Remove" className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
          {!wishlist.length && <p className="text-xs text-[#62626e]">Nothing saved.</p>}
        </section>

        <section className="bg-white border border-[#e8e5dc] rounded-2xl p-5 space-y-2">
          <h3 className="font-bold text-sm flex items-center gap-2"><Clock className="w-4 h-4 text-[#b8860b]" />Activity & login history</h3>
          {logs.map((l) => (
            <div key={l.id} className="border-t border-[#e8e5dc] pt-2 text-xs flex justify-between gap-3">
              <div><span className={`font-bold ${l.type === 'login' ? 'text-[#b8860b]' : ''}`}>{l.title}</span> <span className="text-[#62626e]">— {l.description}</span></div>
              <span className="text-[#62626e] shrink-0">{fmt(l.created_at)}</span>
            </div>
          ))}
          {!logs.length && <p className="text-xs text-[#62626e]">No activity recorded yet.</p>}
        </section>
      </div>
    </div>
  );
}
