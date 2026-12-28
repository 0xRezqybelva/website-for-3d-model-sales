// Public files only: preview models and images. Downloadable originals are never served here.
import path from "node:path";
import { isAdmin } from "@/lib/auth";
import { HttpError, route } from "@/lib/http";
import { getFile, getProduct } from "@/lib/products";
import { storage } from "@/lib/storage";

const TYPES: Record<string, string> = {
  ".glb": "model/gltf-binary", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
};

export const GET = route<{ params: Promise<{ fileId: string }> }>(async (_req, { params }) => {
  const file = await getFile((await params).fileId);
  if (!file || file.kind === "download") throw new HttpError(404, "Not found.");
  const product = await getProduct(file.product_id);
  if (!product?.published && !(await isAdmin())) throw new HttpError(404, "Not found.");
  return new Response(await storage().read(file.storage_key), {
    headers: { "Content-Type": TYPES[path.extname(file.storage_key)], "Cache-Control": "private, max-age=300" },
  });
});
