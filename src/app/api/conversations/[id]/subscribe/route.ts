import { FieldValue } from 'firebase-admin/firestore';
import { openWithPin } from '@/lib/conversation-server';
import { HttpError, readJson, requireUser, route } from '@/lib/server';

// Save this device's push token on the conversation (never on the student's account).
export const POST = route(async (req, ctx) => {
  await requireUser(req, ['student']);
  const { id } = await ctx.params;
  const { pin, token } = await readJson<{ pin?: string; token?: string }>(req);
  if (typeof token !== 'string' || token.length < 20) throw new HttpError(400, 'Invalid notification token.');
  const { secretRef } = await openWithPin(id, pin);
  await secretRef.update({ tokens: FieldValue.arrayUnion(token) });
  return Response.json({ ok: true });
});
