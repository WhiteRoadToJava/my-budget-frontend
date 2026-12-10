import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Modal from "../modals/Modal";
import FormInput from "../inputs/FormInput";
import Datepicker from "../inputs/Datepicker";
import DropDown from "../elements/DropDown";
import Button from "../btns/Button";
import CurrencyLabel from "../currencies/CurrencyLabel";
import { createSettlement } from "../../api/projectService";
import { useCurrencies } from "../../hooks/useCurrencies";
import { formatAmount } from "../../utils/currencies/amountFormat";
import { quotaMessage } from "../../utils/quota";
import { todayString } from "../../utils/transactions/transactionDate";
import { emptySettlementForm, toSettlementRequest, validateSettlementForm } from "../../utils/projects/settlements";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// "Partner A paid partner B": a settlement between two partners of the project.
// start: the fields of a suggestion ("Settle up"). onSaved(settlement, withTransfer) runs after
// saving; withTransfer: the money also went between the user's accounts (a transfer to record).
const SettlementFormModal = ({ project, start, onClose, onSaved }) => {
  const queryClient = useQueryClient();
  const { codes } = useCurrencies();
  const partners = project.partners ?? [];
  const today = todayString();
  const projectCurrencies = [...new Set(partners.flatMap((p) => (p.amounts ?? []).map((a) => a.currency)))];
  const [form, setForm] = useState(() =>
    emptySettlementForm(today, { currency: projectCurrencies[0] ?? "", ...start }));
  const [error, setError] = useState("");

  const set = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError("");
  };
  const nameOf = (id) => partners.find((p) => p.id === id)?.name ?? "";
  // the project's currencies first, then the others
  const currencyList = [...projectCurrencies, ...codes.filter((c) => !projectCurrencies.includes(c))];

  const mutation = useMutation({
    mutationFn: () => createSettlement(project.id, toSettlementRequest(form)),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["settlements", project.id] });
      onSaved?.(saved, form.withTransfer);
    },
    onError: (err) => setError(quotaMessage(err) ?? i18n.t("settlements.errorSave")),
  });

  const save = (e) => {
    e.preventDefault();
    const problem = validateSettlementForm(form, today);
    if (problem) return setError(i18n.t(problem));
    mutation.mutate();
  };

  return (
    <Modal isOpen onClose={onClose}>
      <div className={formStyles.formContainer}>
        <h2 className={formStyles.title}>{i18n.t("settlements.title")}</h2>
        <p className={formStyles.hint}>{i18n.t("settlements.hint")}</p>
        <form onSubmit={save} noValidate>
          <div className={styles.pair}>
            <DropDown label={i18n.t("settlements.from")} name="fromPartnerId" list={partners.map((p) => p.id)}
              value={nameOf(form.fromPartnerId)} placeholder={i18n.t("settlements.choosePartner")}
              renderItem={nameOf} onChange={(e) => set("fromPartnerId", e.target.value)} />
            <DropDown label={i18n.t("settlements.to")} name="toPartnerId" list={partners.map((p) => p.id)}
              value={nameOf(form.toPartnerId)} placeholder={i18n.t("settlements.choosePartner")}
              renderItem={nameOf} onChange={(e) => set("toPartnerId", e.target.value)} />
          </div>
          <div className={styles.pair}>
            <FormInput label={i18n.t("settlements.amount")} name="amount" type="number" min="0" step="0.01"
              value={form.amount} onChange={(e) => set("amount", e.target.value)} />
            <DropDown label={i18n.t("settlements.currency")} name="currency" list={currencyList}
              renderItem={(code) => <CurrencyLabel code={code} withName />} value={form.currency}
              onChange={(e) => set("currency", e.target.value)} />
          </div>
          <div>
            <label>{i18n.t("settlements.date")}</label>
            <Datepicker value={form.date} max={today} onChange={(d) => set("date", d)} />
          </div>
          <FormInput label={i18n.t("settlements.note")} name="note" value={form.note} maxLength={500}
            onChange={(e) => set("note", e.target.value)} />

          {form.fromPartnerId && form.toPartnerId && Number(form.amount) > 0 && form.currency && (
            <p className={styles.saleAmount}>
              {i18n.t("settlements.summary", {
                from: nameOf(form.fromPartnerId), to: nameOf(form.toPartnerId),
                amount: formatAmount(Number(form.amount), form.currency),
              })}
            </p>
          )}

          <label className={formStyles.checkbox}>
            <input type="checkbox" checked={form.withTransfer} onChange={(e) => set("withTransfer", e.target.checked)} />
            {i18n.t("settlements.withTransfer")}
          </label>
          <p className={formStyles.hint}>
            {i18n.t(form.withTransfer ? "settlements.withTransferHint" : "settlements.recordOnlyHint")}
          </p>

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

export default SettlementFormModal;
