import { assertSameOrigin, HttpError, redirectTo, route } from "@/lib/http";
import { createOrder } from "@/lib/orders";
import { checkoutUrl } from "@/lib/payments";
import { onSaleById } from "@/lib/products";
import { getCurrentUser } from "@/lib/user-auth";

export const POST = route(async (req) => {
  assertSameOrigin(req);
  const product = await onSaleById(String((await req.formData()).get("productId")));
  if (!product) throw new HttpError(404, "This model is not on sale.");
  const user = await getCurrentUser();
  if (!user) return redirectTo(`/login?${new URLSearchParams({ next: `/products/${product.slug}` })}`);
  // price comes from the database, never from the browser
  return redirectTo(await checkoutUrl(product, await createOrder(product, user), user.email));
});
