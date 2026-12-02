/**
 * Minimal accounts: email + password (scrypt, per-user salt) and opaque session cookies.
 * No third-party auth provider (free, no new service). The raw session token only lives in the cookie;
 * the database stores its SHA-256. Every data access derives the user from the session — never from input.
 */
import { createHash, randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { getDb } from "./db";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, keylen: number, opts: object) => Promise<Buffer>;
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export const SESSION_COOKIE = "ss_session";
const SESSION_DAYS = 30;

export const credentialsSchema = z.object({
  email: z.email().max(254).transform((e) => e.trim().toLowerCase()),
  password: z.string().min(10, "Use at least 10 characters.").max(200),
});

export interface SessionUser {
  id: string;
  email: string;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64, SCRYPT);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, s, k] = stored.split("$");
  if (alg !== "scrypt" || !s || !k) return false;
  const expected = Buffer.from(k, "base64");
  const key = await scrypt(password, Buffer.from(s, "base64"), expected.length, SCRYPT);
  return key.length === expected.length && timingSafeEqual(key, expected);
}

const sha256 = (t: string) => createHash("sha256").update(t).digest("hex");

export async function createUser(email: string, password: string): Promise<SessionUser> {
  const db = await getDb();
  const existing = await db.query<{ id: string }>("select id from users where email = $1", [email]);
  if (existing.length) throw new AuthError("An account with this email already exists. Log in instead.", 409);
  const id = randomUUID();
  await db.query("insert into users (id, email, password_hash) values ($1, $2, $3)", [id, email, await hashPassword(password)]);
  return { id, email };
}

export async function authenticate(email: string, password: string): Promise<SessionUser> {
  const db = await getDb();
  const rows = await db.query<{ id: string; password_hash: string }>("select id, password_hash from users where email = $1", [email]);
  // Same message whether the email exists or not (no account enumeration).
  const ok = rows[0] ? await verifyPassword(password, rows[0].password_hash) : (await hashPassword(password), false);
  if (!ok || !rows[0]) throw new AuthError("Email or password is incorrect.", 401);
  return { id: rows[0].id, email };
}

export async function createSession(userId: string): Promise<{ token: string; expires: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await (await getDb()).query("insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)", [sha256(token), userId, expires.toISOString()]);
  return { token, expires };
}

export async function destroySession(token: string): Promise<void> {
  await (await getDb()).query("delete from sessions where token_hash = $1", [sha256(token)]);
}

export function readSessionToken(req: Request): string | null {
  const cookie = req.headers.get("cookie") ?? "";
  const m = new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([A-Za-z0-9_-]{20,})`).exec(cookie);
  return m ? m[1]! : null;
}

export async function getSessionUser(req: Request): Promise<SessionUser | null> {
  const token = readSessionToken(req);
  if (!token) return null;
  const rows = await (await getDb()).query<{ id: string; email: string }>(
    "select u.id, u.email from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()",
    [sha256(token)],
  );
  return rows[0] ?? null;
}

export function sessionCookie(token: string, expires: Date): string {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Expires=${expires.toUTCString()}`;
}

export function clearedSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export class AuthError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}
