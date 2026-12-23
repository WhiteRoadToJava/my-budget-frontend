import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Modal from "../modals/Modal";
import FormInput from "../inputs/FormInput";
import DropDown from "../elements/DropDown";
import Button from "../btns/Button";
import { updatePartners } from "../../api/projectService";
import {
  emptyPartner, evenShares, partnerRowsOf, sharesTotal, toPartnerRequests, validatePartners,
} from "../../utils/projects/partners";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import { duplicateFromServer, repeatedName } from "../../utils/lists/names";
import i18n from "../../configuration/i18n";

// The partners of a project and their shares (adding up to 100), saved as one list.
// A partner can be linked to an account the user made for him (optional).
const PartnersFormModal = ({ project, accounts = [], onClose }) => {
  const queryClient = useQueryClient();
  const [rows, setRows] = useState(() => partnerRowsOf(project));
  const [error, setError] = useState("");
  const total = sharesTotal(rows);

  const change = (index, field, value) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
    setError("");
  };
  const add = () => setRows((prev) => [...prev, emptyPartner()]);
  const remove = (index) => setRows((prev) => prev.filter((_, i) => i !== index));
  const splitEvenly = () => {
    const shares = evenShares(rows.length);
    setRows((prev) => prev.map((r, i) => ({ ...r, share: String(shares[i]) })));
  };

  const accountName = (id) => accounts.find((a) => a.id === id)?.name ?? "";
  const accountIds = ["", ...accounts.map((a) => a.id)];

  const mutation = useMutation({
    mutationFn: () => updatePartners(project.id, toPartnerRequests(rows)),
    onSuccess: (saved) => {
      queryClient.setQueryData(["projects", project.id], saved);
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      onClose();
    },
    onError: (err) => {
      const repeated = duplicateFromServer(err);
      if (repeated !== null) return setError(i18n.t("rowForm.duplicate", { name: repeated }));
      setError(i18n.t(err?.response?.status === 409 ? "partners.inUse" : "partners.errorSave"));
    },
  });

  const save = (e) => {
    e.preventDefault();
    const problem = validatePartners(rows);
    if (problem) return setError(i18n.t(problem));
    const repeated = repeatedName(rows);
    if (repeated) return setError(i18n.t("rowForm.duplicate", { name: repeated }));
    mutation.mutate();
  };

  return (
    <Modal isOpen onClose={onClose}>
      <div className={formStyles.formContainer}>
        <h2 className={formStyles.title}>{i18n.t("partners.edit")}</h2>
        <p className={formStyles.hint}>{i18n.t("partners.formHint")}</p>
        <form onSubmit={save} noValidate>
          {rows.map((row, index) => (
            <fieldset key={row.id || `new-${index}`} className={styles.partnerRow}>
              <legend className={styles.partnerLegend}>{i18n.t("partners.partner", { n: index + 1 })}</legend>
              <FormInput label={i18n.t("partners.name")} name={`name-${index}`} value={row.name} maxLength={100}
                onChange={(e) => change(index, "name", e.target.value)} />
              <div className={styles.pair}>
                <DropDown label={i18n.t("partners.account")} name={`account-${index}`} list={accountIds}
                  value={row.accountId ? accountName(row.accountId) : i18n.t("partners.noAccount")}
                  renderItem={(id) => (id ? accountName(id) : i18n.t("partners.noAccount"))}
                  onChange={(e) => change(index, "accountId", e.target.value)} />
                <FormInput label={i18n.t("partners.share")} name={`share-${index}`} type="number" min="0" max="100"
                  step="0.01" value={row.share} onChange={(e) => change(index, "share", e.target.value)} />
              </div>
              <button type="button" className={styles.linkButton} onClick={() => remove(index)}>
                {i18n.t("partners.remove")}
              </button>
            </fieldset>
          ))}

          <div className={styles.actions}>
            <Button type="button" variant="secondary" text={i18n.t("partners.add")} onClick={add} />
            {rows.length > 1 && (
              <Button type="button" variant="edit-outlined" text={i18n.t("partners.splitEvenly")} onClick={splitEvenly} />
            )}
          </div>
          {rows.length > 0 && (
            <p className={total === 100 ? formStyles.hint : formStyles.errorMessage}>
              {i18n.t("partners.total", { total })}
            </p>
          )}

          {error && <p className={formStyles.errorMessage} role="alert">{error}</p>}
          <div className={formStyles.buttonContainer}>
            <Button variant="cancel" type="button" text={i18n.t("buttons.cancel")} onClick={onClose} />
            <Button type="submit" disabled={mutation.isPending}
              text={mutation.isPending ? i18n.t("buttons.loading") : i18n.t("buttons.save")} />
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default PartnersFormModal;
