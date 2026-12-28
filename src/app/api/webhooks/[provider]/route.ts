import { HttpError, route } from "@/lib/http";
import { applyPaymentEvent } from "@/lib/orders";
import { provider, verifyWebhook } from "@/lib/payments";

export const POST = route<{ params: Promise<{ provider: string }> }>(async (req, { params }) => {
  const active = provider();
  if ((await params).provider !== active) throw new HttpError(404, "Not found.");
  const body = await req.text();
  let event;
  try {
    event = verifyWebhook(active, body, req.headers);
  } catch {
    throw new HttpError(403, "Bad signature.");
  }
  await applyPaymentEvent(event);
  return new Response(null, { status: 202 });
});
