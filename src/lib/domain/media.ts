export const MAX_SINGLE_IMAGE_BYTES = 160_000;
export const MAX_SINGLE_IMAGE_DATA_URL = 220_000;

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

export function validateCompressedImageDataUrl(dataUrl: string): {
  ok: boolean;
  bytes: number;
  error?: string;
} {
  const trimmed = dataUrl.trim();
  if (!trimmed.startsWith("data:image/")) {
    return {
      ok: false,
      bytes: 0,
      error: "Định dạng ảnh không hợp lệ.",
    };
  }
  const bytes = estimateDataUrlBytes(trimmed);
  if (
    bytes > MAX_SINGLE_IMAGE_BYTES ||
    trimmed.length > MAX_SINGLE_IMAGE_DATA_URL
  ) {
    return {
      ok: false,
      bytes,
      error: "Ảnh sau khi nén vẫn vượt giới hạn 160 KB. Vui lòng chọn ảnh nhỏ hơn.",
    };
  }
  return { ok: true, bytes };
}

function renderScaledDataUrl(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): string {
  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Không khởi tạo được bộ nén ảnh trên trình duyệt.");
  }
  ctx.drawImage(img, 0, 0, width, height);

  const webp = canvas.toDataURL("image/webp", quality);
  if (webp.startsWith("data:image/webp")) {
    return webp;
  }
  return canvas.toDataURL("image/jpeg", quality);
}

/**
 * Adaptively compresses a browser File so every image stays under 160 KB binary / 220 KB data URL.
 */
export function compressImageFileToDataUrl(
  file: File,
  initialDimension = 720
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không thể đọc tệp ảnh."));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Tệp ảnh không hợp lệ."));
      img.onload = () => {
        try {
          const attempts: Array<[number, number]> = [
            [initialDimension, 0.82],
            [Math.min(initialDimension, 680), 0.72],
            [Math.min(initialDimension, 600), 0.6],
            [Math.min(initialDimension, 520), 0.48],
          ];
          for (const [dim, q] of attempts) {
            const candidate = renderScaledDataUrl(img, dim, q);
            if (validateCompressedImageDataUrl(candidate).ok) {
              resolve(candidate);
              return;
            }
          }
          reject(
            new Error(
              "Ảnh có độ chi tiết quá lớn nên vẫn vượt 160 KB sau khi nén. Hãy chọn ảnh khác."
            )
          );
        } catch (err) {
          reject(
            err instanceof Error
              ? err
              : new Error("Không thể xử lý ảnh lúc này.")
          );
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
