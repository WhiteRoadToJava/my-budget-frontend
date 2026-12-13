import React, { useEffect, useRef, useState } from "react";
import { imagesUpload } from "../api/upload";
import { hasImage, shrinkImage, uploadErrorKey } from "../utils/images/images";
import { useImageUrl } from "../hooks/useImageUrl";
import i18n from "../configuration/i18n";
import { icons } from "../assiets/assiits";
import styles from "../styles/ImagePicker.module.scss";

// The receipt photo of a form.
// value: the form's image ({ filename, url }) or null; shown with a bin to take it off.
// onImageChange(image | null): a new upload, or null when the bin is pressed.
// onUploadingChange(true/false): the form locks its save button while an image is uploading.
// Taking the image off only changes the form: the server forgets the file when the form is saved.
export const ImagePicker = ({ value, onImageChange, onUploadingChange }) => {
  const camerInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const [preview, setPreview] = useState(null); // the picked file, before and after its upload
  const [uploading, setUploading] = useState(false);
  const [errorKey, setErrorKey] = useState(null);
  // the image the transaction already has (edit forms), loaded with the token
  const saved = useImageUrl(!preview && hasImage(value) ? value.url : null);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const handleFileSelected = async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    setErrorKey(null);
    setUploading(true);
    onUploadingChange?.(true);

    try {
      const formData = new FormData();
      formData.append("file", await shrinkImage(file));
      const response = await imagesUpload(formData);
      onImageChange?.({ filename: response.filename, url: response.url });
    } catch (err) {
      console.error("Error to upload the image: ", err);
      setPreview(null);
      setErrorKey(uploadErrorKey(err));
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  };

  const remove = () => {
    setPreview(null);
    setErrorKey(null);
    onImageChange?.(null);
  };

  const shown = preview ?? saved.src;

  return (
    <div className={styles.imagePicker}>
      <button
        type="button"
        className={styles.cameraButton}
        onClick={() => galleryInputRef.current?.click()}
        aria-label="Upload from gallery"
        disabled={uploading}
      >
        <img src={icons.UploadFolder} alt="" />
      </button>
      <input
        type="file"
        accept="image/*"
        ref={galleryInputRef}
        onChange={handleFileSelected}
        style={{ display: "none" }}
      />

      <button
        type="button"
        className={styles.cameraButton}
        onClick={() => camerInputRef.current?.click()}
        aria-label="Take a photo"
        disabled={uploading}
      >
        <img src={icons.camera} alt="" />
      </button>
      <input
        type="file"
        accept="image/*"
        capture="environment"
        ref={camerInputRef}
        onChange={handleFileSelected}
        style={{ display: "none" }}
      />

      {uploading && <p>{i18n.t("imageUpload.uploading")}</p>}
      {errorKey && <p role="alert">{i18n.t(errorKey)}</p>}
      {shown && (
        <div className={styles.preview}>
          <img src={shown} alt={i18n.t("imageUpload.preview")} />
          {!uploading && (
            <button type="button" className={styles.remove} onClick={remove}
              aria-label={i18n.t("imageUpload.remove")} title={i18n.t("imageUpload.remove")}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
                strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
              </svg>
            </button>
          )}
        </div>
      )}
      {!shown && saved.failed && <p role="alert">{i18n.t("imageUpload.errorMissing")}</p>}
    </div>
  );
};