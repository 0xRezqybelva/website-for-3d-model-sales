import { randomUUID } from "node:crypto";
import { Webhook } from "standardwebhooks";
import { env } from "./env";
import { orderPath } from "./orders";
import type { Product } from "./products";
import { sign } from "./sign";

export function provider(): "mock" | "polar" {
  if (process.env.PAYMENTS_PROVIDER === "polar") return "polar";
  // The mock gives files away, so it must never run on a public address.
  if (!["localhost", "127.0.0.1"].includes(env.appUrl.hostname)) {
    throw new Error("PAYMENTS_PROVIDER=mock only works on localhost. Use polar.");
  }
  return "mock";
}

export async function checkoutUrl(product: Product, orderId: string, email: string): Promise<string> {
  if (provider() === "mock") {
    return new URL(`/mock-checkout?order=${orderId}`, env.appUrl).toString();
  }
  const api = process.env.POLAR_SERVER === "production" ? "https://api.polar.sh" : "https://sandbox-api.polar.sh";
  const productId = env.required("POLAR_PRODUCT_ID");
  const res = await fetch(`${api}/v1/checkouts/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.required("POLAR_ACCESS_TOKEN")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      products: [productId],
      prices: { [productId]: [{ amount_type: "fixed", price_amount: product.price_cents, price_currency: "usd" }] },
      currency: "usd",
      customer_email: email,
      allow_discount_codes: false,
      metadata: { order_id: orderId, product_title: product.title.slice(0, 500) },
      success_url: new URL(orderPath(orderId), env.appUrl).toString(),
    }),
  });
  if (!res.ok) throw new Error(`Polar checkout failed (${res.status}): ${await res.text()}`);
  return ((await res.json()) as { url: string }).url;
}

const mockWebhook = () => new Webhook(Buffer.from(sign("mock-webhook")).toString("base64"));

/** Throws unless the signature is valid and recent. */
export function verifyWebhook(from: "mock" | "polar", body: string, headers: Headers) {
  const wh = from === "polar" ? new Webhook(env.required("POLAR_WEBHOOK_SECRET")) : mockWebhook();
  return wh.verify(body, Object.fromEntries(headers)) as Parameters<typeof import("./orders").applyPaymentEvent>[0];
}

/** Local stand-in for the provider: delivers a signed order.paid webhook over HTTP. */
export async function sendMockPayment(orderId: string) {
  const id = `msg_${randomUUID()}`;
  const now = new Date();
  const body = JSON.stringify({ type: "order.paid", data: { id: `mock_${orderId}`, metadata: { order_id: orderId } } });
  const res = await fetch(new URL("/api/webhooks/mock", env.appUrl), {
    method: "POST",
    body,
    headers: {
      "webhook-id": id,
      "webhook-timestamp": String(Math.floor(now.getTime() / 1000)),
      "webhook-signature": mockWebhook().sign(id, now, body),
    },
  });
  if (!res.ok) throw new Error(`Mock webhook failed (${res.status})`);
}
