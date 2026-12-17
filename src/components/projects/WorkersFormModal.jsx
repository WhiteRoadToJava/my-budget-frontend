import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Modal from "../modals/Modal";
import FormInput from "../inputs/FormInput";
import DropDown from "../elements/DropDown";
import Button from "../btns/Button";
import CurrencyLabel from "../currencies/CurrencyLabel";
import { updateWorkers } from "../../api/projectService";
import { useCurrencies } from "../../hooks/useCurrencies";
import { useBaseCurrency } from "../../hooks/usePreferences";
import { PAY_TYPES, emptyJob, emptyWorker, toWorkerRequests, validateWorkers, workerRowsOf } from "../../utils/projects/workers";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// The workers of a project (its own list), saved as one list. A worker with days or payments
// cannot be removed (the server answers 409): give him an end date instead.
const WorkersFormModal = ({ project, onClose }) => {
  const queryClient = useQueryClient();
  const { codes } = useCurrencies();
  const baseCurrency = useBaseCurrency() || "";
  const [rows, setRows] = useState(() => {
    const start = workerRowsOf(project);
    return start.length ? start : [emptyWorker(baseCurrency)];
  });
  const [error, setError] = useState("");

  const change = (index, field, value) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
    setError("");
  };
  const changeJob = (index, jobIndex, field, value) =>
    change(index, "jobs", rows[index].jobs.map((j, k) => (k === jobIndex ? { ...j, [field]: value } : j)));

  const mutation = useMutation({
    mutationFn: () => updateWorkers(project.id, toWorkerRequests(rows)),
    onSuccess: (saved) => {
      queryClient.setQueryData(["projects", project.id], saved);
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      onClose();
    },
    onError: (err) => setError(i18n.t(err?.response?.status === 409 ? "workers.inUse" : "workers.errorSave")),
  });

  const save = (e) => {
    e.preventDefault();
    const problem = validateWorkers(rows);
    if (problem) return setError(i18n.t(problem));
    mutation.mutate();
  };

  return (
    <Modal isOpen onClose={onClose}>
      <div className={formStyles.formContainer}>
        <h2 className={formStyles.title}>{i18n.t("workers.edit")}</h2>
        <p className={formStyles.hint}>{i18n.t("workers.editHint")}</p>
        <form onSubmit={save} noValidate>
          {rows.map((row, index) => (
            <fieldset key={row.id || `new-${index}`} className={styles.partnerRow}>
              <legend className={styles.partnerLegend}>{i18n.t("workers.worker", { n: index + 1 })}</legend>
              <div className={styles.pair}>
                <FormInput label={i18n.t("workers.name")} name={`name-${index}`} value={row.name} maxLength={100}
                  onChange={(e) => change(index, "name", e.target.value)} />
                <FormInput label={i18n.t("workers.phone")} name={`phone-${index}`} type="tel" value={row.phone}
                  maxLength={30} onChange={(e) => change(index, "phone", e.target.value)} />
              </div>
              <div className={styles.pair}>
                <DropDown label={i18n.t("workers.payType")} name={`payType-${index}`} list={PAY_TYPES}
                  value={i18n.t(`workers.payTypes.${row.payType}`)} renderItem={(p) => i18n.t(`workers.payTypes.${p}`)}
                  onChange={(e) => change(index, "payType", e.target.value)} />
                <DropDown label={i18n.t("workers.currency")} name={`currency-${index}`} list={codes}
                  renderItem={(code) => <CurrencyLabel code={code} withName />} value={row.currency}
                  onChange={(e) => change(index, "currency", e.target.value)} />
              </div>
              {row.payType !== "FIXED" && (
                <div className={styles.pair}>
                  <FormInput label={i18n.t(row.payType === "MONTHLY" ? "workers.salary" : "workers.dailyRate")}
                    name={`rate-${index}`} type="number" min="0" step="0.01" value={row.rate}
                    onChange={(e) => change(index, "rate", e.target.value)} />
                  {row.payType === "MONTHLY" && (
                    <FormInput label={i18n.t("workers.workDays")} name={`workDays-${index}`} type="number" min="1" max="31"
                      value={row.workDaysPerMonth} onChange={(e) => change(index, "workDaysPerMonth", e.target.value)} />
                  )}
                </div>
              )}
              {row.payType === "MONTHLY" && <p className={formStyles.hint}>{i18n.t("workers.monthlyHint")}</p>}
              <div className={styles.pair}>
                <FormInput label={i18n.t("workers.startDate")} name={`start-${index}`} type="date" value={row.startDate}
                  onChange={(e) => change(index, "startDate", e.target.value)} />
                <FormInput label={i18n.t("workers.endDate")} name={`end-${index}`} type="date" value={row.endDate}
                  onChange={(e) => change(index, "endDate", e.target.value)} />
              </div>
              {row.payType === "FIXED" && (
                <div className={styles.jobs}>
                  <p className={formStyles.hint}>{i18n.t("workers.jobsHint")}</p>
                  {row.jobs.map((job, k) => (
                    <div key={job.id || `job-${k}`} className={styles.jobRow}>
                      <FormInput label={i18n.t("workers.job")} name={`job-${index}-${k}`} value={job.description} maxLength={200}
                        onChange={(e) => changeJob(index, k, "description", e.target.value)} />
                      <div className={styles.pair}>
                        <FormInput label={i18n.t("workers.jobAmount")} name={`jobAmount-${index}-${k}`} type="number" min="0"
                          step="0.01" value={job.amount} onChange={(e) => changeJob(index, k, "amount", e.target.value)} />
                        <FormInput label={i18n.t("workers.doneDate")} name={`jobDone-${index}-${k}`} type="date"
                          value={job.doneDate} onChange={(e) => changeJob(index, k, "doneDate", e.target.value)} />
                      </div>
                      <button type="button" className={styles.linkButton}
                        onClick={() => change(index, "jobs", row.jobs.filter((_, j) => j !== k))}>
                        {i18n.t("workers.removeJob")}
                      </button>
                    </div>
                  ))}
                  <button type="button" className={styles.linkButton}
                    onClick={() => change(index, "jobs", [...row.jobs, emptyJob()])}>
                    {i18n.t("workers.addJob")}
                  </button>
                </div>
              )}
              <FormInput label={i18n.t("workers.notes")} name={`notes-${index}`} value={row.notes} maxLength={500}
                onChange={(e) => change(index, "notes", e.target.value)} />
              <button type="button" className={styles.linkButton}
                onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}>
                {i18n.t("workers.remove")}
              </button>
            </fieldset>
          ))}
          <div className={styles.actions}>
            <Button type="button" variant="secondary" text={i18n.t("workers.add")}
              onClick={() => setRows((prev) => [...prev, emptyWorker(baseCurrency)])} />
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

export default WorkersFormModal;