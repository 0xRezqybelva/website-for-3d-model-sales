import { assertSameOrigin, HttpError, redirectTo, route } from "@/lib/http";
import { orderForUser, orderPath } from "@/lib/orders";
import { provider, sendMockPayment } from "@/lib/payments";
import { getCurrentUser } from "@/lib/user-auth";

export const POST = route(async (req) => {
  if (provider() !== "mock") throw new HttpError(404, "Not found.");
  assertSameOrigin(req);
  const form = await req.formData();
  const user = await getCurrentUser();
  const order = user && (await orderForUser(String(form.get("order")), user.id));
  if (!order) throw new HttpError(404, "Order not found.");
  await sendMockPayment(order.id);
  return redirectTo(orderPath(order.id));
});
