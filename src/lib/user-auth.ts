// Buyer accounts. The single admin login is separate (auth.ts).
import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { query } from "./db";
import { env } from "./env";

export type User = { id: string; email: string };

const COOKIE = "session";
const TTL = 30 * 24 * 60 * 60 * 1000;
export const PASSWORD_MIN = 8;
const PASSWORD_MAX = 200;

const derive = (password: string, salt: Buffer) => new Promise<Buffer>((resolve, reject) =>
  scrypt(password, salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, key) => (e ? reject(e) : resolve(key))));

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64url")}.${(await derive(password, salt)).toString("base64url")}`;
}

async function passwordMatches(password: string, stored: string) {
  const [salt, hash] = stored.split(".").map((s) => Buffer.from(s, "base64url"));
  return timingSafeEqual(await derive(password, salt), hash);
}

const normalise = (email: string) => email.trim().toLowerCase();
const validEmail = (email: string) => email.length <= 254 && z.email().safeParse(email).success;

export async function signUp(rawEmail: string, password: string): Promise<User | "invalid" | "weak" | "exists"> {
  const email = normalise(rawEmail);
  if (!validEmail(email) || password.length > PASSWORD_MAX) return "invalid";
  if (password.length < PASSWORD_MIN) return "weak";
  const id = randomUUID();
  const rows = await query("insert into users (id, email, password_hash) values ($1,$2,$3) on conflict (email) do nothing returning id",
    [id, email, await hashPassword(password)]);
  return rows.length ? { id, email } : "exists";
}

// Compared against when the account doesn't exist, so response time doesn't reveal which emails do.
let decoy: Promise<string> | undefined;

export async function verifyLogin(rawEmail: string, password: string): Promise<User | null> {
  if (password.length > PASSWORD_MAX) return null;
  const [user] = await query<User & { password_hash: string }>("select id, email, password_hash from users where email=$1", [normalise(rawEmail)]);
  const ok = await passwordMatches(password, user?.password_hash ?? (await (decoy ??= hashPassword(randomUUID()))));
  return user && ok ? { id: user.id, email: user.email } : null;
}

// Only a digest of the session token is stored, so a leaked database holds no usable cookies.
const digest = (token: string) => createHash("sha256").update(token).digest("base64url");

export async function startUserSession(userId: string) {
  const jar = await cookies();
  await endUserSession();
  const token = randomBytes(32).toString("base64url");
  await query("delete from sessions where expires_at < now()");
  await query("insert into sessions (token_hash, user_id, expires_at) values ($1,$2,$3)",
    [digest(token), userId, new Date(Date.now() + TTL).toISOString()]);
  jar.set(COOKIE, token, {
    httpOnly: true,
    // Lax, not Strict: the buyer must still be logged in when the payment provider redirects back.
    sameSite: "lax",
    secure: env.appUrl.protocol === "https:",
    path: "/",
    maxAge: TTL / 1000,
  });
}

export async function endUserSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return;
  await query("delete from sessions where token_hash=$1", [digest(token)]);
  jar.delete(COOKIE);
}

export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [user] = await query<User>(
    "select u.id, u.email from sessions s join users u on u.id = s.user_id where s.token_hash=$1 and s.expires_at > now()",
    [digest(token)]);
  return user ?? null;
}
