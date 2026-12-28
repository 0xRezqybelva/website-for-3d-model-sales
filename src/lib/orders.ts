import { randomUUID } from "node:crypto";
import { query } from "./db";
import { env } from "./env";
import { isUuid, type Product } from "./products";
import type { User } from "./user-auth";

export type Order = { id: string; product_id: string; status: "pending" | "paid" | "refunded"; amount_cents: number; email: string | null };
export type Purchase = {
  id: string; status: Order["status"]; title: string; amount_cents: number; created_at: Date; href: string;
};

export const orderPath = (orderId: string) => `/orders/${orderId}`;

export async function createOrder(product: Product, user: User): Promise<string> {
  const id = randomUUID();
  await query("insert into orders (id, product_id, amount_cents, user_id, email) values ($1,$2,$3,$4,$5)",
    [id, product.id, product.price_cents, user.id, user.email]);
  return id;
}

/** Returns the order only to the account that placed it. */
export async function orderForUser(id: string, userId: string) {
  if (!isUuid(id)) return undefined;
  return (await query<Order>("select * from orders where id=$1 and user_id=$2", [id, userId]))[0];
}

/** Paid and refunded orders. Archived products stay listed, so buyers keep what they paid for. */
export async function purchasesFor(userId: string): Promise<Purchase[]> {
  const rows = await query<Omit<Purchase, "href">>(
    `select o.id, o.status, p.title, o.amount_cents, o.created_at
     from orders o join products p on p.id = o.product_id
     where o.user_id=$1 and o.status <> 'pending' order by o.created_at desc`, [userId]);
  return rows.map((row) => ({ ...row, href: orderPath(row.id) }));
}

type PaymentEvent = {
  type: string;
  data: { id?: string; status?: string; metadata?: { order_id?: unknown }; customer?: { email?: string | null } };
};

/** Call only with events whose signature was verified. Safe to run more than once. */
export async function applyPaymentEvent({ type, data }: PaymentEvent) {
  const id = data?.metadata?.order_id;
  if (typeof id !== "string" || !isUuid(id)) return;
  if (type === "order.paid") {
    await query("update orders set status='paid', paid_at=now(), provider_order_id=$2, email=coalesce(email, $3) where id=$1 and status='pending'",
      [id, data.id ?? null, data.customer?.email ?? null]);
  } else if (type === "order.refunded" && data.status === "refunded") {
    // partial refunds keep access
    await query("update orders set status='refunded' where id=$1", [id]);
  }
}

/** Counts a download atomically. False once the limit is used up. */
export async function takeDownload(orderId: string, fileId: string, ip: string | null) {
  const rows = await query(
    `insert into download_counts (order_id, file_id, count) values ($1,$2,1)
     on conflict (order_id, file_id) do update set count = download_counts.count + 1 where download_counts.count < $3
     returning count`, [orderId, fileId, env.downloadLimit]);
  if (!rows.length) return false;
  await query("insert into download_log (order_id, file_id, ip) values ($1,$2,$3)", [orderId, fileId, ip]);
  return true;
}
