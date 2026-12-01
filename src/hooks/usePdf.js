import { useState } from "react";
import { canSharePdf, savePdfFile, sharePdfFile } from "../utils/projects/pdf";
import i18n from "../configuration/i18n";

// A PDF from the server, to download or share: fetchBlob() gets it, fileName names it.
// busy while it is being made; error is a translated message.
export const usePdf = (fetchBlob, fileName) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const withPdf = async (action) => {
    setError("");
    setBusy(true);
    try {
      const blob = await fetchBlob();
      await action(new File([blob], fileName, { type: "application/pdf" }));
    } catch (err) {
      // the user closing the share sheet is not an error
      if (err?.name !== "AbortError") setError(i18n.t("share.pdfError"));
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    error,
    canShare: canSharePdf(),
    download: () => withPdf(async (file) => savePdfFile(file)),
    share: () => withPdf(sharePdfFile),
  };
};
