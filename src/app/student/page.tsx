'use client';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { SiteFooter, SiteNav } from '@/components/SiteNav';
import { Icon, ICONS } from '@/components/ui';
import { DAILY_LIMIT } from '@/config';

const STEPS = [
  { title: 'Sign in', text: 'Use your student email (matricno@live.unilag.edu.ng) or your matric number. This only confirms you’re an EEE student.' },
  { title: 'Write your message', text: 'Pick a topic and write freely. Tick “urgent” if you need help fast. You can start up to ' + DAILY_LIMIT + ' conversations a day.' },
  { title: 'Save your ID and PIN', text: 'You’ll get a tracking ID and PIN. Save them to your phone. They’re the only way back to your conversation.' },
  { title: 'Read replies', text: 'Turn on notifications, or check back with your ID and PIN. Reply any time to keep the conversation going.' },
];

const TOPICS = ['Academic', 'Personal / Emotional', 'Welfare', 'Harassment', 'Financial', 'Anything else'];

export default function StudentLanding() {
  const { role } = useAuth();
  const signedIn = role === 'student';

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <div className="rounded-b-[32px] bg-forest pb-16 md:rounded-none md:pb-20">
        <SiteNav dark />
        <section className="mx-auto flex max-w-6xl flex-col gap-5 px-5 pt-4 text-white md:px-8 md:pt-10">
          <span className="text-xs font-semibold tracking-[0.12em] text-[#9FD3BE]">FOR EEE STUDENTS</span>
          <h1 className="max-w-2xl text-[32px] font-bold leading-[1.15] md:text-5xl">Talk to someone, without giving your name.</h1>
          <p className="max-w-xl leading-relaxed text-forest-pale md:text-lg">
            Your message goes to the Department Welfare Team, and to a G&amp;C counsellor when needed. They’ll only ever see your conversation’s tracking ID.
          </p>
        </section>
      </div>

      <main className="mx-auto -mt-10 flex w-full max-w-6xl flex-col gap-10 px-[18px] pb-14 md:px-8">
        <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className="card flex flex-col gap-3 p-6 md:sticky md:top-6">
            {signedIn ? (
              <>
                <h2 className="text-lg font-bold text-forest">You’re signed in</h2>
                <Link href="/dashboard" className="btn-primary">Open my dashboard <Icon d={ICONS.arrow} size={18} /></Link>
                <Link href="/new" className="btn-outline">Start a new conversation</Link>
              </>
            ) : (
              <>
                <h2 className="text-lg font-bold text-forest">Get started</h2>
                <Link href="/login" className="btn-primary">Sign in</Link>
                <Link href="/register" className="btn-outline">Create account</Link>
                <p className="text-center text-xs leading-relaxed text-muted">Only matric numbers on the EEE class list can sign up. One account per matric number.</p>
              </>
            )}
            <Link href="/track" className="flex min-h-[44px] items-center justify-center text-sm font-semibold text-forest underline">I have a tracking ID</Link>
          </div>

          <section className="card flex flex-col gap-4 p-6">
            <h2 className="text-lg font-bold text-forest">How it works</h2>
            <ol className="grid gap-4 sm:grid-cols-2">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint text-sm font-bold text-forest">{i + 1}</span>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-bold text-ink">{s.title}</span>
                    <span className="text-[13px] leading-relaxed text-muted">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <section className="flex flex-col gap-3 rounded-[20px] border border-line bg-white p-6">
            <h2 className="text-lg font-bold text-forest">What you can write about</h2>
            <div className="flex flex-wrap gap-2">
              {TOPICS.map((t) => <span key={t} className="chip border-line bg-page text-ink">{t}</span>)}
            </div>
          </section>
          <section className="flex flex-col gap-2.5 rounded-[20px] bg-mint p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-forest"><Icon d={ICONS.lock} size={18} /> Your privacy</h2>
            <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed text-[#2F4A40]">
              <li>Your name and matric number are never attached to your messages.</li>
              <li>Messages are reviewed by the Welfare Team and forwarded to G&amp;C counsellors when needed.</li>
              <li>If you lose your ID and PIN, we can’t recover the conversation, so save them.</li>
              <li>Avoid details that could identify you, like your name or specific results.</li>
            </ul>
          </section>
        </div>

        <section className="flex flex-col items-start gap-3 rounded-[20px] border-[1.5px] border-danger-line bg-danger-soft p-5 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-3 text-danger"><Icon d={ICONS.warn} size={22} /><span className="font-bold">In danger or need help right now?</span></span>
          <Link href="/help" className="btn-danger min-h-[44px] text-sm">Emergency contacts</Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
