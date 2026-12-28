import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { safeNext } from "@/components/safe-next";
import { getCurrentUser } from "@/lib/user-auth";

export const metadata = { title: "Log in · 3D Model Store" };

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  const path = safeNext(next);
  if (await getCurrentUser()) redirect(path);
  return <AuthForm mode="login" error={error} next={path} />;
}
