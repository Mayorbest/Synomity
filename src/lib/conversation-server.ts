import 'server-only';
import { Timestamp } from 'firebase-admin/firestore';
import { adminDb } from './firebase-admin';
import { HttpError } from './server';
import { checkPin, isTrackingId } from './security';

const WRONG = 'That tracking ID or PIN is not correct.';
const MAX_ATTEMPTS = 10;

/** Checks a tracking ID + PIN pair, with a 1-hour lock after 10 wrong PINs. */
export async function openWithPin(id: unknown, pin: unknown) {
  if (typeof id !== 'string' || typeof pin !== 'string') throw new HttpError(400, WRONG);
  const trackingId = id.trim().toUpperCase();
  if (!isTrackingId(trackingId) || !/^\d{4}$/.test(pin)) throw new HttpError(404, WRONG);

  const db = adminDb();
  const secretRef = db.doc(`conversationSecrets/${trackingId}`);
  const secret = await secretRef.get();
  if (!secret.exists) throw new HttpError(404, WRONG);

  const lockedUntil = secret.get('lockedUntil') as Timestamp | null;
  if (lockedUntil && lockedUntil.toMillis() > Date.now()) {
    throw new HttpError(429, 'Too many wrong attempts. Please try again in an hour.');
  }
  if (!checkPin(pin, secret.get('pinHash'))) {
    const fails = ((secret.get('failedAttempts') as number) ?? 0) + 1;
    await secretRef.update(
      fails >= MAX_ATTEMPTS
        ? { failedAttempts: 0, lockedUntil: Timestamp.fromMillis(Date.now() + 3600_000) }
        : { failedAttempts: fails },
    );
    throw new HttpError(404, WRONG);
  }
  if (secret.get('failedAttempts')) await secretRef.update({ failedAttempts: 0, lockedUntil: null });

  return { trackingId, convRef: db.doc(`conversations/${trackingId}`), secretRef };
}
