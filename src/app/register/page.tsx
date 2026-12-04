'use client';
import { signInWithEmailAndPassword } from 'firebase/auth';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { ErrorText, HeroHeader, StudentPage } from '@/components/ui';
import { api } from '@/lib/api';
import { auth } from '@/lib/firebase-client';
import { parseMatric, syntheticEmail } from '@/lib/matric';

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [matric, setMatric] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const info = parseMatric(matric);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!info) return setError('That is not a valid EEE matric number.');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirm) return setError('The two passwords do not match.');
    setBusy(true);
    try {
      await api('/api/student/register', { matric: info.matric, password });
      await signInWithEmailAndPassword(auth(), syntheticEmail(info.matric), password);
      await auth().currentUser?.getIdToken(true);
      await refresh();
      router.replace('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create your account.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <StudentPage>
      <HeroHeader title="Create account" subtitle="Use this if you don't have your student email yet. One account per matric number." />
      <form onSubmit={submit} className="card mx-[18px] -mt-9 flex flex-col gap-3.5">
        <label className="label">
          Matric number
          <input className="field font-semibold tracking-wider" inputMode="numeric" autoComplete="username" maxLength={9} value={matric} onChange={(e) => setMatric(e.target.value.replace(/\D/g, ''))} required />
          {matric.length === 9 && <span className={info ? 'font-medium text-forest-2' : 'font-medium text-danger'}>{info ? `EEE matric recognised (${info.entry}, ${info.set} set)` : 'This is not an EEE matric number'}</span>}
        </label>
        <label className="label">
          Password (at least 8 characters)
          <input className="field" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <label className="label">
          Confirm password
          <input className="field" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </label>
        <ErrorText>{error}</ErrorText>
        <button disabled={busy} className="btn-primary">{busy ? 'Creating…' : 'Create account'}</button>
      </form>
      <Link href="/login" className="mx-auto mt-3 flex min-h-[44px] items-center text-sm font-semibold text-forest">I already have an account</Link>
      <Link href="/student" className="mx-auto mb-5 flex min-h-[44px] items-center text-xs text-muted underline">← Back to student area</Link>
    </StudentPage>
  );
}
