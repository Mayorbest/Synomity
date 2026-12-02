/**
 * Reset the password of a student who signed up with their matric number.
 *   npm run reset-student -- --matric 250403015
 * Prints a new temporary password. Only do this after confirming the student in person.
 */
import { randomBytes } from 'crypto';
import { arg, auth } from './_admin';

async function main() {
  const matric = arg('matric');
  if (!matric || !/^\d{9}$/.test(matric)) throw new Error('Use --matric with a 9-digit matric number');
  const user = await auth.getUserByEmail(`${matric}@students.synomity.app`).catch(() => null);
  if (!user) throw new Error('No matric-number account found. If they signed in with their student email, they should reset it with Microsoft.');
  const password = randomBytes(6).toString('base64url');
  await auth.updateUser(user.uid, { password });
  await auth.revokeRefreshTokens(user.uid);
  console.log(`New temporary password for ${matric}: ${password}`);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e.message); process.exit(1); });
