import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { CATEGORIES, DAILY_LIMIT, type Category } from '@/config';
import { adminDb } from '@/lib/firebase-admin';
import { pushStaff } from '@/lib/push';
import { HttpError, readJson, requireUser, route } from '@/lib/server';
import { dailyCounterKey, hashPin, hourFloor, newPin, newTrackingId } from '@/lib/security';
import { looksUrgent } from '@/lib/urgency';

// How many new conversations the student can still start today.
export const GET = route(async (req) => {
  const user = await requireUser(req, ['student']);
  const snap = await adminDb().doc(`dailyCounts/${dailyCounterKey(user.uid)}`).get();
  return Response.json({ remaining: Math.max(0, DAILY_LIMIT - ((snap.get('count') as number) ?? 0)) });
});

// Start a new anonymous conversation. Nothing saved here points back to the student.
export const POST = route(async (req) => {
  const user = await requireUser(req, ['student']);
  const body = await readJson<{ category?: string; text?: string; urgent?: boolean }>(req);
  const category = body.category as Category;
  const text = String(body.text ?? '').trim();
  if (!CATEGORIES.includes(category)) throw new HttpError(400, 'Please choose a category.');
  if (text.length < 10) throw new HttpError(400, 'Please write a little more (at least 10 characters).');
  if (text.length > 4000) throw new HttpError(400, 'Your message is too long (4,000 characters max).');

  const db = adminDb();
  const counterRef = db.doc(`dailyCounts/${dailyCounterKey(user.uid)}`);
  let remaining = 0;
  await db.runTransaction(async (t) => {
    const used = ((await t.get(counterRef)).get('count') as number) ?? 0;
    if (used >= DAILY_LIMIT) throw new HttpError(429, `You can start ${DAILY_LIMIT} conversations a day. Please try again tomorrow, or reply in an existing conversation.`);
    remaining = DAILY_LIMIT - used - 1;
    // expireAt lets a Firestore TTL policy delete old counters automatically.
    t.set(counterRef, { count: used + 1, expireAt: Timestamp.fromMillis(Date.now() + 2 * 86400_000) });
  });

  const urgent = !!body.urgent || looksUrgent(text);
  const hour = Timestamp.fromDate(hourFloor());
  const pin = newPin();

  for (let attempt = 0; attempt < 5; attempt++) {
    const trackingId = newTrackingId();
    const convRef = db.doc(`conversations/${trackingId}`);
    const batch = db.batch();
    batch.create(convRef, {
      category,
      preview: text.slice(0, 140),
      status: 'new',
      urgent,
      urgentAt: urgent ? Timestamp.now() : null,
      alarm: false,
      claimedBy: null,
      claimedByName: null,
      forwardedTo: null,
      forwardedToName: null,
      createdHour: hour,
      lastActivityAt: hour,
      messageCount: 1,
    });
    batch.create(db.doc(`conversationSecrets/${trackingId}`), { pinHash: hashPin(pin), tokens: [], failedAttempts: 0, lockedUntil: null });
    batch.create(convRef.collection('messages').doc('1'), { seq: 1, from: 'student', text, at: hour, visibleToExco: true });
    try {
      await batch.commit();
    } catch (e) {
      if ((e as { code?: number }).code === 6) continue; // ID already used, try another
      throw e;
    }
    await pushStaff('excos', {
      title: urgent ? `URGENT message ${trackingId}` : `New message ${trackingId}`,
      body: urgent ? 'Marked urgent. Please claim it now.' : `${category}: a new conversation is waiting.`,
      path: `/staff/c/${trackingId}`,
      urgent,
    });
    return Response.json({ trackingId, pin, remaining });
  }
  // Give the student their daily slot back if we somehow couldn't create it.
  await counterRef.update({ count: FieldValue.increment(-1) });
  throw new HttpError(500, 'Could not create your conversation. Please try again.');
});
