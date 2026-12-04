'use client';
import { signOut } from 'firebase/auth';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { StudentOnly } from '@/components/AuthProvider';
import { TrackForm } from '@/components/TrackForm';
import { HeroHeader, Icon, ICONS, StudentPage, UrgentHelpLink } from '@/components/ui';
import { auth } from '@/lib/firebase-client';

export default function StudentDashboard() {
  const router = useRouter();
  return (
    <StudentOnly>
      <StudentPage>
        <HeroHeader
          eyebrow="SYNOMITY"
          title={<>Your voice,<br />safely heard.</>}
          subtitle="Your name never appears. Each conversation gets its own private tracking ID."
        />
        <div className="-mt-10 flex flex-col gap-3.5 px-[18px]">
          <Link href="/new" className="flex items-center gap-3.5 rounded-[20px] bg-white p-4 shadow-card">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-forest text-white"><Icon d={ICONS.chat} /></span>
            <span className="flex flex-1 flex-col">
              <span className="text-base font-bold text-forest">Start a new conversation</span>
              <span className="text-xs text-muted">Academic, personal, welfare and more</span>
            </span>
            <Icon d={ICONS.chevron} size={18} className="text-forest" />
          </Link>
          <TrackForm />
          <p className="px-1 text-xs leading-relaxed text-muted">
            Messages are reviewed by the Department Welfare Team and forwarded to G&amp;C counsellors when needed.
          </p>
        </div>
        <div className="mt-auto flex flex-col gap-2 px-[18px] pb-5 pt-6">
          <UrgentHelpLink />
          <button onClick={() => signOut(auth()).then(() => router.replace('/student'))} className="min-h-[44px] text-sm text-muted underline">Sign out</button>
        </div>
      </StudentPage>
    </StudentOnly>
  );
}
