import React from "react";
import Button from "../btns/Button";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// The bottom of a one-row form: delete (an existing row only), cancel and save.
// On a phone the bar stays at the bottom of the window.
const RowFormButtons = ({ isNew, busy, onCancel, onDelete }) => (
  <div className={`${formStyles.buttonContainer} ${styles.rowFormButtons}`}>
    {!isNew && onDelete && (
      <Button variant="delete-outlined" type="button" disabled={busy} text={i18n.t("buttons.delete")} onClick={onDelete} />
    )}
    <Button variant="cancel" type="button" text={i18n.t("buttons.cancel")} onClick={onCancel} />
    <Button type="submit" disabled={busy} text={busy ? i18n.t("buttons.loading") : i18n.t("buttons.save")} />
  </div>
);

export default RowFormButtons;
