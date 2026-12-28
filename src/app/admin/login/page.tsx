export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <form action="/api/admin/login" method="post" className="card auth">
      <h1>Admin login</h1>
      {error && <p className="notice error" role="alert">{error === "locked" ? "Too many attempts. Wait 15 minutes." : "Wrong password."}</p>}
      <label>Password<input type="password" name="password" required autoComplete="current-password" /></label>
      <button className="block">Log in</button>
    </form>
  );
}
