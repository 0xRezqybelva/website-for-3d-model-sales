// Signed URLs for the local storage driver. With S3/R2 the browser talks to the bucket instead.
import { HttpError, route } from "@/lib/http";
import { safeEqual, sign } from "@/lib/sign";
import { isLocalStorage, localWrite, storage } from "@/lib/storage";

function params(req: Request) {
  if (!isLocalStorage()) throw new HttpError(404, "Not found.");
  const q = new URL(req.url).searchParams;
  const exp = Number(q.get("exp"));
  if (!(exp > Date.now())) throw new HttpError(403, "This link has expired.");
  return { q, exp, key: q.get("key") ?? "", sig: q.get("sig") ?? "" };
}

export const GET = route(async (req) => {
  const { q, exp, key, sig } = params(req);
  const name = q.get("name") ?? "";
  if (!safeEqual(sig, sign("download", key, name, exp))) throw new HttpError(403, "Bad signature.");
  const size = await storage().size(key);
  if (size === null) throw new HttpError(404, "File missing.");
  return new Response(await storage().read(key), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(size),
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
});

export const PUT = route(async (req) => {
  const { q, exp, key, sig } = params(req);
  const max = Number(q.get("max"));
  if (!safeEqual(sig, sign("upload", key, exp, max))) throw new HttpError(403, "Bad signature.");
  if (!req.body) throw new HttpError(400, "Empty upload.");
  await localWrite(key, req.body, max);
  return new Response(null, { status: 204 });
});
