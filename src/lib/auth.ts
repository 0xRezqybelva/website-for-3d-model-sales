import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "./env";
import { safeEqual, sign } from "./sign";

const COOKIE = "admin";
const TTL = 8 * 60 * 60 * 1000;

// The password is part of the signature, so changing it ends existing sessions.
const session = (exp: number) => `${exp}.${sign("admin", exp, env.adminPassword)}`;

export async function isAdmin(): Promise<boolean> {
  const value = (await cookies()).get(COOKIE)?.value ?? "";
  const exp = Number(value.split(".")[0]);
  return exp > Date.now() && safeEqual(value, session(exp));
}

export async function requireAdminPage() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function startSession() {
  (await cookies()).set(COOKIE, session(Date.now() + TTL), {
    httpOnly: true,
    sameSite: "strict",
    secure: env.appUrl.protocol === "https:",
    path: "/",
    maxAge: TTL / 1000,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}
