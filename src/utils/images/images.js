// receipt images: made smaller on the phone before upload, and read with the token like any other request

const MAX_SIDE = 1600;
const QUALITY = 0.85;

// a JPEG no larger than 1600px on its longest side; the file itself when it can not be drawn (HEIC on some browsers)
export async function shrinkImage(file) {
  if (!file?.type?.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1024 * 1024) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], "receipt.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

// the translation key for a failed upload
export function uploadErrorKey(error) {
  const status = error?.response?.status;
  if (status === 413) return "imageUpload.errorTooLarge";
  if (status === 415) return "imageUpload.errorNotImage";
  return "imageUpload.errorNetwork";
}

// "/api/user/images/x.jpg" or a full old link -> "/user/images/x.jpg" for the api client (its base is /api)
export function imageApiPath(url) {
  if (!url) return null;
  const at = url.indexOf("/user/images/");
  return at === -1 ? null : url.slice(at);
}


// a transaction's image is there: the server sends { url: "", filename: "" } when it has none
export function hasImage(image) {
  return Boolean(image && typeof image.url === "string" && image.url.trim() !== "");
}