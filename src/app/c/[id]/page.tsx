'use client';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StudentOnly } from '@/components/AuthProvider';
import { TrackForm } from '@/components/TrackForm';
import { BarHeader, ErrorText, fmtTime, Icon, ICONS, StudentPage } from '@/components/ui';
import { STUDENT_STATUS_LABEL, type ConversationStatus } from '@/config';
import { api, pinKey } from '@/lib/api';

type Msg = { seq: number; from: 'student' | 'welfare' | 'counsellor' | 'system'; text: string; at: number | null };
type Conv = { trackingId: string; category: string; status: ConversationStatus; messages: Msg[] };

const SENDER = { welfare: 'Welfare Team', counsellor: 'G&C Counsellor' } as const;

function Thread({ id }: { id: string }) {
  const [pin, setPin] = useState<string | null | undefined>(undefined);
  const [conv, setConv] = useState<Conv | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const loaded = useRef(false);

  useEffect(() => setPin(sessionStorage.getItem(pinKey(id))), [id]);

  const load = useCallback(async () => {
    if (!pin) return;
    try {
      setConv(await api<Conv>(`/api/conversations/${id}/read`, { pin }));
      loaded.current = true;
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open this conversation.');
      if (!loaded.current) sessionStorage.removeItem(pinKey(id));
    }
  }, [id, pin]);

  useEffect(() => {
    void load();
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 15000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => bottom.current?.scrollIntoView({ behavior: 'smooth' }), [conv?.messages.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!reply.trim() || !pin) return;
    setBusy(true);
    try {
      await api(`/api/conversations/${id}/reply`, { pin, text: reply });
      setReply('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send.');
    } finally {
      setBusy(false);
    }
  }

  if (pin === undefined) return null;
  if (!pin || (!conv && error)) {
    return (
      <>
        <BarHeader title="Open conversation" />
        <div className="flex flex-col gap-3 p-[18px]"><ErrorText>{error}</ErrorText><TrackForm initialId={id} title="Enter your PIN" /></div>
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <BarHeader
        title={id}
        subtitle={conv?.category}
        right={conv && <span className="shrink-0 rounded-full bg-white px-2.5 py-1.5 text-xs font-bold text-forest">{STUDENT_STATUS_LABEL[conv.status]}</span>}
      />
      <div className="flex flex-1 flex-col gap-3 px-4 py-4">
        {conv?.messages.map((m) =>
          m.from === 'system' ? (
            <div key={m.seq} className="self-center rounded-full bg-mint px-3 py-1.5 text-xs font-semibold text-[#2F4A40]">{m.text}</div>
          ) : m.from === 'student' ? (
            <div key={m.seq} className="flex max-w-[80%] flex-col items-end gap-1 self-end">
              <div className="whitespace-pre-wrap rounded-[18px] rounded-br-[4px] bg-forest px-3.5 py-3 text-sm leading-relaxed text-white">{m.text}</div>
              <span className="text-[11px] text-muted">{fmtTime(m.at)}</span>
            </div>
          ) : (
            <div key={m.seq} className="flex max-w-[80%] flex-col gap-1 self-start">
              <span className="text-[11px] font-bold text-forest-2">{SENDER[m.from]}</span>
              <div className="whitespace-pre-wrap rounded-[18px] rounded-bl-[4px] border border-[#E1E9E5] bg-white px-3.5 py-3 text-sm leading-relaxed">{m.text}</div>
              <span className="text-[11px] text-muted">{fmtTime(m.at)}</span>
            </div>
          ),
        )}
        {conv && conv.messages.every((m) => m.from === 'student') && (
          <p className="self-center px-6 text-center text-xs text-muted">Your message has been received. You&apos;ll see replies here.</p>
        )}
        <div ref={bottom} />
      </div>
      {error && <div className="px-4 pb-2"><ErrorText>{error}</ErrorText></div>}
      {conv?.status === 'closed' ? (
        <p className="border-t border-[#E1E9E5] bg-white p-4 text-center text-sm text-muted">This conversation is closed. You can start a new one from your dashboard.</p>
      ) : (
        <form onSubmit={send} className="sticky bottom-0 flex items-end gap-2.5 border-t border-[#E1E9E5] bg-white px-3.5 pb-5 pt-2.5">
          <label className="flex flex-1">
            <span className="sr-only">Reply</span>
            <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={1} maxLength={4000} placeholder="Write a reply…"
              className="max-h-32 min-h-[48px] flex-1 resize-none rounded-2xl border border-line bg-page px-3.5 py-3 text-[15px] outline-none focus:border-forest" />
          </label>
          <button aria-label="Send reply" disabled={busy || !reply.trim()} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-forest text-white disabled:opacity-50">
            <Icon d={ICONS.send} />
          </button>
        </form>
      )}
    </div>
  );
}

export default function ConversationPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <StudentOnly>
      <StudentPage><Thread id={decodeURIComponent(id).toUpperCase()} /></StudentPage>
    </StudentOnly>
  );
}
