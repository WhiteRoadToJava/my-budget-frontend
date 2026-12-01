import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Modal from "../modals/Modal";
import FormInput from "../inputs/FormInput";
import Datepicker from "../inputs/Datepicker";
import DropDown from "../elements/DropDown";
import Button from "../btns/Button";
import LabeledDropDown from "../debts/LabeledDropDown";
import CurrencyLabel from "../currencies/CurrencyLabel";
import styles from "../../styles/components/debts/debtForm.module.scss";
import page from "../../styles/pages/projects/projects.module.scss";
import { createProject, updateProject } from "../../api/projectService";
import { useCurrencies } from "../../hooks/useCurrencies";
import { useBaseCurrency } from "../../hooks/usePreferences";
import { KIND_OPTIONS, emptyProjectForm, toProjectRequest, validateProjectForm } from "../../utils/projects/projects";
import { quotaMessage } from "../../utils/quota";
import i18n from "../../configuration/i18n";

// New project, or edit one (project given). Closing and reopening are on the project page.
const ProjectFormModal = ({ project, onClose, onSaved }) => {
  const isEdit = Boolean(project?.id);
  const queryClient = useQueryClient();
  const { codes } = useCurrencies();
  const baseCurrency = useBaseCurrency();
  const [form, setForm] = useState(() => {
    const start = emptyProjectForm(project);
    return { ...start, budgetCurrency: start.budgetCurrency || baseCurrency || "" };
  });
  const [error, setError] = useState("");

  const set = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError("");
  };
  const onInput = (e) => set(e.target.name, e.target.value);

  const mutation = useMutation({
    mutationFn: (request) => (isEdit ? updateProject(project.id, request) : createProject(request)),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.setQueryData(["projects", saved.id], saved);
      onSaved?.(saved);
      onClose();
    },
    onError: (err) => setError(quotaMessage(err) ?? i18n.t("projects.errorSave")),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const problem = validateProjectForm(form);
    if (problem) return setError(i18n.t(problem));
    mutation.mutate(toProjectRequest(form));
  };

  return (
    <Modal isOpen onClose={onClose}>
      <div className={styles.formContainer}>
        <h2 className={styles.title}>{i18n.t(isEdit ? "projects.edit" : "projects.new")}</h2>
        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.field}>
            <FormInput label={i18n.t("projects.name")} name="name" value={form.name} onChange={onInput}
              placeholder={i18n.t("projects.namePlaceholder")} maxLength={100} />
          </div>

          <div className={styles.field}>
            <LabeledDropDown label={i18n.t("projects.kind")} name="kind" options={KIND_OPTIONS}
              value={form.kind} onChange={(v) => set("kind", v)} />
            <p className={styles.hint}>{i18n.t(`projects.kindHints.${form.kind}`)}</p>
          </div>

          <div className={page.pair}>
            <div className={styles.field}>
              <label>{i18n.t("projects.startDate")}</label>
              <Datepicker value={form.startDate} onChange={(d) => set("startDate", d)} />
            </div>
            <div className={styles.field}>
              <label>{i18n.t("projects.endDate")}</label>
              <Datepicker value={form.endDate} onChange={(d) => set("endDate", d)} />
            </div>
          </div>

          <div className={page.pair}>
            <div className={styles.field}>
              <FormInput label={i18n.t("projects.budget")} name="budget" type="number" min="0" step="0.01"
                value={form.budget} onChange={onInput} placeholder={i18n.t("projects.optional")} />
            </div>
            <div className={styles.field}>
              <DropDown label={i18n.t("projects.budgetCurrency")} name="budgetCurrency" list={codes}
                renderItem={(code) => <CurrencyLabel code={code} withName />}
                value={form.budgetCurrency} onChange={onInput} />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="project-notes">{i18n.t("projects.notes")}</label>
            <textarea id="project-notes" name="notes" className={styles.textarea} maxLength={1000}
              value={form.notes} onChange={onInput} />
          </div>

          {error && <p className={styles.errorMessage} role="alert">{error}</p>}

          <div className={styles.buttonContainer}>
            <Button variant="cancel" text={i18n.t("buttons.cancel")} onClick={onClose} type="button" />
            <Button type="submit" disabled={mutation.isPending}
              text={mutation.isPending ? i18n.t("buttons.loading") : i18n.t("buttons.save")} />
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default ProjectFormModal;
