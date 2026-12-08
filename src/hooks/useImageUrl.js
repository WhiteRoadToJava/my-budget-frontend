import { useEffect, useState } from "react";
import { fetchImage } from "../api/upload";

// a local link (blob:) to an uploaded image; src is null while loading, failed when it can not be read
export function useImageUrl(url) {
  const [loaded, setLoaded] = useState({ url: null, src: null, failed: false });

  useEffect(() => {
    if (!url) return undefined;
    let objectUrl = null;
    let active = true;
    fetchImage(url)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setLoaded({ url, src: objectUrl, failed: false });
      })
      .catch(() => active && setLoaded({ url, src: null, failed: true }));
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  // a result for an older link is not shown
  return loaded.url === url && url ? loaded : { src: null, failed: false };
}
