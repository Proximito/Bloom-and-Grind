// Product image uploads (A9). Files are checked by their content, not only by the name or the type the browser sends,
// and saved in public/uploads, which the Docker setup keeps in a volume.
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// Returns the file extension when the bytes really are a JPEG, PNG or WebP image of the declared type, otherwise null.
export function imageExtensionFor(bytes: Uint8Array, declaredType: string): string | null {
  const head = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const png = bytes[0] === 0x89 && head(1, 4) === "PNG";
  const webp = head(0, 4) === "RIFF" && head(8, 12) === "WEBP";

  if (declaredType === "image/jpeg" && jpeg) return ".jpg";
  if (declaredType === "image/png" && png) return ".png";
  if (declaredType === "image/webp" && webp) return ".webp";
  return null;
}

export async function saveImage(bytes: Buffer, ext: string): Promise<string> {
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  const name = `${randomBytes(16).toString("hex")}${ext}`;
  await writeFile(path.join(dir, name), bytes);
  return `/uploads/${name}`;
}

// Removes a file that was uploaded through saveImage. Only paths under /uploads/ are touched.
export async function removeImage(url: string): Promise<void> {
  if (!url.startsWith("/uploads/")) return;
  const name = path.basename(url);
  await unlink(path.join(process.cwd(), "public", "uploads", name)).catch(() => undefined);
}
