'use client';
import { useState } from 'react';
import { fmtTime } from '@/components/ui';
import type { StaffMsg } from '@/lib/types';

const LABEL = { welfare: 'Welfare Team', counsellor: 'G&C Counsellor', student: 'Student' } as const;

/** Thread as staff see it: student on the left, staff on the right. */
export function StaffThread({ messages, me }: { messages: StaffMsg[]; me: 'welfare' | 'counsellor' }) {
  return (
    <div className="flex flex-col gap-3.5 p-5">
      {messages.map((m) =>
        m.from === 'system' ? (
          <div key={m.id} className="self-center rounded-full bg-mint px-3 py-1.5 text-xs font-semibold text-[#2F4A40]">{m.text} · {fmtTime(m.at?.toMillis())}</div>
        ) : m.from === 'student' ? (
          <div key={m.id} className="flex max-w-[78%] flex-col gap-1 self-start">
            <span className="text-[11px] font-bold text-muted">Student · {fmtTime(m.at?.toMillis())}</span>
            <div className="whitespace-pre-wrap rounded-[18px] rounded-bl-[4px] bg-[#F1F5F3] px-3.5 py-3 text-sm leading-relaxed">{m.text}</div>
          </div>
        ) : (
          <div key={m.id} className="flex max-w-[78%] flex-col items-end gap-1 self-end">
            <span className="text-[11px] font-bold text-forest-2">{m.from === me ? 'You · ' : ''}{LABEL[m.from]}</span>
            <div className={`whitespace-pre-wrap rounded-[18px] rounded-br-[4px] px-3.5 py-3 text-sm leading-relaxed ${m.from === me ? 'bg-forest text-white' : 'bg-mint text-ink'}`}>{m.text}</div>
          </div>
        ),
      )}
    </div>
  );
}

export function ReplyBox({ placeholder, onSend }: { placeholder: string; onSend: (text: string) => Promise<void> }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="flex items-end gap-2.5 border-t border-[#EEF2F0] p-3.5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        setBusy(true);
        try {
          await onSend(text);
          setText('');
        } finally {
          setBusy(false);
        }
      }}
    >
      <label className="flex flex-1">
        <span className="sr-only">Reply to student</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={4000} placeholder={placeholder}
          className="flex-1 resize-y rounded-2xl border border-line bg-page px-3.5 py-3 text-sm outline-none focus:border-forest" />
      </label>
      <button disabled={busy || !text.trim()} className="btn-primary min-h-[48px] text-sm">Send</button>
    </form>
  );
}
