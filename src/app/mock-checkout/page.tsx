import { notFound, redirect } from "next/navigation";
import { orderForUser } from "@/lib/orders";
import { provider } from "@/lib/payments";
import { formatPrice } from "@/lib/products";
import { getCurrentUser } from "@/lib/user-auth";

export const dynamic = "force-dynamic";

export default async function MockCheckout({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order: id = "" } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/mock-checkout?order=${id}`)}`);
  const order = provider() === "mock" ? await orderForUser(String(id), user.id) : undefined;
  if (!order) notFound();
  return (
    <form action="/api/mock-checkout" method="post" className="card auth">
      <h1>Test checkout</h1>
      <p>Local stand-in for the payment provider. No money moves.</p>
      <input type="hidden" name="order" value={order.id} />
      <button className="block">Pay {formatPrice(order.amount_cents)} (test)</button>
    </form>
  );
}
