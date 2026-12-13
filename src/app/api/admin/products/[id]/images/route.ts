// POST /api/admin/products/[id]/images — uploads a product photo (A9). Admins only. JPEG, PNG or WebP, up to 2 MB.
import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { imageExtensionFor, MAX_IMAGE_BYTES, saveImage } from "@/lib/uploads";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (user?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid product" }, { status: 400 });

  const product = await prisma.product.findUnique({ where: { id }, select: { name: true } });
  if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Choose an image to upload" }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Choose an image to upload" }, { status: 400 });
  }
  if (file.size > MAX_IMAGE_BYTES) return NextResponse.json({ error: "The image must be 2 MB or smaller" }, { status: 413 });

  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = imageExtensionFor(bytes, file.type);
  if (!ext) return NextResponse.json({ error: "Upload a JPEG, PNG or WebP image" }, { status: 415 });

  const url = await saveImage(bytes, ext);
  const count = await prisma.productImage.count({ where: { productId: id } });
  const image = await prisma.productImage.create({
    data: { productId: id, url, alt: product.name, position: count },
  });
  return NextResponse.json({ id: image.id, url }, { status: 201 });
}
