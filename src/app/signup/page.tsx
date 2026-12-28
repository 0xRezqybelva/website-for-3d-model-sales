import { redirect } from "next/navigation";
import AuthForm from "@/components/AuthForm";
import { safeNext } from "@/components/safe-next";
import { getCurrentUser } from "@/lib/user-auth";

export const metadata = { title: "Create account · 3D Model Store" };

export default async function Signup({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  const path = safeNext(next);
  if (await getCurrentUser()) redirect(path);
  return <AuthForm mode="signup" error={error} next={path} />;
}
