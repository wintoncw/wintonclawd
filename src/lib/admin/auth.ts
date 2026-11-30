import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomBytes } from 'crypto';
import { cookies } from 'next/headers';
import { getPasswordHash, setPasswordHash, isPasswordChanged as checkPasswordChanged } from './storage';

const MIN_SECRET_LENGTH = 32;
let devFallbackSecret: string | null = null;

/**
 * Resolve the admin JWT signing secret.
 *
 * There is deliberately no hardcoded fallback: a secret committed to the repo
 * would let anyone forge an admin_token cookie. In production a missing or
 * short ADMIN_JWT_SECRET is a hard error (admin auth fails closed). In local
 * development a random per-process secret is used instead, so admin sessions
 * simply reset when the dev server restarts.
 *
 * Resolved lazily (not at module load) so `next build` does not need the secret.
 */
function getJwtSecret(): string {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (secret && secret.length >= MIN_SECRET_LENGTH) return secret;

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      `ADMIN_JWT_SECRET must be set to a random string of at least ${MIN_SECRET_LENGTH} characters`
    );
  }

  if (!devFallbackSecret) {
    devFallbackSecret = randomBytes(32).toString('hex');
    console.warn(
      '[admin auth] ADMIN_JWT_SECRET is not set; using a random per-process secret for development.'
    );
  }
  return devFallbackSecret;
}
const COOKIE_NAME = 'admin_token';

export async function verifyPassword(password: string): Promise<boolean> {
  const hash = await getPasswordHash();
  return bcrypt.compare(password, hash);
}

export async function changePassword(newPassword: string): Promise<void> {
  const hash = await bcrypt.hash(newPassword, 10);
  await setPasswordHash(hash);
}

export async function isPasswordChanged(): Promise<boolean> {
  return await checkPasswordChanged();
}

export function createToken(): string {
  return jwt.sign({ admin: true }, getJwtSecret(), { expiresIn: '24h' });
}

export function verifyToken(token: string): boolean {
  const secret = getJwtSecret();
  try {
    jwt.verify(token, secret, { algorithms: ['HS256'] });
    return true;
  } catch {
    return false;
  }
}

export async function setAdminCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 24, // 24 hours
    path: '/',
  });
}

export async function getAdminToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(COOKIE_NAME)?.value;
}

export async function clearAdminCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const token = await getAdminToken();
  if (!token) return false;
  return verifyToken(token);
}
