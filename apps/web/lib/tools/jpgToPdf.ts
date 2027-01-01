import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

const supportedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

function imageMimeType(file: File): string | null {
  const mimeType = file.type.toLowerCase();
  if (supportedMimeTypes.has(mimeType)) return mimeType;

  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "jpg" || extension === "jpeg") return "image/jpeg";
  if (extension === "png") return "image/png";
  if (extension === "webp") return "image/webp";
  if (extension === "heic" || extension === "heif") return "image/heic";
  return null;
}

async function rasterize(file: File, mimeType: string): Promise<{ bytes: Uint8Array; mimeType: string }> {
  let source: Blob = file;
  if (mimeType === "image/heic" || mimeType === "image/heif") {
    const convert = (await import("heic2any")).default;
    const converted = await convert({ blob: file, toType: "image/jpeg", quality: 0.95 });
    source = Array.isArray(converted) ? converted[0] : converted;
    mimeType = "image/jpeg";
  }

  if (mimeType !== "image/webp") {
    return { bytes: new Uint8Array(await source.arrayBuffer()), mimeType };
  }

  const bitmap = await createImageBitmap(source);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    bitmap.close();
    throw new Error("Image decoding is unavailable in this browser.");
  }
  context.drawImage(bitmap, 0, 0);
  bitmap.close();

  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  let transparent = false;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] < 255) {
      transparent = true;
      break;
    }
  }
  const outputMimeType = transparent ? "image/png" : "image/jpeg";
  const output = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Image conversion failed.")), outputMimeType, 0.95);
  });
  canvas.width = 0;
  canvas.height = 0;
  return { bytes: new Uint8Array(await output.arrayBuffer()), mimeType: outputMimeType };
}

export async function jpgToPdf(files: File[]): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  const images = [];
  for (const file of files) {
    const mimeType = imageMimeType(file);
    if (!mimeType) throw new Error(`Unsupported image format: ${file.name}`);
    images.push(await rasterize(file, mimeType));
  }
  return engine.jpgToPdf(images);
}
