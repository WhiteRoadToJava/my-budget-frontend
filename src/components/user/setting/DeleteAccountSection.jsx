import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import Modal from "../../modals/Modal";
import FormInput from "../../inputs/FormInput";
import Button from "../../btns/Button";
import { useAuth } from "../../../contexts/AuthContext";
import { deleteAccountError } from "../../../utils/user/deleteAccount";
import sheet from "../../../styles/components/forms/formSheet.module.scss";
import styles from "../../../styles/pages/setting/settingPage.module.scss";
import i18n from "../../../configuration/i18n";

// The warning, the password and a tick: deleting is at once and can not be undone.
// Rendered only while open.
const DeleteAccountModal = ({ onClose }) => {
  const { deleteAccount } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [sure, setSure] = useState(false);
  const [error, setError] = useState(null);

  const mutation = useMutation({
    mutationFn: () => deleteAccount(password),
    onSuccess: () => navigate("/auth/login", { replace: true }),
    onError: (err) => setError(deleteAccountError(err)),
  });
  const ready = sure && password !== "" && !mutation.isPending;
  // not while the server is deleting
  const close = () => !mutation.isPending && onClose();

  return (
    <Modal isOpen onClose={close} className={sheet.sheet}>
      <form className={sheet.form} noValidate onSubmit={(e) => { e.preventDefault(); if (ready) mutation.mutate(); }}>
        {/* room for the close button above the title on a phone */}
        <header className={sheet.header} style={{ paddingTop: "1.25rem" }}>
          <h2 className={sheet.title}>{i18n.t("settings.data.delete.title")}</h2>
          <p className={sheet.subtitle}>{i18n.t("settings.data.delete.warning")}</p>
        </header>
        <p className={sheet.hint}>{i18n.t("settings.data.delete.kept")}</p>
        <FormInput
          label={i18n.t("settings.data.delete.password")}
          name="deletePassword"
          type="password"
          value={password}
          onChange={(e) => { setPassword(e.target.value); setError(null); }}
          autoComplete="current-password"
        />
        <label style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
          <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)}
            style={{ width: "1.2rem", height: "1.2rem", flexShrink: 0 }} />
          <span>{i18n.t("settings.data.delete.sure")}</span>
        </label>
        {error && <p className={sheet.error} role="alert">{i18n.t(error.key, error.values)}</p>}
        <div className={sheet.actions}>
          <Button variant="cancel" type="button" text={i18n.t("buttons.cancel")} onClick={close} />
          <Button variant="delete" type="submit" disabled={!ready}
            text={mutation.isPending ? i18n.t("buttons.processing") : i18n.t("settings.data.delete.confirm")} />
        </div>
      </form>
    </Modal>
  );
};

// Settings > Data, under the download of the transactions
const DeleteAccountSection = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <h3 className={styles.sectionTitle}>{i18n.t("settings.data.delete.title")}</h3>
      <p className={styles.label}>{i18n.t("settings.data.delete.hint")}</p>
      <div className={styles.actions}>
        <Button variant="delete" type="button" text={i18n.t("settings.data.delete.open")} onClick={() => setOpen(true)} />
      </div>
      {open && <DeleteAccountModal onClose={() => setOpen(false)} />}
    </>
  );
};

export default DeleteAccountSection;