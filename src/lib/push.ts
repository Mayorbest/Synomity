import 'server-only';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb, adminMessaging } from './firebase-admin';

type Push = { title: string; body: string; path: string; urgent?: boolean };

async function send(tokens: string[], p: Push): Promise<string[]> {
  if (!tokens.length) return [];
  const base = process.env.APP_URL ?? '';
  const res = await adminMessaging().sendEachForMulticast({
    tokens,
    webpush: {
      notification: { title: p.title, body: p.body, icon: '/logo.png', requireInteraction: !!p.urgent, tag: p.path },
      fcmOptions: base.startsWith('https://') ? { link: base + p.path } : undefined,
      headers: { Urgency: p.urgent ? 'high' : 'normal' },
    },
  });
  // Return tokens that no longer work so we can delete them.
  return res.responses
    .map((r, i) => (!r.success && /registration-token-not-registered|invalid-argument/.test(r.error?.code ?? '') ? tokens[i] : null))
    .filter((t): t is string => !!t);
}

/** Send to staff: every exco, or specific staff accounts. Errors are swallowed so a failed push never breaks a request. */
export async function pushStaff(target: 'excos' | string[], p: Push, exceptUid?: string) {
  try {
    const db = adminDb();
    const snaps =
      target === 'excos'
        ? (await db.collection('staff').where('role', '==', 'exco').get()).docs
        : await Promise.all(target.map((uid) => db.doc(`staff/${uid}`).get()));
    await Promise.all(
      snaps
        .filter((s) => s.exists && s.id !== exceptUid)
        .map(async (s) => {
          const dead = await send((s.get('fcmTokens') as string[] | undefined) ?? [], p);
          if (dead.length) await s.ref.update({ fcmTokens: FieldValue.arrayRemove(...dead) });
        }),
    );
  } catch (e) {
    console.error('Push to staff failed:', e instanceof Error ? e.message : 'unknown');
  }
}

/** Send to the student device(s) that subscribed to one conversation. */
export async function pushStudent(trackingId: string, p: Push) {
  try {
    const ref = adminDb().doc(`conversationSecrets/${trackingId}`);
    const snap = await ref.get();
    const dead = await send((snap.get('tokens') as string[] | undefined) ?? [], p);
    if (dead.length) await ref.update({ tokens: FieldValue.arrayRemove(...dead) });
  } catch (e) {
    console.error('Push to student failed:', e instanceof Error ? e.message : 'unknown');
  }
}
