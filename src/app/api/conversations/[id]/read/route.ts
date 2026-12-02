import { openWithPin } from '@/lib/conversation-server';
import { readJson, requireUser, route } from '@/lib/server';

// Student opens a conversation with tracking ID + PIN.
export const POST = route(async (req, ctx) => {
  await requireUser(req, ['student']);
  const { id } = await ctx.params;
  const { pin } = await readJson<{ pin?: string }>(req);
  const { trackingId, convRef } = await openWithPin(id, pin);
  const [conv, msgs] = await Promise.all([convRef.get(), convRef.collection('messages').orderBy('seq').get()]);
  return Response.json({
    trackingId,
    category: conv.get('category'),
    status: conv.get('status'),
    messages: msgs.docs.map((d) => ({
      seq: d.get('seq'),
      from: d.get('from'),
      text: d.get('text'),
      at: d.get('at')?.toMillis() ?? null,
    })),
  });
});
