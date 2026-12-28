import { HttpError, redirectTo, route } from "@/lib/http";
import { orderForUser, takeDownload } from "@/lib/orders";
import { getFile } from "@/lib/products";
import { storage } from "@/lib/storage";
import { getCurrentUser } from "@/lib/user-auth";

export const GET = route<{ params: Promise<{ orderId: string; fileId: string }> }>(async (req, { params }) => {
  const { orderId, fileId } = await params;
  const user = await getCurrentUser();
  if (!user) return redirectTo(`/login?${new URLSearchParams({ next: `/orders/${orderId}` })}`);
  const order = await orderForUser(orderId, user.id);
  if (!order) throw new HttpError(404, "Order not found.");
  if (order.status !== "paid") throw new HttpError(402, "This order is not paid.");
  const file = await getFile(fileId);
  if (!file || file.kind !== "download" || file.product_id !== order.product_id) throw new HttpError(404, "File not found.");
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? null;
  if (!(await takeDownload(order.id, file.id, ip))) throw new HttpError(429, "Download limit reached. Contact the seller.");
  return new Response(null, {
    status: 303,
    headers: { Location: await storage().downloadUrl(file.storage_key, file.filename), "Cache-Control": "no-store" },
  });
});
