import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Modal from "../modals/Modal";
import FormInput from "../inputs/FormInput";
import DropDown from "../elements/DropDown";
import CurrencyLabel from "../currencies/CurrencyLabel";
import RowFormButtons from "./RowFormButtons";
import { updateWorkers } from "../../api/projectService";
import { useCurrencies } from "../../hooks/useCurrencies";
import { useBaseCurrency } from "../../hooks/usePreferences";
import { useOneRow } from "../../hooks/useOneRow";
import { duplicateFromServer, sameNameAs } from "../../utils/lists/names";
import { PAY_TYPES, emptyJob, emptyWorker, toWorkerRequests, validateWorkers, workerRowsOf } from "../../utils/projects/workers";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// One worker of a project: add (editId null) or edit. The server saves the workers as one list,
// so the whole list is sent with this worker changed. A worker with days or payments
// cannot be removed (409): give him an end date instead.
const WorkersFormModal = ({ project, editId = null, onClose }) => {
  const queryClient = useQueryClient();
  const { codes } = useCurrencies();
  const baseCurrency = useBaseCurrency() || "";
  const { rows, row, index, isNew, change: setField, without } = useOneRow(workerRowsOf(project), editId,
    () => emptyWorker(baseCurrency));
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState("");

  const change = (field, value) => {
    setField(field, value);
    setError("");
    if (field === "name") setNameError("");
  };
  const changeJob = (jobIndex, field, value) =>
    change("jobs", row.jobs.map((j, k) => (k === jobIndex ? { ...j, [field]: value } : j)));

  const mutation = useMutation({
    mutationFn: (list) => updateWorkers(project.id, toWorkerRequests(list)),
    onSuccess: (saved) => {
      queryClient.setQueryData(["projects", project.id], saved);
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      onClose();
    },
    onError: (err) => {
      const repeated = duplicateFromServer(err);
      if (repeated !== null) return setError(i18n.t("rowForm.duplicate", { name: repeated }));
      setError(i18n.t(err?.response?.status === 409 ? "workers.inUse" : "workers.errorSave"));
    },
  });

  const save = (e) => {
    e.preventDefault();
    const problem = validateWorkers([row]);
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
          {isNew ? i18n.t("rowForm.newWorker") : i18n.t("rowForm.edit", { name: row.name })}
        </h2>
        <form onSubmit={save} noValidate>
          <div className={styles.pair}>
            <FormInput label={i18n.t("workers.name")} name="name" error={nameError} value={row.name} maxLength={100} autoFocus={isNew}
              onChange={(e) => change("name", e.target.value)} />
            <FormInput label={i18n.t("workers.phone")} name="phone" type="tel" value={row.phone}
              maxLength={30} onChange={(e) => change("phone", e.target.value)} />
          </div>
          <div className={styles.pair}>
            <DropDown label={i18n.t("workers.payType")} name="payType" list={PAY_TYPES}
              value={i18n.t(`workers.payTypes.${row.payType}`)} renderItem={(p) => i18n.t(`workers.payTypes.${p}`)}
              onChange={(e) => change("payType", e.target.value)} />
            <DropDown label={i18n.t("workers.currency")} name="currency" list={codes}
              renderItem={(code) => <CurrencyLabel code={code} withName />} value={row.currency}
              onChange={(e) => change("currency", e.target.value)} />
          </div>
          {row.payType !== "FIXED" && (
            <div className={styles.pair}>
              <FormInput label={i18n.t(row.payType === "MONTHLY" ? "workers.salary" : "workers.dailyRate")}
                name="rate" type="number" min="0" step="0.01" value={row.rate}
                onChange={(e) => change("rate", e.target.value)} />
              {row.payType === "MONTHLY" && (
                <FormInput label={i18n.t("workers.workDays")} name="workDays" type="number" min="1" max="31"
                  value={row.workDaysPerMonth} onChange={(e) => change("workDaysPerMonth", e.target.value)} />
              )}
            </div>
          )}
          {row.payType === "MONTHLY" && (
            <>
              <p className={formStyles.hint}>{i18n.t("workers.monthlyHint")}</p>
              <FormInput label={i18n.t("workers.startDate")} name="start" type="date" value={row.startDate}
                onChange={(e) => change("startDate", e.target.value)} />
            </>
          )}
          {row.payType === "FIXED" && (
            <div className={styles.jobs}>
              <p className={formStyles.hint}>{i18n.t("workers.jobsHint")}</p>
              {row.jobs.map((job, k) => (
                <div key={job.id || `job-${k}`} className={styles.jobRow}>
                  <FormInput label={i18n.t("workers.job")} name={`job-${k}`} value={job.description} maxLength={200}
                    onChange={(e) => changeJob(k, "description", e.target.value)} />
                  <div className={styles.pair}>
                    <FormInput label={i18n.t("workers.jobAmount")} name={`jobAmount-${k}`} type="number" min="0"
                      step="0.01" value={job.amount} onChange={(e) => changeJob(k, "amount", e.target.value)} />
                    <FormInput label={i18n.t("workers.doneDate")} name={`jobDone-${k}`} type="date"
                      value={job.doneDate} onChange={(e) => changeJob(k, "doneDate", e.target.value)} />
                  </div>
                  <button type="button" className={styles.linkButton}
                    onClick={() => change("jobs", row.jobs.filter((_, j) => j !== k))}>
                    {i18n.t("workers.removeJob")}
                  </button>
                </div>
              ))}
              <button type="button" className={styles.linkButton} onClick={() => change("jobs", [...row.jobs, emptyJob()])}>
                {i18n.t("workers.addJob")}
              </button>
            </div>
          )}

          <details className={styles.moreDetails} open={Boolean(row.endDate || row.notes)}>
            <summary>{i18n.t("rowForm.more")}</summary>
            <div className={styles.pair}>
              {row.payType !== "MONTHLY" && (
                <FormInput label={i18n.t("workers.startDate")} name="start" type="date" value={row.startDate}
                  onChange={(e) => change("startDate", e.target.value)} />
              )}
              <FormInput label={i18n.t("workers.endDate")} name="end" type="date" value={row.endDate}
                onChange={(e) => change("endDate", e.target.value)} />
            </div>
            <FormInput label={i18n.t("workers.notes")} name="notes" value={row.notes} maxLength={500}
              onChange={(e) => change("notes", e.target.value)} />
            {!isNew && <p className={formStyles.hint}>{i18n.t("workers.editHint")}</p>}
          </details>

          {error && <p className={formStyles.errorMessage} role="alert">{error}</p>}
          <RowFormButtons isNew={isNew} busy={mutation.isPending} onCancel={onClose} onDelete={remove} />
        </form>
      </div>
    </Modal>
  );
};

export default WorkersFormModal;
