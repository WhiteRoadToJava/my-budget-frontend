import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Modal from "../modals/Modal";
import FormInput from "../inputs/FormInput";
import Button from "../btns/Button";
import { updateClients } from "../../api/projectService";
import { clientRowsOf, emptyClient, toClientRequests, validateClients } from "../../utils/projects/sales";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// The clients of a project (its own list), saved as one list.
// A client with sales or payments cannot be removed: the server answers 409.
const ClientsFormModal = ({ project, onClose }) => {
  const queryClient = useQueryClient();
  const [rows, setRows] = useState(() => {
    const start = clientRowsOf(project);
    return start.length ? start : [emptyClient()];
  });
  const [error, setError] = useState("");

  const change = (index, field, value) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
    setError("");
  };

  const mutation = useMutation({
    mutationFn: () => updateClients(project.id, toClientRequests(rows)),
    onSuccess: (saved) => {
      queryClient.setQueryData(["projects", project.id], saved);
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      onClose();
    },
    onError: (err) => setError(i18n.t(err?.response?.status === 409 ? "sales.clientInUse" : "sales.errorSave")),
  });

  const save = (e) => {
    e.preventDefault();
    const problem = validateClients(rows);
    if (problem) return setError(i18n.t(problem));
    mutation.mutate();
  };

  return (
    <Modal isOpen onClose={onClose}>
      <div className={formStyles.formContainer}>
        <h2 className={formStyles.title}>{i18n.t("sales.editClients")}</h2>
        <p className={formStyles.hint}>{i18n.t("sales.clientsHint")}</p>
        <form onSubmit={save} noValidate>
          {rows.map((row, index) => (
            <fieldset key={row.id || `new-${index}`} className={styles.partnerRow}>
              <legend className={styles.partnerLegend}>{i18n.t("sales.client", { n: index + 1 })}</legend>
              <div className={styles.pair}>
                <FormInput label={i18n.t("sales.clientName")} name={`name-${index}`} value={row.name} maxLength={100}
                  onChange={(e) => change(index, "name", e.target.value)} />
                <FormInput label={i18n.t("sales.phone")} name={`phone-${index}`} type="tel" value={row.phone}
                  maxLength={30} onChange={(e) => change(index, "phone", e.target.value)} />
              </div>
              <FormInput label={i18n.t("sales.notes")} name={`notes-${index}`} value={row.notes} maxLength={500}
                onChange={(e) => change(index, "notes", e.target.value)} />
              <FormInput label={i18n.t("sales.dueDate")} name={`due-${index}`} type="date" value={row.dueDate ?? ""}
                onChange={(e) => change(index, "dueDate", e.target.value)} />
              <p className={formStyles.hint}>{i18n.t("sales.dueDateHint")}</p>
              <button type="button" className={styles.linkButton}
                onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}>
                {i18n.t("sales.remove")}
              </button>
            </fieldset>
          ))}
          <div className={styles.actions}>
            <Button type="button" variant="secondary" text={i18n.t("sales.addClient")}
              onClick={() => setRows((prev) => [...prev, emptyClient()])} />
          </div>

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

export default ClientsFormModal;
