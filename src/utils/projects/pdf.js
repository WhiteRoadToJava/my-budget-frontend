// Saving and sharing a PDF made by the server (client statement, project report).

// a file name the phone and the computer accept (Arabic letters are fine, not / : * ? " < > |)
export const pdfFileName = (...parts) =>
  `${parts.filter(Boolean).join("-")}.pdf`.replace(/[\\/:*?"<>|]+/g, "-");

export const savePdfFile = (file) => {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// on phones: the share sheet with the file (WhatsApp, mail...)
export const canSharePdf = () =>
  typeof navigator !== "undefined" &&
  typeof navigator.canShare === "function" &&
  navigator.canShare({ files: [new File([""], "x.pdf", { type: "application/pdf" })] });

export const sharePdfFile = (file) => navigator.share({ files: [file], title: file.name });
