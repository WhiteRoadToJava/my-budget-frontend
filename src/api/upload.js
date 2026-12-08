import api from "./axios";
import { imageApiPath } from "../utils/images/images";

export const imagesUpload = async (request) => {
  const response = await api.post(`/user/upload/upload-image`, request, {
    headers: { "Content-Type": undefined },
  });
  return response.data;
};

// the image as a blob, sent with the token (an <img src> would only send the cookie, which ends after 10 hours)
export const fetchImage = async (url) => {
  const path = imageApiPath(url);
  if (!path) throw new Error("Not an uploaded image");
  const response = await api.get(path, { responseType: "blob" });
  return response.data;
};
