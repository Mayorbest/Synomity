import 'server-only';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from './firebase-admin';

export type Role = 'student' | 'exco' | 'counsellor';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function requireUser(req: Request, roles: Role[]): Promise<DecodedIdToken & { role?: Role }> {
  const header = req.headers.get('authorization');
  if (!header?.startsWith('Bearer ')) throw new HttpError(401, 'Please sign in again.');
  let token: DecodedIdToken;
  try {
    token = await adminAuth().verifyIdToken(header.slice(7));
  } catch {
    throw new HttpError(401, 'Please sign in again.');
  }
  if (!roles.includes(token.role as Role)) throw new HttpError(403, 'You are not allowed to do that.');
  return token as DecodedIdToken & { role?: Role };
}

type RouteCtx = { params: Promise<Record<string, string>> };

/** Wraps a route so errors become clean JSON replies. Never logs who made the request. */
export function route(fn: (req: Request, ctx: RouteCtx) => Promise<Response>) {
  return async (req: Request, ctx: RouteCtx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      console.error('API error:', e instanceof Error ? e.message : 'unknown');
      return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
    }
  };
}

export async function readJson<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, 'Invalid request.');
  }
}
