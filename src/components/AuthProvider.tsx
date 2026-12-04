'use client';
import { onIdTokenChanged, signOut, type User } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useState } from 'react';
import { auth } from '@/lib/firebase-client';

export type Role = 'student' | 'exco' | 'counsellor' | null;
type AuthState = { user: User | null; role: Role; name: string | null; loading: boolean; refresh: () => Promise<void> };

const Ctx = createContext<AuthState>({ user: null, role: null, name: null, loading: true, refresh: async () => {} });
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Omit<AuthState, 'refresh'>>({ user: null, role: null, name: null, loading: true });

  const load = async (user: User | null, force = false) => {
    if (!user) return setState({ user: null, role: null, name: null, loading: false });
    const t = await user.getIdTokenResult(force);
    setState({ user, role: (t.claims.role as Role) ?? null, name: (t.claims.name as string) ?? null, loading: false });
  };

  useEffect(() => onIdTokenChanged(auth(), (u) => void load(u)), []);

  return <Ctx.Provider value={{ ...state, refresh: () => load(auth().currentUser, true) }}>{children}</Ctx.Provider>;
}

export function Spinner() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-label="Loading">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-mint border-t-forest" />
    </div>
  );
}

/** Only lets signed-in students through. */
export function StudentOnly({ children }: { children: React.ReactNode }) {
  const { user, role, loading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (loading) return;
    if (!user) router.replace('/student');
    else if (role === 'exco' || role === 'counsellor') router.replace('/staff');
    else if (role !== 'student') void signOut(auth()).then(() => router.replace('/student'));
  }, [user, role, loading, router]);
  if (loading || role !== 'student') return <Spinner />;
  return <>{children}</>;
}
