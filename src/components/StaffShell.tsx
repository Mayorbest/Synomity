'use client';
import { signOut } from 'firebase/auth';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Spinner, useAuth } from '@/components/AuthProvider';
import { Logo } from '@/components/ui';
import { api } from '@/lib/api';
import { auth, getPushToken } from '@/lib/firebase-client';

// ---- Alarm sound (Web Audio, no file needed). Browsers only allow sound after a click, so staff tap "Turn on alerts" once. ----
let audioCtx: AudioContext | null = null;
export function unlockSound() {
  audioCtx ??= new AudioContext();
  void audioCtx.resume();
}
export function useAlarm(active: boolean) {
  useEffect(() => {
    if (!active || !audioCtx) return;
    const beep = () => {
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.value = 880;
      gain.gain.value = 0.15;
      osc.connect(gain).connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    };
    beep();
    const t = setInterval(beep, 1200);
    return () => clearInterval(t);
  }, [active]);
}

const NAV = {
  exco: [
    { href: '/staff', label: 'Inbox' },
    { href: '/staff/class-lists', label: 'Class lists' },
  ],
  counsellor: [{ href: '/staff/cases', label: 'My cases' }],
};

export function StaffShell({ allow, children }: { allow: ('exco' | 'counsellor')[]; children: React.ReactNode }) {
  const { user, role, name, loading } = useAuth();
  const router = useRouter();
  const path = usePathname();
  const [alerts, setAlerts] = useState<'off' | 'on' | 'blocked'>('off');

  useEffect(() => {
    if (loading) return;
    if (!user || (role !== 'exco' && role !== 'counsellor')) router.replace('/staff/login');
    else if (!allow.includes(role)) router.replace(role === 'exco' ? '/staff' : '/staff/cases');
  }, [user, role, loading, allow, router]);

  if (loading || !role || !allow.includes(role as 'exco')) return <Spinner />;

  async function turnOnAlerts() {
    unlockSound();
    const token = await getPushToken().catch(() => null);
    if (!token) return setAlerts('blocked');
    await api('/api/staff/token', { token }).then(() => setAlerts('on')).catch(() => setAlerts('blocked'));
  }

  return (
    <div className="flex min-h-screen flex-wrap">
      <nav className="flex max-w-full flex-[1_1_240px] flex-col gap-5 bg-forest p-4 text-white md:min-h-screen md:max-w-[260px]">
        <div className="flex items-center gap-2.5">
          <Logo size={40} />
          <span className="flex flex-col"><span className="font-bold">Synomity</span><span className="text-[11px] text-forest-soft">{role === 'exco' ? 'Welfare Team' : 'G&C Counsellor'}</span></span>
        </div>
        <div className="flex flex-wrap gap-1 md:flex-col">
          {NAV[role as 'exco' | 'counsellor'].map((n) => (
            <Link key={n.href} href={n.href}
              className={`flex min-h-[44px] items-center rounded-xl px-3 text-sm ${path === n.href ? 'bg-white/15 font-semibold' : 'text-forest-pale hover:bg-white/10'}`}>
              {n.label}
            </Link>
          ))}
        </div>
        <div className="mt-auto flex flex-col gap-2">
          <button onClick={turnOnAlerts} disabled={alerts === 'on'} className="min-h-[44px] rounded-xl bg-white px-3 text-sm font-semibold text-forest disabled:opacity-70">
            {alerts === 'on' ? 'Alerts & sound on' : alerts === 'blocked' ? 'Notifications blocked' : 'Turn on alerts'}
          </button>
          <span className="text-xs text-forest-soft">Signed in as {name ?? user?.email}</span>
          <button onClick={() => signOut(auth()).then(() => router.replace('/staff/login'))} className="min-h-[44px] text-left text-xs text-forest-soft underline">Sign out</button>
        </div>
      </nav>
      <main className="min-w-0 flex-[999_1_560px] p-5 md:p-7">{children}</main>
    </div>
  );
}

export const STATUS_STYLE: Record<string, string> = {
  new: 'bg-[#FFF4D6] text-[#6B4E00]',
  claimed: 'bg-mint text-forest',
  forwarded: 'bg-[#E8EEF9] text-[#1D3F7A]',
  closed: 'bg-[#EEF0EF] text-muted',
};
