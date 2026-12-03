import 'server-only';
import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'crypto';

// No 0/O/1/I to avoid confusion when students copy IDs by hand.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const block = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

export const newTrackingId = () => `SYN-${block()}-${block()}`;
export const isTrackingId = (id: string) => /^SYN-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(id);
export const newPin = () => String(randomInt(0, 10000)).padStart(4, '0');

export function hashPin(pin: string): string {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(pin, salt, 32).toString('hex')}`;
}

export function checkPin(pin: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  const attempt = scryptSync(pin, Buffer.from(salt, 'hex'), 32);
  return timingSafeEqual(attempt, Buffer.from(hash, 'hex'));
}

/**
 * Key for the daily message counter. It is a one-way hash of the student's
 * account + today's date, so the counter can't be traced back to a student
 * or linked to their conversations.
 */
export function dailyCounterKey(uid: string): string {
  const secret = process.env.RATE_LIMIT_SECRET;
  if (!secret) throw new Error('RATE_LIMIT_SECRET is not set');
  const day = new Date().toISOString().slice(0, 10);
  return createHmac('sha256', secret).update(`${uid}|${day}`).digest('hex');
}

/** Times shown to staff are rounded down to the hour, so they can't be matched to sign-in times. */
export function hourFloor(date = new Date()): Date {
  const d = new Date(date);
  d.setUTCMinutes(0, 0, 0);
  return d;
}
