import Link from 'next/link';
import { EMERGENCY_CONTACTS } from '@/config';

export default function HelpPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col gap-4 bg-page p-5">
      <Link href="/" className="flex min-h-[44px] items-center text-sm font-semibold text-forest">← Back</Link>
      <h1 className="text-2xl font-bold text-danger">Need help right now?</h1>
      <p className="text-sm leading-relaxed text-muted">If you or someone else is in immediate danger, call one of these numbers now. You can also send an urgent message on Synomity and the team will be alerted.</p>
      <ul className="flex flex-col gap-3">
        {EMERGENCY_CONTACTS.map((c) => (
          <li key={c.name} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-card">
            <span className="flex flex-col"><span className="font-bold text-ink">{c.name}</span><span className="text-xs text-muted">{c.detail}</span></span>
            {c.phone ? <a href={`tel:${c.phone}`} className="btn-danger min-h-[44px] px-4 text-sm">Call {c.phone}</a> : <span className="text-xs text-muted">Number coming soon</span>}
          </li>
        ))}
      </ul>
    </main>
  );
}
