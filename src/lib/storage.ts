import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, open, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "./env";
import { sign } from "./sign";

export interface Storage {
  uploadUrl(key: string, maxBytes: number): Promise<string>;
  downloadUrl(key: string, filename: string): Promise<string>;
  size(key: string): Promise<number | null>;
  head(key: string, bytes: number): Promise<Buffer>;
  read(key: string): Promise<ReadableStream>;
  remove(key: string): Promise<void>;
}

const DOWNLOAD_TTL = 60; // seconds
const UPLOAD_TTL = 60 * 60;
const ROOT = path.resolve(".data/files");

export function localPath(key: string): string {
  const full = path.resolve(ROOT, key);
  if (!full.startsWith(ROOT + path.sep)) throw new Error("Bad storage key");
  return full;
}

export async function localWrite(key: string, body: ReadableStream, maxBytes: number) {
  const file = localPath(key);
  await mkdir(path.dirname(file), { recursive: true });
  let total = 0;
  const limit = new Transform({
    transform(chunk, _enc, done) {
      total += chunk.length;
      done(total > maxBytes ? new Error("File too large") : null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(body as never), limit, createWriteStream(file));
  } catch (e) {
    await rm(file, { force: true });
    throw e;
  }
}

const local: Storage = {
  async uploadUrl(key, maxBytes) {
    const exp = Date.now() + UPLOAD_TTL * 1000;
    const q = new URLSearchParams({ key, exp: String(exp), max: String(maxBytes), sig: sign("upload", key, exp, maxBytes) });
    return `/api/files?${q}`;
  },
  async downloadUrl(key, filename) {
    const exp = Date.now() + DOWNLOAD_TTL * 1000;
    const q = new URLSearchParams({ key, name: filename, exp: String(exp), sig: sign("download", key, filename, exp) });
    return new URL(`/api/files?${q}`, env.appUrl).toString();
  },
  async size(key) {
    return stat(localPath(key)).then((s) => s.size, () => null);
  },
  async head(key, bytes) {
    const handle = await open(localPath(key), "r");
    try {
      const buf = Buffer.alloc(bytes);
      const { bytesRead } = await handle.read(buf, 0, bytes, 0);
      return buf.subarray(0, bytesRead);
    } finally {
      await handle.close();
    }
  },
  async read(key) {
    return Readable.toWeb(createReadStream(localPath(key))) as ReadableStream;
  },
  async remove(key) {
    await rm(localPath(key), { force: true });
  },
};

function s3(): Storage {
  const client = new S3Client({
    endpoint: process.env.S3_ENDPOINT || undefined,
    region: process.env.S3_REGION || "auto",
    credentials: {
      accessKeyId: env.required("S3_ACCESS_KEY_ID"),
      secretAccessKey: env.required("S3_SECRET_ACCESS_KEY"),
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
  const Bucket = env.required("S3_BUCKET");
  const get = async (Key: string, Range?: string) => (await client.send(new GetObjectCommand({ Bucket, Key, Range }))).Body!;
  return {
    // A presigned PUT can't cap the size; the confirm step checks it and deletes oversize objects.
    uploadUrl: (Key) => getSignedUrl(client, new PutObjectCommand({ Bucket, Key }), { expiresIn: UPLOAD_TTL }),
    downloadUrl: (Key, filename) => getSignedUrl(client, new GetObjectCommand({
      Bucket, Key, ResponseContentDisposition: `attachment; filename="${filename}"`,
    }), { expiresIn: DOWNLOAD_TTL }),
    async size(Key) {
      try {
        return (await client.send(new HeadObjectCommand({ Bucket, Key }))).ContentLength ?? null;
      } catch {
        return null;
      }
    },
    async head(Key, bytes) {
      return Buffer.from(await (await get(Key, `bytes=0-${bytes - 1}`)).transformToByteArray());
    },
    async read(Key) {
      return (await get(Key)).transformToWebStream();
    },
    async remove(Key) {
      await client.send(new DeleteObjectCommand({ Bucket, Key }));
    },
  };
}

let remote: Storage | undefined;
export const isLocalStorage = () => process.env.STORAGE_DRIVER !== "s3";
export const storage = (): Storage => (isLocalStorage() ? local : (remote ??= s3()));
