import React, { useEffect, useRef, useState } from "react";
import { imagesUpload } from "../api/upload";
import { shrinkImage, uploadErrorKey } from "../utils/images/images";
import i18n from "../configuration/i18n";
import { icons } from "../assiets/assiits";
import styles from "../styles/ImagePicker.module.scss";

// onUploadingChange(true/false): the form locks its save button while an image is uploading
export const ImagePicker = ({ onImageChange, onUploadingChange }) => {
  const camerInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [errorKey, setErrorKey] = useState(null);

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

  return (
    <div className={styles.imagePicker}>
      <button
        type="button"
        className={styles.cameraButton}
        onClick={() => galleryInputRef.current?.click()}
        aria-label="Upload from gallery"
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
      {preview && <img src={preview} alt="preview" width={100} height={100} />}
    </div>
  );
};