'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Spinner, StudentOnly } from '@/components/AuthProvider';
import { EMERGENCY_CONTACTS } from '@/config';
import { Icon, ICONS, StudentPage } from '@/components/ui';
import { api, pinKey } from '@/lib/api';
import { getPushToken } from '@/lib/firebase-client';

function Saved() {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get('id') ?? '';
  const urgent = params.get('urgent') === '1';
  const [pin, setPin] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [notify, setNotify] = useState<'idle' | 'on' | 'blocked'>('idle');

  useEffect(() => setPin(sessionStorage.getItem(pinKey(id))), [id]);

  const copy = async (label: string, value: string) => {
    await navigator.clipboard.writeText(value).catch(() => {});
    setCopied(label);
    setTimeout(() => setCopied(null), 1500);
  };

  // Submitting this form lets the browser/Google Password Manager save the ID + PIN.
  async function saveAndOpen(e: React.FormEvent) {
    e.preventDefault();
    const PC = (window as unknown as { PasswordCredential?: new (d: { id: string; password: string; name: string }) => Credential }).PasswordCredential;
    if (PC && pin) await navigator.credentials.store(new PC({ id, password: pin, name: `Synomity ${id}` })).catch(() => {});
    router.push(`/c/${id}`);
  }

  async function turnOnNotifications() {
    const token = await getPushToken().catch(() => null);
    if (!token || !pin) return setNotify('blocked');
    await api(`/api/conversations/${id}/subscribe`, { pin, token }).then(() => setNotify('on')).catch(() => setNotify('blocked'));
  }

  if (!pin) {
    return (
      <div className="p-6 text-center text-sm text-muted">
        This page can only be shown once, right after sending. <Link href="/dashboard" className="font-semibold text-forest underline">Go to my dashboard</Link>
      </div>
    );
  }

  return (
    <>
      <header className="flex flex-col items-center gap-3.5 rounded-b-[32px] bg-forest px-[22px] pb-[70px] pt-9 text-center text-white">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-forest"><Icon d={ICONS.check} size={30} /></span>
        <h1 className="text-[26px] font-bold">Message sent</h1>
        <p className="text-sm leading-relaxed text-forest-pale">Save your tracking ID and PIN. You&apos;ll need both to read replies.</p>
      </header>
      <div className="-mt-11 flex flex-col gap-3.5 px-[18px]">
        <form onSubmit={saveAndOpen} className="card flex flex-col gap-4">
          {[
            { label: 'Tracking ID', value: id, name: 'username', ac: 'username', type: 'text', track: 'tracking-[0.06em]' },
            { label: 'PIN', value: pin, name: 'password', ac: 'new-password', type: 'text', track: 'tracking-[0.3em]' },
          ].map((f) => (
            <label key={f.label} className="label">
              {f.label}
              <span className="flex items-center gap-2.5 rounded-[14px] bg-mint py-1.5 pl-4 pr-1.5">
                <input readOnly name={f.name} autoComplete={f.ac} type={f.type} value={f.value} className={`min-w-0 flex-1 bg-transparent text-[22px] font-bold text-forest outline-none ${f.track}`} />
                <button type="button" onClick={() => copy(f.label, f.value)} aria-label={`Copy ${f.label}`} className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-forest">
                  <Icon d={copied === f.label ? ICONS.check : ICONS.copy} size={18} />
                </button>
              </span>
            </label>
          ))}
          <button className="btn-primary"><Icon d={ICONS.lock} size={18} /> Save to my phone &amp; open</button>
          <button type="button" onClick={turnOnNotifications} disabled={notify === 'on'} className="btn-outline">
            <Icon d={ICONS.bell} size={18} />
            {notify === 'on' ? 'Notifications are on' : notify === 'blocked' ? 'Notifications blocked. Check your browser settings' : 'Turn on reply notifications'}
          </button>
        </form>
        <div className="flex items-start gap-2.5 rounded-2xl bg-[#FDF3E7] px-3.5 py-3 text-[13px] leading-snug text-[#6B3A06]">
          <Icon d={ICONS.warn} size={18} className="mt-px shrink-0" />
          We don&apos;t link this ID to your account, so if you lose it, we can&apos;t recover this conversation.
        </div>
        {urgent && (
          <div className="rounded-2xl border-[1.5px] border-danger-line bg-white p-4">
            <p className="mb-2 text-sm font-bold text-danger">The team has been alerted. If you are in danger right now, call:</p>
            <ul className="flex flex-col gap-1 text-sm">
              {EMERGENCY_CONTACTS.map((c) => (
                <li key={c.name}>{c.name}{c.phone ? <>: <a className="font-bold text-danger underline" href={`tel:${c.phone}`}>{c.phone}</a></> : null}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}

export default function SavedPage() {
  return (
    <StudentOnly>
      <StudentPage>
        <Suspense fallback={<Spinner />}><Saved /></Suspense>
      </StudentPage>
    </StudentOnly>
  );
}
