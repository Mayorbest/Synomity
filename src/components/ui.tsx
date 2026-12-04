'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DEPARTMENT } from '@/config';

export function Logo({ size = 46 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={DEPARTMENT.logo} alt="Department logo" width={size} height={size} className="shrink-0 rounded-full bg-white object-contain" />
  );
}

/** The big green header used on student pages. */
export function HeroHeader({ title, subtitle, eyebrow, center, icon }: { title: React.ReactNode; subtitle?: string; eyebrow?: string; center?: boolean; icon?: React.ReactNode }) {
  return (
    <header className={`flex flex-col gap-5 rounded-b-[32px] bg-forest px-[22px] pb-16 pt-5 text-white ${center ? 'items-center text-center' : ''}`}>
      {icon ?? (
        <div className="flex items-center gap-3 self-stretch">
          <Logo />
          <div className="flex flex-col gap-0.5">
            <span className="text-[13px] font-semibold leading-tight">{DEPARTMENT.name}</span>
            <span className="text-[11px] text-forest-soft">{DEPARTMENT.school}</span>
          </div>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        {eyebrow && <span className="text-xs font-semibold tracking-[0.1em] text-[#9FD3BE]">{eyebrow}</span>}
        <h1 className="text-[26px] font-bold leading-tight">{title}</h1>
        {subtitle && <p className="text-sm leading-relaxed text-forest-pale">{subtitle}</p>}
      </div>
    </header>
  );
}

/** The short green bar with a back button. */
export function BarHeader({ title, subtitle, right, back = '/dashboard' }: { title: string; subtitle?: string; right?: React.ReactNode; back?: string }) {
  const router = useRouter();
  return (
    <header className="flex items-center gap-2 rounded-b-3xl bg-forest px-3.5 pb-4 pt-3.5 text-white">
      <button aria-label="Back" onClick={() => (history.length > 1 ? router.back() : router.push(back))} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10">
        <Icon d="M15 18l-6-6 6-6" />
      </button>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[17px] font-bold">{title}</span>
        {subtitle && <span className="text-xs text-forest-soft">{subtitle}</span>}
      </div>
      {right}
    </header>
  );
}

export function Icon({ d, size = 20, className = '' }: { d: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={d} />
    </svg>
  );
}

export const ICONS = {
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  chevron: 'M9 18l6-6-6-6',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z',
  warn: 'M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  info: 'M12 16v-4M12 8h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  check: 'M20 6L9 17l-5-5',
  arrow: 'M5 12h14M12 5l7 7-7 7',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
};

export function ErrorText({ children }: { children?: string | null }) {
  if (!children) return null;
  return <p role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm text-danger">{children}</p>;
}

export function UrgentHelpLink() {
  return (
    <Link href="/help" className="flex h-12 items-center justify-center gap-2 rounded-2xl border-[1.5px] border-danger-line bg-white text-sm font-bold text-danger">
      <Icon d={ICONS.warn} size={18} /> Need urgent help? Emergency contacts
    </Link>
  );
}

export function StudentPage({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-page">{children}</main>;
}

export function fmtTime(ms: number | null | undefined) {
  if (!ms) return '';
  const d = new Date(ms);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const hour = d.toLocaleTimeString('en-NG', { hour: 'numeric' });
  return sameDay ? `Today, ${hour}` : `${d.toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })}, ${hour}`;
}
