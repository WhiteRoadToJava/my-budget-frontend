import { fetchImage } from "../../api/upload";

// Opens a transaction's receipt photo in a new tab. The photo is private, so it is fetched
// with the token first; the tab is opened at once (inside the click) so the browser
// does not block it, then shown the photo when it has arrived.
export const openReceipt = async (url) => {
  const tab = window.open("", "_blank");
  try {
    const blob = await fetchImage(url);
    const src = URL.createObjectURL(blob);
    if (tab) tab.location.href = src;
    else window.location.assign(src);
  } catch {
    tab?.close();
  }
};