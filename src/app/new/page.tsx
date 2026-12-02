'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { StudentOnly } from '@/components/AuthProvider';
import { BarHeader, ErrorText, Icon, ICONS, StudentPage } from '@/components/ui';
import { CATEGORIES, DAILY_LIMIT, type Category } from '@/config';
import { api, pinKey } from '@/lib/api';

export default function NewConversationPage() {
  const router = useRouter();
  const [category, setCategory] = useState<Category | null>(null);
  const [text, setText] = useState('');
  const [urgent, setUrgent] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ remaining: number }>('/api/conversations').then((r) => setRemaining(r.remaining)).catch(() => {});
  }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!category) return setError('Please choose what your message is about.');
    setBusy(true);
    try {
      const r = await api<{ trackingId: string; pin: string }>('/api/conversations', { category, text, urgent });
      sessionStorage.setItem(pinKey(r.trackingId), r.pin);
      router.replace(`/saved?id=${r.trackingId}${urgent ? '&urgent=1' : ''}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your message.');
      setBusy(false);
    }
  }

  return (
    <StudentOnly>
      <StudentPage>
        <BarHeader title="New conversation" subtitle="Your name will not be shown" />
        <form onSubmit={send} className="flex flex-1 flex-col gap-4 p-[18px]">
          <fieldset className="flex flex-col gap-2.5">
            <legend className="mb-2.5 text-sm font-bold text-forest">What is it about?</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button type="button" key={c} onClick={() => setCategory(c)} aria-pressed={category === c}
                  className={`chip ${category === c ? 'border-forest bg-forest font-semibold text-white' : 'border-line bg-white text-ink'}`}>
                  {c}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="flex flex-col gap-2 text-sm font-bold text-forest">
            Your message
            <textarea value={text} onChange={(e) => setText(e.target.value)} required minLength={10} maxLength={4000} rows={8}
              placeholder="Write what's on your mind…"
              className="resize-none rounded-2xl border border-line bg-white p-3.5 text-[15px] font-normal leading-relaxed text-ink outline-none focus:border-forest" />
          </label>
          <div className="flex items-start gap-2.5 rounded-2xl bg-mint px-3.5 py-3 text-[13px] leading-snug text-[#2F4A40]">
            <Icon d={ICONS.info} size={18} className="mt-px shrink-0 text-forest-2" />
            Avoid details that could identify you, like your name, exact level or specific results.
          </div>
          <label className="flex items-center gap-3 rounded-2xl border border-[#F0CFCB] bg-white px-3.5 py-3">
            <span className="flex flex-1 flex-col">
              <span className="text-sm font-bold text-danger">This is urgent</span>
              <span className="text-xs text-muted">The team is alerted right away</span>
            </span>
            <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} className="h-6 w-6 accent-danger" />
          </label>
          <ErrorText>{error}</ErrorText>
          <div className="mt-auto flex flex-col gap-2.5">
            <button disabled={busy || remaining === 0} className="btn-primary min-h-[54px] text-base">
              {busy ? 'Sending…' : 'Send anonymously'} <Icon d={ICONS.send} size={18} />
            </button>
            {remaining !== null && <p className="text-center text-xs text-muted">{remaining} of {DAILY_LIMIT} new conversations left today</p>}
          </div>
        </form>
      </StudentPage>
    </StudentOnly>
  );
}
