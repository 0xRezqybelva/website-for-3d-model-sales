import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { env } from "@/lib/env";
import { orderForUser } from "@/lib/orders";
import { listFiles } from "@/lib/products";
import { getCurrentUser } from "@/lib/user-auth";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

type Props = { params: Promise<{ id: string }> };

export default async function OrderPage({ params }: Props) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/orders/${id}`)}`);
  const order = await orderForUser(id, user.id);
  if (!order) notFound();
  if (order.status === "refunded") return <p className="notice narrow">This order was refunded, so its downloads are closed.</p>;
  if (order.status === "pending") {
    return (
      <div className="stack narrow">
        <meta httpEquiv="refresh" content="5" />
        <h1>Waiting for payment confirmation</h1>
        <p className="notice" role="status">This page refreshes by itself. Keep it open.</p>
      </div>
    );
  }
  const files = (await listFiles(order.product_id)).filter((f) => f.kind === "download");
  return (
    <div className="stack narrow">
      <Link className="back" href="/account">← Your purchases</Link>
      <h1>Your downloads</h1>
      <p className="notice">These files stay in your account, so you can come back after logging in.</p>
      <ul className="list">
        {files.map((f) => (
          <li key={f.id}>
            <a className="list-link" href={`/api/downloads/${order.id}/${f.id}`}>
              <span>{f.filename}</span>
              <span className="muted" aria-hidden="true">Download</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="muted">Each file can be downloaded {env.downloadLimit} times.</p>
    </div>
  );
}
