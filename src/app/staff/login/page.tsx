'use client';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { ErrorText, Logo } from '@/components/ui';
import { auth } from '@/lib/firebase-client';

export default function StaffLogin() {
  const router = useRouter();
  const { user, role } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user && role === 'exco') router.replace('/staff/inbox');
    if (user && role === 'counsellor') router.replace('/staff/cases');
  }, [user, role, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const cred = await signInWithEmailAndPassword(auth(), email.trim(), password);
      const r = (await cred.user.getIdTokenResult(true)).claims.role;
      if (r !== 'exco' && r !== 'counsellor') {
        await signOut(auth());
        setError('This account is not a staff account.');
      }
       } catch (e) {
      const code = (e as { code?: string }).code ?? 'unknown';
      console.error('Staff sign-in failed:', code); // for the developer only (F12 › Console)
      setError(
        code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found'
          ? 'Email or password is wrong.'
          : code === 'auth/too-many-requests'
            ? 'Too many attempts. Please wait a few minutes and try again.'
            : code === 'auth/network-request-failed'
              ? 'No internet connection. Please check your network and try again.'
              : 'Sign-in is not available right now. Please try again later.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-forest p-5">
      <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4 rounded-3xl bg-white p-7 shadow-card">
        <div className="flex items-center gap-3"><Logo /><span className="flex flex-col"><span className="text-lg font-bold text-forest">Synomity staff</span><span className="text-xs text-muted">Welfare Team &amp; G&amp;C counsellors</span></span></div>
        <label className="label">Email<input className="field" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label className="label">Password<input className="field" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        <ErrorText>{error}</ErrorText>
        <button disabled={busy} className="btn-primary">{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="text-center text-xs text-muted">Staff accounts are created by the developer. Students should use the main sign-in page.</p>
        <Link href="/staff" className="flex min-h-[44px] items-center justify-center text-xs font-semibold text-forest underline">← Back to staff area</Link>
      </form>
    </main>
  );
}
