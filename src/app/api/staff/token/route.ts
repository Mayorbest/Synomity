import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { HttpError, readJson, requireUser, route } from '@/lib/server';

// Save a staff member's device so they get push alerts.
export const POST = route(async (req) => {
  const user = await requireUser(req, ['exco', 'counsellor']);
  const { token } = await readJson<{ token?: string }>(req);
  if (typeof token !== 'string' || token.length < 20) throw new HttpError(400, 'Invalid notification token.');
  await adminDb().doc(`staff/${user.uid}`).update({ fcmTokens: FieldValue.arrayUnion(token) });
  return Response.json({ ok: true });
});
