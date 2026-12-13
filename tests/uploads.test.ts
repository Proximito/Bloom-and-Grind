import { describe, expect, it } from "vitest";
import { imageExtensionFor } from "@/lib/uploads";

const jpeg = [0xff, 0xd8, 0xff, 0xe0, 0, 0x10];
const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const webp = [...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from("WEBP")];

describe("product photo uploads (A9)", () => {
  it("accepts a file whose content matches its declared type", () => {
    expect(imageExtensionFor(Uint8Array.from(jpeg), "image/jpeg")).toBe(".jpg");
    expect(imageExtensionFor(Uint8Array.from(png), "image/png")).toBe(".png");
    expect(imageExtensionFor(Uint8Array.from(webp), "image/webp")).toBe(".webp");
  });

  it("rejects a file that is renamed or declared as another type", () => {
    expect(imageExtensionFor(Uint8Array.from(png), "image/jpeg")).toBeNull();
    expect(imageExtensionFor(Uint8Array.from([0x3c, 0x73, 0x63, 0x72]), "image/png")).toBeNull();
  });
});
