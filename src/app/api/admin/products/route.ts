import { adminRoute, redirectTo } from "@/lib/http";
import { createProduct } from "@/lib/products";

export const POST = adminRoute(async (req) => redirectTo(`/admin/products/${await createProduct(await req.formData())}`));
