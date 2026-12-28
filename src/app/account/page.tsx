import Link from "next/link";
import { redirect } from "next/navigation";
import { purchasesFor } from "@/lib/orders";
import { formatPrice } from "@/lib/products";
import { getCurrentUser } from "@/lib/user-auth";

export const metadata = { title: "Your purchases · 3D Model Store" };

export default async function Account() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");
  const purchases = await purchasesFor(user.id);
  return (
    <div className="stack narrow">
      <h1>Your purchases</h1>
      <p className="muted">Signed in as {user.email}</p>
      {!purchases.length ? (
        <div className="empty stack">
          <p>You haven't bought any models yet.</p>
          <p className="center"><Link className="text-link" href="/products">Browse models</Link></p>
        </div>
      ) : (
        <ul className="list">
          {purchases.map((p) => {
            const info = (
              <>
                <strong>{p.title}</strong>
                <span className="muted">
                  {formatPrice(p.amount_cents)} · {new Date(p.created_at).toLocaleDateString("en-US", { dateStyle: "medium" })}
                  {p.status === "refunded" ? " · Refunded" : " · View downloads"}
                </span>
              </>
            );
            return (
              <li key={p.id}>
                {p.status === "refunded" ? <div className="list-link">{info}</div> : <Link className="list-link" href={p.href}>{info}</Link>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
