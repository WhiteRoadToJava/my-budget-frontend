import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Modal from "../modals/Modal";
import FormInput from "../inputs/FormInput";
import RowFormButtons from "./RowFormButtons";
import { updateClients } from "../../api/projectService";
import { useOneRow } from "../../hooks/useOneRow";
import { duplicateFromServer, sameNameAs } from "../../utils/lists/names";
import { clientRowsOf, emptyClient, toClientRequests, validateClients } from "../../utils/projects/sales";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// One client of a project: add (editId null) or edit. The server saves the clients as one list,
// so the whole list is sent with this client changed.
// A client with sales or payments cannot be removed: the server answers 409.
const ClientsFormModal = ({ project, editId = null, onClose }) => {
  const queryClient = useQueryClient();
  const { rows, row, index, isNew, change: setField, without } = useOneRow(clientRowsOf(project), editId, emptyClient);
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState("");

  const change = (field, value) => {
    setField(field, value);
    setError("");
    if (field === "name") setNameError("");
  };

  const mutation = useMutation({
    mutationFn: (list) => updateClients(project.id, toClientRequests(list)),
    onSuccess: (saved) => {
      queryClient.setQueryData(["projects", project.id], saved);
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      onClose();
    },
    onError: (err) => {
      const repeated = duplicateFromServer(err);
      if (repeated !== null) return setError(i18n.t("rowForm.duplicate", { name: repeated }));
      setError(i18n.t(err?.response?.status === 409 ? "sales.clientInUse" : "sales.errorSave"));
    },
  });

  const save = (e) => {
    e.preventDefault();
    const problem = validateClients(rows);
    if (problem) return setError(i18n.t(problem));
    if (sameNameAs(rows, index)) return setNameError(i18n.t("rowForm.duplicate", { name: row.name.trim() }));
    mutation.mutate(rows);
  };
  const remove = () => {
    if (window.confirm(i18n.t("rowForm.deleteConfirm", { name: row.name }))) mutation.mutate(without());
  };

  return (
    <Modal isOpen onClose={onClose}>
      <div className={formStyles.formContainer}>
        <h2 className={formStyles.title}>
          {isNew ? i18n.t("rowForm.newClient") : i18n.t("rowForm.edit", { name: row.name })}
        </h2>
        <form onSubmit={save} noValidate>
          <div className={styles.pair}>
            <FormInput label={i18n.t("sales.clientName")} name="name" error={nameError} value={row.name} maxLength={100} autoFocus={isNew}
              onChange={(e) => change("name", e.target.value)} />
            <FormInput label={i18n.t("sales.phone")} name="phone" type="tel" value={row.phone}
              maxLength={30} onChange={(e) => change("phone", e.target.value)} />
          </div>
          <details className={styles.moreDetails} open={Boolean(row.dueDate || row.notes)}>
            <summary>{i18n.t("rowForm.more")}</summary>
            <FormInput label={i18n.t("sales.dueDate")} name="due" type="date" value={row.dueDate ?? ""}
              onChange={(e) => change("dueDate", e.target.value)} />
            <p className={formStyles.hint}>{i18n.t("sales.dueDateHint")}</p>
            <FormInput label={i18n.t("sales.notes")} name="notes" value={row.notes} maxLength={500}
              onChange={(e) => change("notes", e.target.value)} />
          </details>

          {error && <p className={formStyles.errorMessage} role="alert">{error}</p>}
          <RowFormButtons isNew={isNew} busy={mutation.isPending} onCancel={onClose} onDelete={remove} />
        </form>
      </div>
    </Modal>
  );
};

export default ClientsFormModal;
