import { FieldValue } from 'firebase-admin/firestore';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { matricFromStudentEmail, parseMatric } from '@/lib/matric';
import { HttpError, route } from '@/lib/server';

// Called right after "Continue with student email" (Microsoft). Checks the
// email is an EEE matric on the class list, then marks the account as a student.
export const POST = route(async (req) => {
  const header = req.headers.get('authorization');
  if (!header?.startsWith('Bearer ')) throw new HttpError(401, 'Please sign in again.');
  const token = await adminAuth().verifyIdToken(header.slice(7)).catch(() => {
    throw new HttpError(401, 'Please sign in again.');
  });
  if (token.role === 'student') return Response.json({ ok: true });
  if (token.role) throw new HttpError(403, 'Staff accounts should use the staff sign-in page.');

  const info = parseMatric(matricFromStudentEmail(token.email) ?? '');
  if (!info) {
    await adminAuth().deleteUser(token.uid);
    throw new HttpError(403, 'Only EEE student emails (matricno@live.unilag.edu.ng) can sign in here.');
  }

  const db = adminDb();
  if (!(await db.doc(`classList/${info.matric}`).get()).exists) {
    await adminAuth().deleteUser(token.uid);
    throw new HttpError(403, "Your matric number isn't on the class list yet. Please contact the Welfare Team.");
  }

  const studentRef = db.doc(`students/${info.matric}`);
  await db.runTransaction(async (t) => {
    const existing = await t.get(studentRef);
    if (existing.exists && existing.get('uid') !== token.uid) {
      throw new HttpError(409, "An account already exists for this matric number. If it wasn't you, contact the Welfare Team.");
    }
    if (!existing.exists) {
      t.create(studentRef, { uid: token.uid, set: info.set, entry: info.entry, method: 'microsoft', createdAt: FieldValue.serverTimestamp() });
    }
  });
  await adminAuth().setCustomUserClaims(token.uid, { role: 'student' });
  return Response.json({ ok: true });
});
