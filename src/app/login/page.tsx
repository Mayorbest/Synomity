'use client';
import { OAuthProvider, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { DEPARTMENT } from '@/config';
import { ErrorText, HeroHeader, StudentPage } from '@/components/ui';
import { api } from '@/lib/api';
import { auth } from '@/lib/firebase-client';
import { parseMatric, syntheticEmail } from '@/lib/matric';

export default function LoginPage() {
  const router = useRouter();
  const { user, role, refresh } = useAuth();
  const [matric, setMatric] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const info = parseMatric(matric);

  useEffect(() => {
    if (user && role === 'student') router.replace('/dashboard');
  }, [user, role, router]);

  async function finish() {
    await auth().currentUser?.getIdToken(true);
    await refresh();
    router.replace('/dashboard');
  }

  async function withMicrosoft() {
    setError(null);
    setBusy(true);
    try {
      const provider = new OAuthProvider('microsoft.com');
      provider.setCustomParameters({ tenant: process.env.NEXT_PUBLIC_MS_TENANT || 'organizations', prompt: 'select_account' });
      await signInWithPopup(auth(), provider);
      await api('/api/student/verify', {});
      await finish();
    } catch (e) {
      await signOut(auth()).catch(() => {});
      setError(e instanceof Error && !e.message.startsWith('Firebase') ? e.message : 'Microsoft sign-in did not work. Try your matric number instead.');
    } finally {
      setBusy(false);
    }
  }

  async function withMatric(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!info) return setError('That is not a valid EEE matric number.');
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth(), syntheticEmail(info.matric), password);
      await finish();
    } catch {
      setError('Matric number or password is wrong. New here? Create an account below.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <StudentPage>
      <HeroHeader title="Sign in" subtitle="Signing in only confirms you're an EEE student. It is never linked to your messages." />
      <div className="-mt-9 flex flex-col gap-3.5 px-[18px]">
        <div className="card flex flex-col gap-3.5">
          <button onClick={withMicrosoft} disabled={busy} className="btn-primary">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="9" height="9" fill="#F25022" /><rect x="13" y="2" width="9" height="9" fill="#7FBA00" /><rect x="2" y="13" width="9" height="9" fill="#00A4EF" /><rect x="13" y="13" width="9" height="9" fill="#FFB900" /></svg>
            Continue with student email
          </button>
          <p className="text-center text-xs text-muted">matricno@live.unilag.edu.ng</p>
          <div className="flex items-center gap-2.5 text-xs text-muted"><span className="h-px flex-1 bg-line" />or use your matric number<span className="h-px flex-1 bg-line" /></div>
          <form onSubmit={withMatric} className="flex flex-col gap-3.5">
            <label className="label">
              Matric number
              <input className="field font-semibold tracking-wider" inputMode="numeric" autoComplete="username" maxLength={9} value={matric} onChange={(e) => setMatric(e.target.value.replace(/\D/g, ''))} required />
              {matric.length === 9 && <span className={info ? 'font-medium text-forest-2' : 'font-medium text-danger'}>{info ? `EEE matric recognised (${info.entry}, ${info.set} set)` : 'This is not an EEE matric number'}</span>}
            </label>
            <label className="label">
              Password
              <input className="field" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            <ErrorText>{error}</ErrorText>
            <button disabled={busy} className="btn-outline">Sign in</button>
          </form>
        </div>
        <div className="flex justify-between px-1 text-sm">
          <Link href="/register" className="flex min-h-[44px] items-center font-semibold text-forest">Create account</Link>
          <span className="flex min-h-[44px] items-center text-right text-muted">Forgot password? Ask the Welfare Team</span>
        </div>
      </div>
      <div className="mx-[22px] mb-5 mt-auto flex flex-col items-center gap-1 pt-6 text-center">
        <p className="text-xs leading-relaxed text-muted">
          Synomity is only for students of the Department of {DEPARTMENT.name}, {DEPARTMENT.school}.
        </p>
        <Link href="/student" className="flex min-h-[44px] items-center text-xs font-semibold text-forest underline">
          ← Back to student area
        </Link>
        <Link href="/staff" className="flex min-h-[44px] items-center text-xs text-muted underline">
          Welfare Team or counsellor? Staff area
        </Link>
      </div>
    </StudentPage>
  );
}
