'use client';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { SiteFooter, SiteNav } from '@/components/SiteNav';
import { Icon, ICONS } from '@/components/ui';

const STEPS = [
  { title: 'Write anonymously', text: 'A student signs in to prove they are in EEE, then writes about anything: academics, welfare, stress, harassment or money worries.' },
  { title: 'Get a private ID', text: 'Each conversation gets its own tracking ID and PIN. Their name and matric number are never attached to the message.' },
  { title: 'Real people reply', text: 'The Department Welfare Team reads it, replies, and connects the student with a G&C counsellor when needed.' },
];

const PRIVACY = [
  { title: 'No names, ever', text: 'Staff only see a tracking ID like SYN-7K3F-92QX.' },
  { title: 'Times are blurred', text: 'Message times are rounded to the hour so they can’t be matched to anyone.' },
  { title: 'Private with counsellors', text: 'Once forwarded, only the counsellor and the student see new messages.' },
  { title: 'Urgent messages first', text: 'Urgent messages alert the team at once, with an alarm if no one responds in 20 minutes.' },
];

function DemoChat() {
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-[340px] rounded-[28px] bg-white p-3 shadow-[0_20px_60px_rgba(0,0,0,0.25)]">
      <div className="flex items-center justify-between rounded-2xl bg-forest px-4 py-3 text-white">
        <span className="text-sm font-bold tracking-wide">SYN-7K3F-92QX</span>
        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-forest">With counsellor</span>
      </div>
      <div className="flex flex-col gap-2.5 px-1 py-3 text-[13px] leading-snug">
        <div className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-forest px-3 py-2 text-white">I can’t focus in class lately and I don’t know who to talk to.</div>
        <div className="flex max-w-[85%] flex-col gap-0.5 self-start">
          <span className="text-[10px] font-bold text-forest-2">Welfare Team</span>
          <div className="rounded-2xl rounded-bl-sm border border-line bg-page px-3 py-2">Thank you for reaching out. We’re connecting you with a counsellor.</div>
        </div>
        <div className="self-center rounded-full bg-mint px-2.5 py-1 text-[11px] font-semibold text-[#2F4A40]">Forwarded to a G&amp;C counsellor</div>
        <div className="flex max-w-[85%] flex-col gap-0.5 self-start">
          <span className="text-[10px] font-bold text-forest-2">G&amp;C Counsellor</span>
          <div className="rounded-2xl rounded-bl-sm border border-line bg-page px-3 py-2">I’m glad you wrote. Tell me a little about your week?</div>
        </div>
      </div>
    </div>
  );
}

export default function MainLanding() {
  const { role } = useAuth();
  const studentIn = role === 'student';
  const staffIn = role === 'exco' || role === 'counsellor';

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <div className="bg-forest pb-16 md:pb-24">
        <SiteNav dark />
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-6 md:grid-cols-2 md:px-8 md:pt-12">
          <div className="flex flex-col gap-5 text-white">
            <span className="text-xs font-semibold tracking-[0.12em] text-[#9FD3BE]">ANONYMOUS STUDENT SUPPORT</span>
            <h1 className="text-4xl font-bold leading-[1.1] md:text-5xl">Your voice,<br />safely heard.</h1>
            <p className="max-w-lg text-base leading-relaxed text-forest-pale md:text-lg">
              Synomity lets EEE students reach the Department Welfare Team and G&amp;C counsellors without revealing who they are.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href={studentIn ? '/dashboard' : '/student'} className="btn bg-white text-forest hover:bg-mint">
                {studentIn ? 'Go to my dashboard' : 'I’m a student'} <Icon d={ICONS.arrow} size={18} />
              </Link>
              <Link href="/staff" className="btn border border-white/40 text-white hover:bg-white/10">
                {staffIn ? 'Go to staff dashboard' : 'I’m Welfare Team / counsellor'}
              </Link>
            </div>
          </div>
          <DemoChat />
        </section>
      </div>

      <main className="mx-auto -mt-8 flex w-full max-w-6xl flex-col gap-14 px-5 pb-16 md:-mt-12 md:px-8">
        <section className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.title} className="card flex flex-col gap-2.5 p-6">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mint font-bold text-forest">{i + 1}</span>
              <h2 className="text-lg font-bold text-forest">{s.title}</h2>
              <p className="text-sm leading-relaxed text-muted">{s.text}</p>
            </div>
          ))}
        </section>

        <section className="flex flex-col gap-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-forest md:text-3xl">Built to protect students</h2>
            <p className="mt-2 text-muted">Anonymity isn’t a setting, it’s how Synomity is built.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PRIVACY.map((p) => (
              <div key={p.title} className="flex flex-col gap-2 rounded-[20px] border border-line bg-white p-5">
                <Icon d={ICONS.lock} size={20} className="text-forest-2" />
                <h3 className="font-bold text-ink">{p.title}</h3>
                <p className="text-sm leading-relaxed text-muted">{p.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-4 rounded-[24px] bg-forest p-7 text-white">
            <span className="text-xs font-semibold tracking-[0.12em] text-[#9FD3BE]">FOR STUDENTS</span>
            <h2 className="text-2xl font-bold">Need to talk? Start here.</h2>
            <p className="text-sm leading-relaxed text-forest-pale">For students of Electrical &amp; Electronics Engineering. Sign in with your student email or matric number.</p>
            <Link href={studentIn ? '/dashboard' : '/student'} className="btn mt-auto self-start bg-white text-forest hover:bg-mint">
              {studentIn ? 'Go to my dashboard' : 'Student area'} <Icon d={ICONS.arrow} size={18} />
            </Link>
          </div>
          <div className="flex flex-col gap-4 rounded-[24px] border border-line bg-white p-7">
            <span className="text-xs font-semibold tracking-[0.12em] text-forest-2">FOR STAFF</span>
            <h2 className="text-2xl font-bold text-forest">Welfare Team &amp; G&amp;C counsellors</h2>
            <p className="text-sm leading-relaxed text-muted">Read, triage and respond to student messages from your computer. Staff accounts are created by the developer.</p>
            <Link href="/staff" className="btn-primary mt-auto self-start">
              {staffIn ? 'Go to staff dashboard' : 'Staff area'} <Icon d={ICONS.arrow} size={18} />
            </Link>
          </div>
        </section>

        <section className="flex flex-col items-start gap-3 rounded-[20px] border-[1.5px] border-danger-line bg-danger-soft p-5 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-3 text-danger">
            <Icon d={ICONS.warn} size={22} />
            <span className="font-bold">In danger or need help right now?</span>
          </span>
          <Link href="/help" className="btn-danger min-h-[44px] text-sm">See emergency contacts</Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
