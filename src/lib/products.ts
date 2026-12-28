import { randomUUID } from "node:crypto";
import { z } from "zod";
import { query } from "./db";
import { HttpError } from "./http";
import { storage } from "./storage";

export type Kind = "preview" | "image" | "download";
export type Product = {
  id: string; slug: string; title: string; description: string;
  price_cents: number; published: boolean; archived: boolean;
};
export type ProductFile = { id: string; product_id: string; kind: Kind; storage_key: string; filename: string; size: string | number };

const MB = 1024 * 1024;
export const RULES: Record<Kind, { extensions: string[]; maxBytes: number }> = {
  // The preview is public, so it is capped to keep full-quality models out of it.
  preview: { extensions: [".glb"], maxBytes: 20 * MB },
  image: { extensions: [".png", ".jpg", ".jpeg", ".webp"], maxBytes: 10 * MB },
  download: { extensions: [".blend", ".fbx", ".obj", ".mtl", ".zip"], maxBytes: 2048 * MB },
};

export const isUuid = (s: string) => z.uuid().safeParse(s).success;
export const formatPrice = (cents: number) => `US$${(cents / 100).toFixed(2)}`;

const input = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(5000),
  price: z.string().trim().regex(/^\d{1,5}(\.\d{1,2})?$/, "Price must look like 12.50"),
  published: z.boolean(),
});

function parse(form: FormData) {
  const r = input.safeParse({
    title: form.get("title"), description: form.get("description") ?? "",
    price: form.get("price"), published: form.get("published") === "on",
  });
  if (!r.success) throw new HttpError(400, r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  const price_cents = Math.round(Number(r.data.price) * 100);
  if (price_cents < 100) throw new HttpError(400, "Price must be at least US$1.00.");
  return { ...r.data, price_cents };
}

export async function createProduct(form: FormData): Promise<string> {
  const p = parse(form);
  const id = randomUUID();
  const base = p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "model";
  await query("insert into products (id, slug, title, description, price_cents, published) values ($1,$2,$3,$4,$5,$6)",
    [id, `${base}-${id.slice(0, 8)}`, p.title, p.description, p.price_cents, p.published]);
  return id;
}

export async function updateProduct(id: string, form: FormData) {
  const p = parse(form);
  await query("update products set title=$2, description=$3, price_cents=$4, published=$5 where id=$1 and not archived",
    [id, p.title, p.description, p.price_cents, p.published]);
}

/** Products that were bought are archived, so buyers keep their downloads. Others are removed for good. */
export async function deleteProduct(id: string) {
  const sold = await query("select 1 from orders where product_id=$1 and status <> 'pending' limit 1", [id]);
  if (sold.length) {
    await query("update products set archived=true, published=false where id=$1", [id]);
    return;
  }
  const files = await listFiles(id);
  await query("delete from orders where product_id=$1", [id]);
  await query("delete from products where id=$1", [id]);
  await Promise.all(files.map((f) => storage().remove(f.storage_key)));
}

export async function getProduct(id: string) {
  if (!isUuid(id)) return undefined;
  return (await query<Product>("select * from products where id=$1 and not archived", [id]))[0];
}

export const allProducts = () => query<Product>("select * from products where not archived order by created_at desc");

/** A product is on sale only when published and it has something to download. */
const ON_SALE = `p.published and not p.archived and exists
  (select 1 from product_files f where f.product_id = p.id and f.kind = 'download')`;

export const catalogue = () => query<Product & { image_id: string | null }>(
  `select p.*, (select id from product_files f where f.product_id=p.id and f.kind='image' order by created_at limit 1) as image_id
   from products p where ${ON_SALE} order by p.created_at desc`);

export async function onSaleBySlug(slug: string) {
  return (await query<Product>(`select p.* from products p where p.slug=$1 and ${ON_SALE}`, [slug]))[0];
}

export async function onSaleById(id: string) {
  if (!isUuid(id)) return undefined;
  return (await query<Product>(`select p.* from products p where p.id=$1 and ${ON_SALE}`, [id]))[0];
}

export const listFiles = (productId: string) =>
  query<ProductFile>("select * from product_files where product_id=$1 order by created_at", [productId]);

export async function getFile(id: string) {
  if (!isUuid(id)) return undefined;
  return (await query<ProductFile>("select * from product_files where id=$1", [id]))[0];
}
