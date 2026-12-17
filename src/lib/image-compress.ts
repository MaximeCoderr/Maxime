const MAX_DIMENSION = 1600;
const TARGET_BYTES = 2_500_000;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That image could not be opened."));
    };
    image.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("The image could not be prepared."));
      },
      "image/webp",
      quality,
    );
  });
}

/**
 * Resizes and re-encodes an image in the browser so uploads stay small and
 * predictable. Falls back to the original file when a browser cannot encode
 * WebP or the input is already small.
 */
export async function compressImage(file: File): Promise<File> {
  const isSupported = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type);
  if (!isSupported) {
    throw new Error("Use a JPEG, PNG, WebP, or GIF image.");
  }
  if (file.size <= 700_000 && file.type !== "image/gif") {
    return file;
  }

  const image = await loadImage(file);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(image.width, image.height));
  let width = Math.max(1, Math.round(image.width * scale));
  let height = Math.max(1, Math.round(image.height * scale));
  let quality = 0.84;
  let blob: Blob | null = null;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot process images.");

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);
    blob = await canvasToBlob(canvas, quality);

    if (blob.size <= TARGET_BYTES) break;
    quality = Math.max(0.55, quality - 0.1);
    width = Math.max(1, Math.round(width * 0.82));
    height = Math.max(1, Math.round(height * 0.82));
  }

  if (!blob) throw new Error("The image could not be prepared.");
  const filename = file.name.replace(/\.[^.]+$/, "") || "image";
  return new File([blob], `${filename}.webp`, { type: "image/webp", lastModified: Date.now() });
}
