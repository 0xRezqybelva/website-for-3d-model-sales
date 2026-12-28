import { adminRoute, HttpError, redirectTo } from "@/lib/http";
import { getFile } from "@/lib/products";
import { removeFile } from "@/lib/uploads";

export const POST = adminRoute<{ params: Promise<{ fileId: string }> }>(async (_req, { params }) => {
  const file = await getFile((await params).fileId);
  if (!file) throw new HttpError(404, "File not found.");
  await removeFile(file.id, file.storage_key);
  return redirectTo(`/admin/products/${file.product_id}`);
});
