import { Timestamp } from 'firebase-admin/firestore';
import { URGENT_ALARM_MINUTES } from '@/config';
import { adminDb } from '@/lib/firebase-admin';
import { pushStaff } from '@/lib/push';

// Called every 5 minutes by an outside scheduler (cron-job.org or Vercel Cron).
// Any urgent conversation still unclaimed after 20 minutes sets off the alarm
// and keeps alerting every exco until someone claims it.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get('authorization')?.replace('Bearer ', '') ?? new URL(req.url).searchParams.get('key');
  if (!secret || given !== secret) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  const db = adminDb();
  const snap = await db.collection('conversations').where('urgent', '==', true).where('status', '==', 'new').get();
  const cutoff = Date.now() - URGENT_ALARM_MINUTES * 60_000;
  let escalated = 0;
  for (const doc of snap.docs) {
    const at = doc.get('urgentAt')?.toMillis?.() ?? 0;
    if (at > cutoff) continue;
    escalated++;
    if (!doc.get('alarm')) await doc.ref.update({ alarm: true });
    const mins = Math.round((Date.now() - at) / 60_000);
    await pushStaff('excos', {
      title: `ALARM: ${doc.id} unclaimed for ${mins} min`,
      body: 'An urgent message is still waiting. Open Synomity and claim it now.',
      path: `/staff/c/${doc.id}`,
      urgent: true,
    });
  }
   // Delete daily message counters older than 2 days (free-plan replacement for TTL).
  const old = await db.collection('dailyCounts').where('expireAt', '<', Timestamp.now()).limit(400).get();
  if (!old.empty) {
    const batch = db.batch();
    old.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }

  return Response.json({ checked: snap.size, escalated, cleaned: old.size });
}
