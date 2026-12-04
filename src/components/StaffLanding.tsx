'use client';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { SiteFooter, SiteNav } from '@/components/SiteNav';
import { Icon, ICONS } from '@/components/ui';
import { URGENT_ALARM_MINUTES } from '@/config';

const ROLES = [
  {
    title: 'Welfare Team (excos)',
    points: [
      'See every new message first, in one inbox',
      'Claim a conversation so the other excos know it’s handled',
      'Reply as “Welfare Team” and keep private notes',
      'Forward cases to a G&C counsellor',
      `Get an alarm if an urgent message waits ${URGENT_ALARM_MINUTES} minutes`,
      'Upload the EEE class lists',
    ],
  },
  {
    title: 'G&C counsellors',
    points: [
      'See only the conversations forwarded to you',
      'Talk privately with the student. Excos can’t see new messages',
      'Reply as “G&C Counsellor”',
      'Close the case when it’s resolved',
    ],
  },
];

const FLOW = ['Student writes anonymously', 'Excos review & claim', 'Exco replies or forwards', 'Counsellor supports privately'];

/** Staff welcome page (designed for PC, still works on phones). */
export function StaffLanding() {
  const { role } = useAuth();
  const dashboard = role === 'exco' ? '/staff/inbox' : role === 'counsellor' ? '/staff/cases' : null;

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <div className="bg-forest pb-20">
        <SiteNav dark />
        <section className="mx-auto flex max-w-6xl flex-col gap-4 px-5 pt-6 text-white md:px-8 md:pt-12">
          <span className="text-xs font-semibold tracking-[0.12em] text-[#9FD3BE]">SYNOMITY · STAFF AREA</span>
          <h1 className="max-w-3xl text-[32px] font-bold leading-[1.15] md:text-5xl">Supporting students, without knowing who they are.</h1>
          <p className="max-w-2xl leading-relaxed text-forest-pale md:text-lg">
            For the Department Welfare Team and G&amp;C counsellors. Accounts are created by the developer. If you need one, contact the Welfare Secretary.
          </p>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            {dashboard ? (
              <Link href={dashboard} className="btn bg-white text-forest hover:bg-mint">Open my dashboard <Icon d={ICONS.arrow} size={18} /></Link>
            ) : (
              <Link href="/staff/login" className="btn bg-white text-forest hover:bg-mint">Staff sign in <Icon d={ICONS.arrow} size={18} /></Link>
            )}
            <Link href="/" className="btn border border-white/40 text-white hover:bg-white/10">About Synomity</Link>
          </div>
        </section>
      </div>

      <main className="mx-auto -mt-12 flex w-full max-w-6xl flex-col gap-10 px-5 pb-14 md:px-8">
        <section className="card grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {FLOW.map((f, i) => (
            <div key={f} className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest text-sm font-bold text-white">{i + 1}</span>
              <span className="text-sm font-semibold text-ink">{f}</span>
            </div>
          ))}
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          {ROLES.map((r) => (
            <section key={r.title} className="flex flex-col gap-3 rounded-[20px] border border-line bg-white p-6">
              <h2 className="text-xl font-bold text-forest">{r.title}</h2>
              <ul className="flex flex-col gap-2.5">
                {r.points.map((p) => (
                  <li key={p} className="flex gap-2.5 text-sm leading-relaxed text-ink"><Icon d={ICONS.check} size={18} className="mt-0.5 shrink-0 text-forest-2" />{p}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <section className="flex flex-col gap-2.5 rounded-[20px] bg-mint p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-forest"><Icon d={ICONS.lock} size={18} /> Our promise to students</h2>
            <p className="text-sm leading-relaxed text-[#2F4A40]">
              You will never see a student’s name or matric number, only a tracking ID, and times are rounded to the hour.
              Please never try to work out who wrote a message, and keep every conversation confidential.
            </p>
          </section>
          <section className="flex flex-col gap-2.5 rounded-[20px] border border-line bg-white p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-forest"><Icon d={ICONS.bell} size={18} /> First time here?</h2>
            <p className="text-sm leading-relaxed text-muted">
              After signing in, click <b className="text-ink">Turn on alerts</b> in the sidebar on each device you use, so you get notifications and the urgent alarm.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
