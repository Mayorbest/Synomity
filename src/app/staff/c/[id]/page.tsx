'use client';
import { collection, doc, getDocs, onSnapshot, orderBy, query, where, type Timestamp } from 'firebase/firestore';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { STATUS_STYLE, StaffShell } from '@/components/StaffShell';
import { ReplyBox, StaffThread } from '@/components/StaffThread';
import { ErrorText, fmtTime, Icon } from '@/components/ui';
import { api } from '@/lib/api';
import { db } from '@/lib/firebase-client';
import type { ConvRow, StaffMsg } from '@/lib/types';

type Note = { id: string; text: string; authorName: string; at: Timestamp | null };

function ExcoConversation({ id }: { id: string }) {
  const { user } = useAuth();
  const [conv, setConv] = useState<ConvRow | null | undefined>(undefined);
  const [messages, setMessages] = useState<StaffMsg[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [counsellors, setCounsellors] = useState<{ uid: string; name: string }[]>([]);
  const [counsellor, setCounsellor] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ref = doc(db(), 'conversations', id);
    const u1 = onSnapshot(ref, (s) => setConv(s.exists() ? ({ id: s.id, ...s.data() } as ConvRow) : null), (e) => setError(e.message));
    const u2 = onSnapshot(query(collection(ref, 'messages'), where('visibleToExco', '==', true), orderBy('seq')),
      (s) => setMessages(s.docs.map((d) => ({ id: d.id, ...d.data() }) as StaffMsg)), (e) => setError(e.message));
    const u3 = onSnapshot(query(collection(ref, 'notes'), orderBy('at')), (s) => setNotes(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Note)));
    getDocs(query(collection(db(), 'staff'), where('role', '==', 'counsellor'))).then((s) =>
      setCounsellors(s.docs.map((d) => ({ uid: d.id, name: d.get('name') as string }))),
    );
    return () => { u1(); u2(); u3(); };
  }, [id]);

  const act = async (body: Record<string, unknown>) => {
    setError(null);
    try {
      await api(`/api/staff/conversations/${id}`, body);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
      throw e;
    }
  };

  if (conv === undefined) return null;
  if (conv === null) return <p className="text-muted">Conversation not found.</p>;
  const mine = conv.claimedBy === user?.uid;
  const forwarded = !!conv.forwardedToName;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/staff/inbox" aria-label="Back to inbox" className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white text-forest"><Icon d="M15 18l-6-6 6-6" size={18} /></Link>
        <h1 className="text-2xl font-bold tracking-wide text-forest">{id}</h1>
        <span className="rounded-full bg-mint px-2.5 py-1 text-xs font-bold text-forest">{conv.category}</span>
        {conv.urgent && <span className="rounded-full bg-danger px-2.5 py-1 text-xs font-bold text-white">Urgent</span>}
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${STATUS_STYLE[conv.status]}`}>
          {conv.status}{conv.claimedByName && !forwarded ? ` · ${mine ? 'you' : conv.claimedByName}` : ''}
        </span>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap items-start gap-4">
        <section className="flex min-w-0 flex-[999_1_420px] flex-col rounded-[18px] border border-[#E1E9E5] bg-white">
          <StaffThread messages={messages} me="welfare" />
          {forwarded ? (
            <p className="border-t border-[#EEF2F0] p-4 text-sm text-muted">
              This conversation is with <b>{conv.forwardedToName}</b>. New messages are private between the counsellor and the student. Status: <b className="capitalize">{conv.status}</b>.
            </p>
          ) : conv.status === 'closed' ? (
            <div className="flex items-center justify-between gap-3 border-t border-[#EEF2F0] p-4 text-sm text-muted">
              Closed. <button onClick={() => act({ action: 'reopen' })} className="btn-outline min-h-[44px] text-sm">Reopen</button>
            </div>
          ) : (
            <ReplyBox placeholder="Reply as Welfare Team…" onSend={(text) => act({ action: 'reply', text })} />
          )}
        </section>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5">
          {!forwarded && conv.status !== 'closed' && (
            <div className="flex gap-2.5">
              {!conv.claimedBy && <button onClick={() => act({ action: 'claim' })} className="btn-primary flex-1 text-sm">I&apos;m handling this</button>}
              {mine && <button onClick={() => act({ action: 'release' })} className="btn-outline flex-1 text-sm">Release claim</button>}
              <button onClick={() => act({ action: 'close' })} className="btn-outline flex-1 text-sm">Close</button>
            </div>
          )}
          {!forwarded && (
            <form className="flex flex-col gap-3 rounded-[18px] border border-[#E1E9E5] bg-white p-4" onSubmit={(e) => { e.preventDefault(); void act({ action: 'forward', counsellorUid: counsellor }); }}>
              <h2 className="font-bold text-forest">Forward to a counsellor</h2>
              <label className="label">Counsellor
                <select className="field" value={counsellor} onChange={(e) => setCounsellor(e.target.value)} required>
                  <option value="">Choose…</option>
                  {counsellors.map((c) => <option key={c.uid} value={c.uid}>{c.name}</option>)}
                </select>
              </label>
              <button className="btn-primary text-sm">Forward conversation</button>
              <p className="text-xs leading-relaxed text-muted">After forwarding, you&apos;ll only see the status. The conversation continues privately between the counsellor and the student.</p>
            </form>
          )}
          <div className="flex flex-col gap-3 rounded-[18px] border border-[#E1E9E5] bg-white p-4">
            <div className="flex items-center justify-between"><h2 className="font-bold text-forest">Private notes</h2><span className="text-[11px] text-muted">Excos only</span></div>
            {notes.map((n) => (
              <div key={n.id} className="rounded-xl bg-[#FFF9E8] px-3 py-2.5 text-[13px] leading-snug text-[#4A3B0B]">
                {n.text} <span className="text-[#7A6A3A]">· {n.authorName}, {fmtTime(n.at?.toMillis())}</span>
              </div>
            ))}
            <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!note.trim()) return; await act({ action: 'note', text: note }).then(() => setNote('')).catch(() => {}); }}>
              <label className="flex flex-1"><span className="sr-only">Add a note</span><input className="field h-11 text-sm" placeholder="Add a note…" value={note} onChange={(e) => setNote(e.target.value)} /></label>
              <button className="btn-outline min-h-[44px] px-4 text-sm">Add</button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function ExcoConversationPage() {
  const { id } = useParams<{ id: string }>();
  return <StaffShell allow={['exco']}><ExcoConversation id={decodeURIComponent(id)} /></StaffShell>;
}
