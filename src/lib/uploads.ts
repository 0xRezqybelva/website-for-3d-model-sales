import { randomUUID } from "node:crypto";
import path from "node:path";
import { query } from "./db";
import { HttpError } from "./http";
import { getProduct, listFiles, RULES, type Kind } from "./products";
import { storage } from "./storage";

const cleanName = (name: string) => name.replace(/[^\w.\- ]+/g, "_").slice(-120);

function check(kind: string, filename: string) {
  if (!Object.hasOwn(RULES, kind)) throw new HttpError(400, "Unknown file kind.");
  const rule = RULES[kind as Kind];
  const ext = path.extname(filename).toLowerCase();
  if (!rule.extensions.includes(ext)) throw new HttpError(400, `Allowed here: ${rule.extensions.join(", ")}`);
  return { kind: kind as Kind, ext, rule };
}

export async function beginUpload(productId: string, kindName: string, filename: string) {
  if (!(await getProduct(productId))) throw new HttpError(404, "Product not found.");
  const { kind, ext, rule } = check(kindName, filename);
  const key = `${productId}/${kind}/${randomUUID()}${ext}`;
  return { key, url: await storage().uploadUrl(key, rule.maxBytes) };
}

function looksRight(kind: Kind, b: Buffer) {
  if (kind === "preview") return b.subarray(0, 4).toString() === "glTF";
  if (kind === "image") {
    return b.subarray(1, 4).toString() === "PNG" || (b[0] === 0xff && b[1] === 0xd8) || b.subarray(8, 12).toString() === "WEBP";
  }
  return true;
}

export async function finishUpload(productId: string, key: string, filename: string) {
  if (!(await getProduct(productId))) throw new HttpError(404, "Product not found.");
  const [owner, kindName, file, ...rest] = key.split("/");
  if (owner !== productId || !file || rest.length || !/^[0-9a-f-]{36}\.[a-z]+$/.test(file)) {
    throw new HttpError(400, "Bad upload key.");
  }
  const { kind, rule } = check(kindName, file);
  const size = await storage().size(key);
  if (size === null) throw new HttpError(400, "Upload not found.");
  if (size === 0 || size > rule.maxBytes || !looksRight(kind, await storage().head(key, 12))) {
    await storage().remove(key);
    throw new HttpError(400, "The file is empty, too large, or not the type its name says.");
  }
  const old = kind === "preview" ? (await listFiles(productId)).filter((f) => f.kind === "preview") : [];
  await query("insert into product_files (id, product_id, kind, storage_key, filename, size) values ($1,$2,$3,$4,$5,$6)",
    [randomUUID(), productId, kind, key, cleanName(filename), size]);
  for (const f of old) await removeFile(f.id, f.storage_key);
}

export async function removeFile(id: string, key: string) {
  await query("delete from product_files where id=$1", [id]);
  await storage().remove(key);
}
