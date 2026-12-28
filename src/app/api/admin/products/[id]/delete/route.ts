import { adminRoute, HttpError, redirectTo } from "@/lib/http";
import { deleteProduct, getProduct } from "@/lib/products";

export const POST = adminRoute<{ params: Promise<{ id: string }> }>(async (_req, { params }) => {
  const { id } = await params;
  if (!(await getProduct(id))) throw new HttpError(404, "Product not found.");
  await deleteProduct(id);
  return redirectTo("/admin");
});
