import type { UploadedAsset } from "../types/layout";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

function parseSvgDimensions(dataUrl: string): { width: number; height: number } | null {
  try {
    const commaIdx = dataUrl.indexOf(",");
    if (commaIdx === -1) return null;
    const header = dataUrl.slice(0, commaIdx);
    const body = dataUrl.slice(commaIdx + 1);
    const text = header.includes(";base64") ? atob(body) : decodeURIComponent(body);
    const viewBoxMatch = text.match(/viewBox\s*=\s*["']\s*[-.\d]+\s+[-.\d]+\s+([.\d]+)\s+([.\d]+)\s*["']/i);
    if (viewBoxMatch) {
      const w = parseFloat(viewBoxMatch[1]);
      const h = parseFloat(viewBoxMatch[2]);
      if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
        return { width: w, height: h };
      }
    }
    const widthMatch = text.match(/<svg[^>]*\swidth\s*=\s*["']([.\d]+)(?:px)?["']/i);
    const heightMatch = text.match(/<svg[^>]*\sheight\s*=\s*["']([.\d]+)(?:px)?["']/i);
    if (widthMatch && heightMatch) {
      const w = parseFloat(widthMatch[1]);
      const h = parseFloat(heightMatch[1]);
      if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
        return { width: w, height: h };
      }
    }
  } catch {
    return null;
  }
  return null;
}

function readFileAsBase64DataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read file contents"));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

function loadImageDimensions(
  dataUrl: string,
  isSvg: boolean
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
        return;
      }
      if (isSvg) {
        const parsed = parseSvgDimensions(dataUrl);
        resolve(parsed ?? { width: 240, height: 80 });
        return;
      }
      reject(new Error("Image dimensions could not be read"));
    };
    img.onerror = () => {
      if (isSvg) {
        const parsed = parseSvgDimensions(dataUrl);
        if (parsed) {
          resolve(parsed);
          return;
        }
      }
      reject(new Error("Unsupported or corrupted image file"));
    };
    img.src = dataUrl;
  });
}

export async function readUploadedAsset(
  file: File,
  kind: "logo" | "image"
): Promise<UploadedAsset> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("File must be under 10 MB");
  }

  const lowerName = file.name.toLowerCase();
  const isSvg = file.type === "image/svg+xml" || lowerName.endsWith(".svg");
  const isPng = file.type === "image/png" || lowerName.endsWith(".png");
  const isImage =
    isSvg ||
    isPng ||
    file.type === "image/jpeg" ||
    file.type === "image/webp" ||
    file.type === "image/gif" ||
    /\.(jpe?g|webp|gif)$/.test(lowerName);

  if (kind === "logo" && !isSvg && !isPng) {
    throw new Error("Logo must be an SVG or PNG file");
  }
  if (kind === "image" && !isImage) {
    throw new Error("Choose a PNG, JPEG, WebP, GIF, or SVG image");
  }

  const dataUrl = await readFileAsBase64DataUrl(file);
  const { width, height } = await loadImageDimensions(dataUrl, isSvg);

  return {
    name: file.name,
    mimeType: file.type || (isSvg ? "image/svg+xml" : "image/png"),
    dataUrl,
    naturalWidth: width,
    naturalHeight: height,
  };
}
