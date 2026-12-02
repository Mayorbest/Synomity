import { Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { openWithPin } from '@/lib/conversation-server';
import { pushStaff } from '@/lib/push';
import { HttpError, readJson, requireUser, route } from '@/lib/server';
import { hourFloor } from '@/lib/security';
import { looksUrgent } from '@/lib/urgency';

// Student replies in an existing conversation.
export const POST = route(async (req, ctx) => {
  await requireUser(req, ['student']);
  const { id } = await ctx.params;
  const { pin, text: raw } = await readJson<{ pin?: string; text?: string }>(req);
  const text = String(raw ?? '').trim();
  if (!text) throw new HttpError(400, 'Please write a reply.');
  if (text.length > 4000) throw new HttpError(400, 'Your reply is too long (4,000 characters max).');
  const { trackingId, convRef } = await openWithPin(id, pin);

  const hour = Timestamp.fromDate(hourFloor());
  const result = await adminDb().runTransaction(async (t) => {
    const conv = await t.get(convRef);
    if (conv.get('status') === 'closed') throw new HttpError(400, 'This conversation has been closed. Please start a new one.');
    const seq = ((conv.get('messageCount') as number) ?? 0) + 1;
    const forwardedTo = conv.get('forwardedTo') as string | null;
    t.create(convRef.collection('messages').doc(String(seq)), {
      seq, from: 'student', text, at: hour, visibleToExco: !forwardedTo,
    });
    const becameUrgent = !conv.get('urgent') && looksUrgent(text);
    t.update(convRef, {
      messageCount: seq,
      lastActivityAt: hour,
      ...(becameUrgent ? { urgent: true, urgentAt: Timestamp.now() } : {}),
    });
    return { forwardedTo, claimedBy: conv.get('claimedBy') as string | null, urgent: becameUrgent || !!conv.get('urgent') };
  });

  const push = { title: `New reply on ${trackingId}`, body: 'The student has replied.', path: `/staff/c/${trackingId}`, urgent: result.urgent };
  if (result.forwardedTo) await pushStaff([result.forwardedTo], { ...push, path: `/staff/cases?id=${trackingId}` });
  else if (result.claimedBy) await pushStaff([result.claimedBy], push);
  else await pushStaff('excos', push);
  return Response.json({ ok: true });
});
