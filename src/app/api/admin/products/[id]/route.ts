import { adminRoute, HttpError, redirectTo } from "@/lib/http";
import { getProduct, updateProduct } from "@/lib/products";

export const POST = adminRoute<{ params: Promise<{ id: string }> }>(async (req, { params }) => {
  const { id } = await params;
  if (!(await getProduct(id))) throw new HttpError(404, "Product not found.");
  await updateProduct(id, await req.formData());
  return redirectTo(`/admin/products/${id}?saved=1`);
});
