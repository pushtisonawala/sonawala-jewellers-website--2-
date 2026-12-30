import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { db } from "../db";
import { env, has } from "../env";
import { AppError } from "../errors";

const DIR = path.join(process.cwd(), "storage", "uploads");
const MAX_BYTES = 10 * 1024 * 1024;

/** Decodes and re-encodes every upload, so only real image pixels are ever stored or served. */
export async function saveImage(file: File) {
  if (file.size > MAX_BYTES) throw new AppError("FILE_TOO_LARGE", "Images can be up to 10 MB.", 413);
  let data: Buffer;
  try {
    const img = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000, failOn: "error" });
    const { format } = await img.metadata();
    if (!format || !["jpeg", "png", "webp", "heif"].includes(format)) throw new Error("format");
    data = await img.rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 88 }).toBuffer();
  } catch {
    throw new AppError("NOT_AN_IMAGE", "Please upload a JPEG, PNG or WebP image.", 415);
  }
  const name = `${randomUUID()}.webp`;
  if (has.s3()) {
    const e = env();
    const s3 = new S3Client({ region: e.S3_REGION, endpoint: e.S3_ENDPOINT || undefined, forcePathStyle: Boolean(e.S3_ENDPOINT), credentials: { accessKeyId: e.S3_ACCESS_KEY_ID, secretAccessKey: e.S3_SECRET_ACCESS_KEY } });
    await s3.send(new PutObjectCommand({ Bucket: e.S3_BUCKET, Key: `products/${name}`, Body: data, ContentType: "image/webp", CacheControl: "public, max-age=31536000, immutable" }));
    return `${e.S3_PUBLIC_URL.replace(/\/$/, "")}/products/${name}`;
  }
  if (env().IMAGE_STORE === "database") {
    await db.storedImage.create({ data: { name, data: new Uint8Array(data) } });
    return `/uploads/${name}`;
  }
  await mkdir(DIR, { recursive: true });
  await writeFile(path.join(DIR, name), data);
  return `/uploads/${name}`;
}
export async function readLocalImage(name: string) {
  if (!/^[0-9a-f-]{36}\.webp$/.test(name)) return null;
  if (env().IMAGE_STORE === "database") return (await db.storedImage.findUnique({ where: { name } }))?.data ?? null;
  return readFile(path.join(DIR, name)).catch(() => null);
}
