import { FieldValue } from 'firebase-admin/firestore';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { parseMatric, syntheticEmail } from '@/lib/matric';
import { HttpError, readJson, route } from '@/lib/server';

const TAKEN = "An account already exists for this matric number. If it wasn't you, contact the Welfare Team.";

// Manual sign-up for students without a working student email.
export const POST = route(async (req) => {
  const { matric, password } = await readJson<{ matric?: string; password?: string }>(req);
  const info = parseMatric(String(matric ?? ''));
  if (!info) throw new HttpError(400, 'That is not a valid EEE matric number.');
  if (typeof password !== 'string' || password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters.');

  const db = adminDb();
  const listed = await db.doc(`classList/${info.matric}`).get();
  if (!listed.exists) throw new HttpError(403, "Your matric number isn't on the class list yet. Please contact the Welfare Team.");

  const studentRef = db.doc(`students/${info.matric}`);
  if ((await studentRef.get()).exists) throw new HttpError(409, TAKEN);

  const user = await adminAuth()
    .createUser({ email: syntheticEmail(info.matric), password })
    .catch((e: { code?: string }) => {
      if (e.code === 'auth/email-already-exists') throw new HttpError(409, TAKEN);
      throw e;
    });

  try {
    await db.runTransaction(async (t) => {
      if ((await t.get(studentRef)).exists) throw new HttpError(409, TAKEN);
      t.create(studentRef, { uid: user.uid, set: info.set, entry: info.entry, method: 'manual', createdAt: FieldValue.serverTimestamp() });
    });
    await adminAuth().setCustomUserClaims(user.uid, { role: 'student' });
  } catch (e) {
    await adminAuth().deleteUser(user.uid);
    throw e;
  }
  return Response.json({ ok: true });
});
