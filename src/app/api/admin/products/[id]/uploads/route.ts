import { adminRoute } from "@/lib/http";
import { beginUpload, finishUpload } from "@/lib/uploads";

type Ctx = { params: Promise<{ id: string }> };

// POST: get a signed upload URL. PUT: confirm the upload.
export const POST = adminRoute<Ctx>(async (req, { params }) => {
  const { kind, filename } = await req.json();
  return Response.json(await beginUpload((await params).id, String(kind), String(filename)));
});

export const PUT = adminRoute<Ctx>(async (req, { params }) => {
  const { key, filename } = await req.json();
  await finishUpload((await params).id, String(key), String(filename));
  return new Response(null, { status: 204 });
});
