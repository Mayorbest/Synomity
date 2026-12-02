import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { parseMatric } from '@/lib/matric';
import { HttpError, readJson, requireUser, route } from '@/lib/server';

// GET ?matric=xxxx checks one number; GET alone returns a summary per set.
export const GET = route(async (req) => {
  await requireUser(req, ['exco']);
  const db = adminDb();
  const matric = new URL(req.url).searchParams.get('matric');
  if (matric) {
    const info = parseMatric(matric);
    if (!info) return Response.json({ valid: false });
    const [listed, student] = await Promise.all([db.doc(`classList/${info.matric}`).get(), db.doc(`students/${info.matric}`).get()]);
    return Response.json({ valid: true, listed: listed.exists, set: info.set, entry: info.entry, hasAccount: student.exists });
  }

  const [list, students] = await Promise.all([db.collection('classList').select('set', 'entry').get(), db.collection('students').select('set').get()]);
  const sets = new Map<number, { set: number; utme: number; de: number; accounts: number }>();
  const row = (set: number) => sets.get(set) ?? sets.set(set, { set, utme: 0, de: 0, accounts: 0 }).get(set)!;
  list.docs.forEach((d) => (d.get('entry') === 'DE' ? row(d.get('set')).de++ : row(d.get('set')).utme++));
  students.docs.forEach((d) => row(d.get('set')).accounts++);
  return Response.json({ sets: [...sets.values()].sort((a, b) => b.set - a.set) });
});

// POST { matrics: string[] } adds numbers to the class list.
export const POST = route(async (req) => {
  await requireUser(req, ['exco']);
  const { matrics } = await readJson<{ matrics?: unknown }>(req);
  if (!Array.isArray(matrics) || matrics.length === 0) throw new HttpError(400, 'No matric numbers found in the file.');
  if (matrics.length > 5000) throw new HttpError(400, 'Please upload at most 5,000 matric numbers at a time.');

  const db = adminDb();
  const invalid: string[] = [];
  const valid = [...new Set(matrics.map(String))].map((m) => parseMatric(m) ?? (invalid.push(m), null)).filter((m) => m !== null);
  for (let i = 0; i < valid.length; i += 400) {
    const batch = db.batch();
    valid.slice(i, i + 400).forEach((m) =>
      batch.set(db.doc(`classList/${m.matric}`), { set: m.set, entry: m.entry, admissionYear: m.admissionYear, uploadedAt: FieldValue.serverTimestamp() }),
    );
    await batch.commit();
  }
  return Response.json({ added: valid.length, invalid });
});
