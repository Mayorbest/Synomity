import { FieldValue, Timestamp, type DocumentReference } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { pushStaff, pushStudent } from '@/lib/push';
import { HttpError, readJson, requireUser, route } from '@/lib/server';
import { hourFloor, isTrackingId } from '@/lib/security';

type Body = { action?: string; text?: string; counsellorUid?: string; status?: string };

export const POST = route(async (req, ctx) => {
  const user = await requireUser(req, ['exco', 'counsellor']);
  const { id } = await ctx.params;
  if (!isTrackingId(id)) throw new HttpError(404, 'Conversation not found.');
  const body = await readJson<Body>(req);
  const db = adminDb();
  const convRef = db.doc(`conversations/${id}`);
  const me = await db.doc(`staff/${user.uid}`).get();
  const myName = (me.get('name') as string) ?? 'Staff';
  const isExco = user.role === 'exco';
  const hour = Timestamp.fromDate(hourFloor());

  const conv = await convRef.get();
  if (!conv.exists) throw new HttpError(404, 'Conversation not found.');
  const forwardedTo = conv.get('forwardedTo') as string | null;
  // Counsellors can only touch conversations forwarded to them.
  if (!isExco && forwardedTo !== user.uid) throw new HttpError(403, 'This conversation is not assigned to you.');

  switch (body.action) {
    case 'claim': {
      if (!isExco) throw new HttpError(403, 'Only excos can claim.');
      await db.runTransaction(async (t) => {
        const c = await t.get(convRef);
        if (c.get('claimedBy') && c.get('claimedBy') !== user.uid) throw new HttpError(409, `${c.get('claimedByName')} is already handling this.`);
        if (c.get('status') !== 'new' && c.get('status') !== 'claimed') throw new HttpError(409, 'This conversation can no longer be claimed.');
        t.update(convRef, { status: 'claimed', claimedBy: user.uid, claimedByName: myName, alarm: false });
      });
      await pushStaff('excos', { title: `${id} is being handled`, body: `${myName} has claimed this conversation.`, path: `/staff/c/${id}` }, user.uid);
      break;
    }
    case 'release': {
      if (!isExco || conv.get('claimedBy') !== user.uid) throw new HttpError(403, 'Only the exco who claimed it can release it.');
      await convRef.update({ status: 'new', claimedBy: null, claimedByName: null });
      await pushStaff('excos', { title: `${id} needs someone`, body: `${myName} released this conversation.`, path: `/staff/c/${id}`, urgent: !!conv.get('urgent') }, user.uid);
      break;
    }
    case 'reply': {
      const text = String(body.text ?? '').trim();
      if (!text) throw new HttpError(400, 'Please write a reply.');
      if (text.length > 4000) throw new HttpError(400, 'Reply is too long (4,000 characters max).');
      if (isExco && forwardedTo) throw new HttpError(403, 'This conversation is now with a counsellor.');
      if (conv.get('status') === 'closed') throw new HttpError(400, 'Reopen the conversation before replying.');
      await addMessage(convRef, { from: isExco ? 'welfare' : 'counsellor', text, visibleToExco: isExco }, (c) =>
        isExco && !c.get('claimedBy') ? { status: 'claimed', claimedBy: user.uid, claimedByName: myName, alarm: false } : {},
      );
      await pushStudent(id, { title: 'You have a new reply', body: `There's a new reply on ${id}.`, path: `/c/${id}` });
      break;
    }
    case 'forward': {
      if (!isExco) throw new HttpError(403, 'Only excos can forward.');
      if (forwardedTo) throw new HttpError(409, 'This conversation has already been forwarded.');
      const counsellor = await db.doc(`staff/${String(body.counsellorUid ?? '')}`).get();
      if (!counsellor.exists || counsellor.get('role') !== 'counsellor') throw new HttpError(400, 'Please choose a counsellor.');
      await addMessage(convRef, { from: 'system', text: 'Forwarded to a G&C counsellor', visibleToExco: true }, () => ({
        status: 'forwarded',
        forwardedTo: counsellor.id,
        forwardedToName: counsellor.get('name'),
        forwardedByName: myName,
        alarm: false,
      }));
      await pushStaff([counsellor.id], { title: `New case: ${id}`, body: 'The Welfare Team forwarded a conversation to you.', path: `/staff/cases?id=${id}`, urgent: !!conv.get('urgent') });
      await pushStudent(id, { title: 'Update on your conversation', body: `${id} is now with a G&C counsellor.`, path: `/c/${id}` });
      break;
    }
    case 'note': {
      if (!isExco) throw new HttpError(403, 'Only excos can add notes.');
      const text = String(body.text ?? '').trim();
      if (!text || text.length > 1000) throw new HttpError(400, 'Notes must be 1 to 1,000 characters.');
      await convRef.collection('notes').add({ text, authorName: myName, at: FieldValue.serverTimestamp() });
      break;
    }
    case 'close':
    case 'reopen': {
      if (isExco && forwardedTo) throw new HttpError(403, 'Only the counsellor can close or reopen this conversation now.');
      const status = body.action === 'close' ? 'closed' : forwardedTo ? 'forwarded' : conv.get('claimedBy') ? 'claimed' : 'new';
      await addMessage(
        convRef,
        { from: 'system', text: body.action === 'close' ? 'Conversation closed' : 'Conversation reopened', visibleToExco: !forwardedTo },
        () => ({ status, alarm: false }),
      );
      if (body.action === 'close') await pushStudent(id, { title: 'Conversation closed', body: `${id} has been closed. You can start a new one any time.`, path: `/c/${id}` });
      break;
    }
    default:
      throw new HttpError(400, 'Unknown action.');
  }

  async function addMessage(
    ref: DocumentReference,
    msg: { from: string; text: string; visibleToExco: boolean },
    extra: (c: FirebaseFirestore.DocumentSnapshot) => Record<string, unknown>,
  ) {
    await db.runTransaction(async (t) => {
      const c = await t.get(ref);
      const seq = ((c.get('messageCount') as number) ?? 0) + 1;
      t.create(ref.collection('messages').doc(String(seq)), { seq, ...msg, at: hour });
      t.update(ref, { messageCount: seq, lastActivityAt: hour, ...extra(c) });
    });
  }

  return Response.json({ ok: true });
});
