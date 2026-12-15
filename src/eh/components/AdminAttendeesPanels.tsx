import React from 'react';
import { Users, CheckCircle2, ChevronRight } from 'lucide-react';
import type { AttendeeRecord } from '../data/dbStore';

export interface AdminUserLite {
  email?: string | null;
  gender?: string | null;
  department?: string | null;
  course?: string | null;
}

interface EventLite { id: string; title: string; dateStr: string }

/** Event-wise list: click an event to open its attendees. */
export const AttendeeEventList: React.FC<{
  events: EventLite[];
  attendees: AttendeeRecord[];
  onPick: (eventId: string) => void;
}> = ({ events, attendees, onPick }) => {
  const rows = events
    .map((ev) => {
      const list = attendees.filter((a) => a.eventId === ev.id);
      return { ev, total: list.length, checkedIn: list.filter((a) => a.isCheckedIn).length };
    })
    .sort((a, b) => b.total - a.total);

  if (!rows.length) return <p className="py-10 text-center text-sm text-[#62626e]">No events yet.</p>;

  return (
    <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {rows.map(({ ev, total, checkedIn }) => (
        <button
          key={ev.id}
          onClick={() => onPick(ev.id)}
          className="group text-left bg-white border border-[#e8e5dc] rounded-2xl p-5 shadow-sm hover:border-[#d4af37] hover:shadow-md transition-all"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-serif font-bold text-base text-[#111116] truncate">{ev.title}</div>
              <div className="text-xs text-[#62626e] mt-0.5">{ev.dateStr}</div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#b8860b] shrink-0 mt-1 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <div className="mt-4 flex items-center gap-5 text-sm">
            <span className="flex items-center gap-1.5 text-[#2d2d34]"><Users className="w-4 h-4 text-[#b8860b]" /><b className="tabular-nums">{total}</b> attendees</span>
            <span className="flex items-center gap-1.5 text-[#2d2d34]"><CheckCircle2 className="w-4 h-4 text-[#15803d]" /><b className="tabular-nums">{checkedIn}</b> checked in</span>
          </div>
        </button>
      ))}
    </div>
  );
};

/** Boys / girls / department breakdown for one event's attendees. */
export const AttendeeInsights: React.FC<{
  attendees: AttendeeRecord[];
  users: AdminUserLite[];
  usersError: string | null;
}> = ({ attendees, users, usersError }) => {
  const byEmail = new Map<string, AdminUserLite>();
  users.forEach((u) => { if (u.email) byEmail.set(u.email.toLowerCase(), u); });

  let boys = 0, girls = 0, other = 0;
  const depts = new Map<string, number>();
  attendees.forEach((a) => {
    const u = byEmail.get((a.studentEmail || '').toLowerCase());
    const g = (u?.gender || '').toLowerCase();
    if (g === 'male') boys++;
    else if (g === 'female') girls++;
    else other++;
    const dept = (u?.department || u?.course || a.studentCourse || '').trim() || 'Not set';
    depts.set(dept, (depts.get(dept) || 0) + 1);
  });
  const deptRows = [...depts.entries()].sort((a, b) => b[1] - a[1]);
  const max = deptRows[0]?.[1] || 1;
  const checkedIn = attendees.filter((a) => a.isCheckedIn).length;

  const tiles = [
    { label: 'Attendees', value: attendees.length },
    { label: 'Checked in', value: checkedIn },
    { label: 'Boys', value: boys },
    { label: 'Girls', value: girls },
    ...(other > 0 ? [{ label: 'Other / not set', value: other }] : []),
  ];

  return (
    <div className="space-y-4">
      {usersError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-800 px-4 py-2.5 text-sm">
          Gender and department details could not be loaded: {usersError}
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {tiles.map((t) => (
          <div key={t.label} className="bg-white border border-[#e8e5dc] rounded-2xl p-4 shadow-sm">
            <div className="font-serif text-3xl font-bold tabular-nums text-[#111116]">{t.value}</div>
            <div className="text-xs text-[#62626e] mt-0.5">{t.label}</div>
          </div>
        ))}
      </div>
      <div className="bg-white border border-[#e8e5dc] rounded-2xl p-5 shadow-sm">
        <h3 className="font-serif text-lg font-bold mb-3">By department</h3>
        {deptRows.length === 0 ? (
          <p className="text-sm text-[#62626e]">No attendees yet.</p>
        ) : (
          <ul className="space-y-2.5">
            {deptRows.map(([name, n]) => (
              <li key={name} className="text-sm">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[#2d2d34] truncate pr-3">{name}</span>
                  <span className="font-semibold tabular-nums text-[#111116]">{n}</span>
                </div>
                <div className="h-2 rounded-full bg-[#f4f3ef] overflow-hidden">
                  <div className="h-full rounded-full bg-gold-gradient" style={{ width: `${Math.max((n / max) * 100, 4)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
