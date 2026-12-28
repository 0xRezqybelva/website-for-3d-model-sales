import Link from "next/link";
import { safeNext } from "@/components/safe-next";

const ERRORS: Record<string, string> = {
  invalid: "That email and password don't match. Check both and try again.",
  exists: "An account with this email already exists. Log in instead.",
  weak: "Use a password with at least 8 characters.",
  rate: "Too many attempts. Wait a few minutes, then try again.",
};

export default function AuthForm({ mode, error, next }: { mode: "login" | "signup"; error?: string; next: string }) {
  const signup = mode === "signup";
  const message = error ? ERRORS[error] ?? "Something went wrong. Try again." : "";
  const other = `${signup ? "/login" : "/signup"}?next=${encodeURIComponent(safeNext(next))}`;
  return (
    <div className="stack auth">
      <form action={`/api/auth/${mode}`} method="post" className="card" aria-labelledby="auth-title">
        <h1 id="auth-title">{signup ? "Create account" : "Log in"}</h1>
        {message && <p id="auth-error" className="notice error" role="alert">{message}</p>}
        <input type="hidden" name="next" value={safeNext(next)} />
        <label>
          Email
          <input type="email" name="email" required autoComplete="email" autoCapitalize="none" spellCheck={false}
            autoFocus={!!message} aria-describedby={message ? "auth-error" : undefined} />
        </label>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" name="password" required minLength={signup ? 8 : undefined}
            autoComplete={signup ? "new-password" : "current-password"}
            aria-describedby={signup ? "password-hint" : undefined} />
          {signup && <span id="password-hint" className="muted">At least 8 characters.</span>}
        </div>
        <button className="block">{signup ? "Create account" : "Log in"}</button>
      </form>
      <p className="center">
        {signup ? "Already have an account? " : "New here? "}
        <Link href={other}>{signup ? "Log in" : "Create an account"}</Link>
      </p>
    </div>
  );
}
