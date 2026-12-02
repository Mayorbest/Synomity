/**
 * Create, update, list or remove staff accounts (excos and G&C counsellors).
 *
 *   npm run staff -- add --email exco1@example.com --name "Exco 1" --role exco
 *   npm run staff -- add --email dr.x@unilag.edu.ng --name "Dr. X" --role counsellor
 *   npm run staff -- list
 *   npm run staff -- remove --email exco1@example.com
 *
 * "add" prints a temporary password if the account is new. Share it privately.
 */
import { randomBytes } from 'crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { arg, auth, db } from './_admin';

async function main() {
  const cmd = process.argv[2];

  if (cmd === 'list') {
    const s = await db.collection('staff').orderBy('role').get();
    s.docs.forEach((d) => console.log(`${d.get('role').padEnd(11)} ${d.get('name').padEnd(24)} ${d.get('email')}`));
    if (!s.size) console.log('No staff yet.');
    return;
  }

  const email = arg('email')?.toLowerCase();
  if (!email) throw new Error('Missing --email');

  if (cmd === 'add') {
    const name = arg('name');
    const role = arg('role');
    if (!name) throw new Error('Missing --name');
    if (role !== 'exco' && role !== 'counsellor') throw new Error('--role must be "exco" or "counsellor"');
    if (role === 'exco') {
      const excos = await db.collection('staff').where('role', '==', 'exco').get();
      if (excos.size >= 3 && !excos.docs.some((d) => d.get('email') === email)) {
        console.warn('Warning: there are already 3 excos. Remove one first if this is a handover.');
      }
    }
    let password: string | undefined;
    let user = await auth.getUserByEmail(email).catch(() => null);
    if (!user) {
      password = arg('password') ?? randomBytes(9).toString('base64url');
      user = await auth.createUser({ email, password, displayName: name });
    } else {
      await auth.updateUser(user.uid, { displayName: name, disabled: false });
    }
    await auth.setCustomUserClaims(user.uid, { role, name });
    await db.doc(`staff/${user.uid}`).set({ name, role, email, fcmTokens: FieldValue.arrayUnion(), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    console.log(`Done: ${name} <${email}> is now a ${role}.`);
    if (password) console.log(`Temporary password: ${password}\nAsk them to sign in at /staff/login. They can change it with "Forgot password" in Firebase later.`);
    return;
  }

  if (cmd === 'remove') {
    const user = await auth.getUserByEmail(email);
    await auth.setCustomUserClaims(user.uid, null);
    await auth.updateUser(user.uid, { disabled: true });
    await auth.revokeRefreshTokens(user.uid);
    await db.doc(`staff/${user.uid}`).delete();
    console.log(`Removed ${email}. Their account is disabled and they have been signed out.`);
    console.log('Note: conversations already forwarded to a removed counsellor should be re-forwarded by hand in Firestore.');
    return;
  }

  throw new Error('Use: add | list | remove');
}

main().then(() => process.exit(0)).catch((e) => { console.error(e.message); process.exit(1); });
