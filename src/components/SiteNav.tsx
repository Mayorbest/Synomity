'use client';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { Logo } from '@/components/ui';
import { DEPARTMENT } from '@/config';

/** Where a signed-in person's dashboard is. */
export function useDashboardHref(): string | null {
  const { user, role } = useAuth();
  if (!user) return null;
  if (role === 'student') return '/dashboard';
  if (role === 'exco') return '/staff/inbox';
  if (role === 'counsellor') return '/staff/cases';
  return null;
}

/** Top bar shared by the three landing pages. Works on phone and PC. */
export function SiteNav({ dark = false }: { dark?: boolean }) {
  const dashboard = useDashboardHref();
  const text = dark ? 'text-white' : 'text-forest';
  const sub = dark ? 'text-forest-soft' : 'text-muted';
  return (
    <nav className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4 md:px-8">
      <Link href="/" className="flex items-center gap-3">
        <Logo size={42} />
        <span className="flex flex-col">
          <span className={`text-base font-bold ${text}`}>Synomity</span>
          <span className={`hidden text-[11px] sm:block ${sub}`}>{DEPARTMENT.name} · {DEPARTMENT.school}</span>
        </span>
      </Link>
      <div className="flex items-center gap-1 sm:gap-2">
        <Link href="/student" className={`hidden min-h-[44px] items-center rounded-xl px-3 text-sm font-semibold sm:flex ${dark ? 'text-white hover:bg-white/10' : 'text-forest hover:bg-mint'}`}>Students</Link>
        <Link href="/staff" className={`hidden min-h-[44px] items-center rounded-xl px-3 text-sm font-semibold sm:flex ${dark ? 'text-white hover:bg-white/10' : 'text-forest hover:bg-mint'}`}>Staff</Link>
        {dashboard && (
          <Link href={dashboard} className={`btn min-h-[44px] px-4 text-sm ${dark ? 'bg-white text-forest hover:bg-mint' : 'bg-forest text-white hover:bg-forest-2'}`}>My dashboard</Link>
        )}
      </div>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-6 text-sm text-muted md:flex-row md:items-center md:justify-between md:px-8">
        <span>Synomity · {DEPARTMENT.name}, {DEPARTMENT.school}</span>
        <span className="flex flex-wrap gap-x-5 gap-y-1">
          <Link href="/student" className="min-h-[44px] content-center hover:text-forest">Students</Link>
          <Link href="/staff" className="min-h-[44px] content-center hover:text-forest">Staff</Link>
          <Link href="/help" className="min-h-[44px] content-center font-semibold text-danger">Emergency contacts</Link>
        </span>
      </div>
    </footer>
  );
}
