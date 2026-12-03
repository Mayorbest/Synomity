'use client';
import { collection, doc, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Spinner, useAuth } from '@/components/AuthProvider';
import { STATUS_STYLE, StaffShell } from '@/components/StaffShell';
import { ReplyBox, StaffThread } from '@/components/StaffThread';
import { ErrorText, fmtTime } from '@/components/ui';
import { api } from '@/lib/api';
import { db } from '@/lib/firebase-client';
import type { ConvRow, StaffMsg } from '@/lib/types';

function Cases() {
  const { user } = useAuth();
  const router = useRouter();
  const selected = useSearchParams().get('id');
  const [cases, setCases] = useState<ConvRow[]>([]);
  const [messages, setMessages] = useState<StaffMsg[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showClosed, setShowClosed] = useState(false);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db(), 'conversations'), where('forwardedTo', '==', user.uid), orderBy('lastActivityAt', 'desc'));
    return onSnapshot(q, (s) => setCases(s.docs.map((d) => ({ id: d.id, ...d.data() }) as ConvRow)), (e) => setError(e.message));
  }, [user]);

  useEffect(() => {
    if (!selected) return setMessages([]);
    const ref = collection(doc(db(), 'conversations', selected), 'messages');
    return onSnapshot(query(ref, orderBy('seq')), (s) => setMessages(s.docs.map((d) => ({ id: d.id, ...d.data() }) as StaffMsg)), (e) => setError(e.message));
  }, [selected]);

  const current = cases.find((c) => c.id === selected);
  const list = cases.filter((c) => (showClosed ? c.status === 'closed' : c.status !== 'closed'));
  const act = (body: Record<string, unknown>) =>
    api(`/api/staff/conversations/${selected}`, body).then(() => setError(null)).catch((e) => { setError(e.message); throw e; });

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[26px] font-bold text-forest">My cases</h1>
        <p className="text-sm text-muted">Conversations forwarded to you by the Welfare Team. Students are shown by tracking ID only.</p>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-2.5">
          <div className="flex gap-2">
            <button onClick={() => setShowClosed(false)} className={`chip ${!showClosed ? 'border-forest bg-forest text-white' : 'border-line bg-white'}`}>Open</button>
            <button onClick={() => setShowClosed(true)} className={`chip ${showClosed ? 'border-forest bg-forest text-white' : 'border-line bg-white'}`}>Closed</button>
          </div>
          {list.map((c) => (
            <button key={c.id} onClick={() => router.replace(`/staff/cases?id=${c.id}`)}
              className={`flex flex-col gap-1 rounded-[14px] px-4 py-3.5 text-left ${c.id === selected ? 'border-[1.5px] border-forest bg-mint' : 'border border-[#E1E9E5] bg-white'}`}>
              <span className="flex items-center justify-between gap-2">
                <span className={`text-sm font-bold tracking-wide ${c.urgent ? 'text-danger' : 'text-forest'}`}>{c.id}</span>
                {c.urgent && <span className="rounded-full bg-danger px-2 py-0.5 text-[11px] font-bold text-white">Urgent</span>}
              </span>
              <span className="text-xs text-muted">{c.category} · {fmtTime(c.lastActivityAt?.toMillis())}</span>
            </button>
          ))}
          {!list.length && <p className="py-6 text-center text-sm text-muted">No {showClosed ? 'closed' : 'open'} cases.</p>}
        </div>
        <section className="flex min-w-0 flex-[999_1_420px] flex-col rounded-[18px] border border-[#E1E9E5] bg-white">
          {!current ? (
            <p className="p-10 text-center text-sm text-muted">Choose a case to read it.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EEF2F0] px-5 py-4">
                <span className="flex items-center gap-2.5">
                  <span className="text-[17px] font-bold tracking-wide text-forest">{current.id}</span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_STYLE[current.status]}`}>{current.status === 'forwarded' ? 'In progress' : 'Closed'}</span>
                </span>
                <button onClick={() => act({ action: current.status === 'closed' ? 'reopen' : 'close' })} className="btn-outline min-h-[40px] text-sm">
                  {current.status === 'closed' ? 'Reopen' : 'Close case'}
                </button>
              </div>
              <StaffThread messages={messages} me="counsellor" />
              {current.status !== 'closed' && <ReplyBox placeholder="Write a reply…" onSend={(text) => act({ action: 'reply', text })} />}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function CasesPage() {
  return (
    <StaffShell allow={['counsellor']}>
      <Suspense fallback={<Spinner />}><Cases /></Suspense>
    </StaffShell>
  );
}
