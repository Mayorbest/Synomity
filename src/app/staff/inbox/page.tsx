'use client';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { STATUS_STYLE, StaffShell, useAlarm } from '@/components/StaffShell';
import { ErrorText, fmtTime, Icon, ICONS } from '@/components/ui';
import { URGENT_ALARM_MINUTES } from '@/config';
import { api } from '@/lib/api';
import { db } from '@/lib/firebase-client';
import type { ConvRow } from '@/lib/types';



const TABS = ['all', 'urgent', 'new', 'claimed', 'forwarded', 'closed'] as const;

function Inbox() {
  const [rows, setRows] = useState<ConvRow[]>([]);
  const [tab, setTab] = useState<(typeof TABS)[number]>('all');
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const q = query(collection(db(), 'conversations'), orderBy('lastActivityAt', 'desc'), limit(300));
    return onSnapshot(q, (s) => setRows(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ConvRow, 'id'>) }))), (e) => setError(e.message));
  }, []);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const waiting = rows.filter((r) => r.urgent && r.status === 'new');
  const minutes = (r: ConvRow) => Math.floor((now - (r.urgentAt?.toMillis() ?? now)) / 60000);
  useAlarm(waiting.some((r) => r.alarm || minutes(r) >= URGENT_ALARM_MINUTES));

  const shown = useMemo(
    () =>
      rows.filter((r) => {
        if (search && !r.id.includes(search.trim().toUpperCase())) return false;
        if (tab === 'all') return true;
        if (tab === 'urgent') return r.urgent && r.status !== 'closed';
        return r.status === tab;
      }),
    [rows, tab, search],
  );
  const count = (t: (typeof TABS)[number]) => (t === 'all' ? null : rows.filter((r) => (t === 'urgent' ? r.urgent && r.status !== 'closed' : r.status === t)).length);

  async function claim(id: string) {
    try {
      await api(`/api/staff/conversations/${id}`, { action: 'claim' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not claim.');
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold text-forest">Inbox</h1>
        <label className="flex h-11 min-w-[240px] items-center gap-2 rounded-xl border border-line bg-white px-3.5">
          <Icon d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4-4" size={16} className="text-muted" />
          <input aria-label="Search by tracking ID" placeholder="Search by tracking ID" value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 bg-transparent text-sm outline-none" />
        </label>
      </div>
      <ErrorText>{error}</ErrorText>
      {waiting.map((r) => {
        const m = minutes(r);
        const left = URGENT_ALARM_MINUTES - m;
        return (
          <div key={r.id} role="alert" className={`flex flex-wrap items-center gap-3.5 rounded-2xl border-[1.5px] border-danger-line bg-danger-soft px-4 py-3.5 ${left <= 0 ? 'animate-pulse' : ''}`}>
            <Icon d={ICONS.warn} size={22} className="text-danger" />
            <div className="flex min-w-[220px] flex-1 flex-col">
              <span className="font-bold text-danger">Urgent: {r.id} has not been claimed</span>
              <span className="text-[13px] text-[#6E1A13]">Waiting {m} min · {left > 0 ? `alarm sounds in ${left} min` : 'ALARM ON'}</span>
            </div>
            <Link href={`/staff/c/${r.id}`} className="btn min-h-[44px] border border-danger-line bg-white text-sm text-danger">Read</Link>
            <button onClick={() => claim(r.id)} className="btn-danger min-h-[44px] text-sm">Claim now</button>
          </div>
        );
      })}
      <div role="tablist" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`chip capitalize ${tab === t ? 'border-forest bg-forest font-semibold text-white' : t === 'urgent' ? 'border-danger-line bg-white font-semibold text-danger' : 'border-line bg-white text-ink'}`}>
            {t}{count(t) !== null ? ` · ${count(t)}` : ''}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto rounded-[18px] border border-[#E1E9E5] bg-white">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="px-4 py-3.5 font-semibold">Tracking ID</th><th className="px-3 py-3.5 font-semibold">Category</th><th className="px-3 py-3.5 font-semibold">Message</th>
              <th className="px-3 py-3.5 font-semibold">Status</th><th className="px-3 py-3.5 font-semibold">Handled by</th><th className="px-4 py-3.5 font-semibold">Last activity</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className={`border-t border-[#EEF2F0] ${r.urgent && r.status === 'new' ? 'bg-[#FFF7F6]' : ''}`}>
                <td className="px-4 py-3.5"><Link href={`/staff/c/${r.id}`} className={`font-bold ${r.urgent && r.status !== 'closed' ? 'text-danger' : 'text-forest'} hover:underline`}>{r.id}</Link></td>
                <td className="px-3 py-3.5">{r.category}</td>
                <td className="max-w-[320px] truncate px-3 py-3.5 text-[#3B4F47]">{r.preview}</td>
                <td className="px-3 py-3.5">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${r.urgent && r.status === 'new' ? 'bg-danger text-white' : STATUS_STYLE[r.status]}`}>{r.urgent && r.status === 'new' ? 'Urgent' : r.status}</span>
                </td>
                <td className="px-3 py-3.5 text-muted">{r.forwardedToName ? `→ ${r.forwardedToName}` : r.claimedByName ?? 'Unclaimed'}</td>
                <td className="px-4 py-3.5 text-muted">{fmtTime(r.lastActivityAt?.toMillis())}</td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">Nothing here yet.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">Times are rounded to the hour to protect anonymity.</p>
    </div>
  );
}

export default function StaffInboxPage() {
  return <StaffShell allow={['exco']}><Inbox /></StaffShell>;
}
