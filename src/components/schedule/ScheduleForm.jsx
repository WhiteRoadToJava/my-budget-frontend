import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Modal from "../modals/Modal";
import FormInput from "../inputs/FormInput";
import AmountWithCurrency from "../inputs/AmountWithCurrency";
import CurrencySelect from "../inputs/CurrencySelect";
import AccountField from "../inputs/AccountField";
import Datepicker from "../inputs/Datepicker";
import CategoryPicker from "../categories/CategoryPicker";
import LabeledDropDown from "../debts/LabeledDropDown";
import Button from "../btns/Button";
import { addSchedule, updateSchedule } from "../../api/scheduleService";
import { useCategories } from "../../hooks/useCategories";
import { useDefaultAccount } from "../../hooks/usePreferences";
import { firstCurrency, hasCurrency, pocketsOf } from "../../utils/accounts/pockets";
import {
  INTERVALS, emptyScheduleForm, formToCreateRequest, formToUpdateRequest, receivedOf, scheduleToForm,
  todayDay, validateScheduleForm,
} from "../../utils/schedules/scheduleForm";
import { quotaMessage } from "../../utils/quota";
import styles from "../../styles/components/schedule/createdScheduledExpense.module.scss";
import sheet from "../../styles/components/forms/formSheet.module.scss";
import i18n from "../../configuration/i18n";
import RateHint from "../exchange/RateHint";

const currenciesOf = (account) => pocketsOf(account).map((p) => p.currency);

// One form for every schedule: new (type) or edit (schedule), income, expense, transfer,
// and the debt payments made on a debt's page (edit only: amount, account, interval, date).
// Rendered by the parent only while open, so every opening starts fresh.
// onSaved(schedule): the saved schedule, as the server returns it.
const ScheduleForm = ({ type, schedule, accounts = [], onClose, onSaved }) => {
  const isNew = !schedule;
  const kind = schedule?.transactionType ?? type;
  const categoryType = kind === "INCOMSE" ? "incomse" : "expense";
  const queryClient = useQueryClient();
  const { find } = useCategories();
  const defaultAccount = useDefaultAccount(accounts);
  const [form, setForm] = useState(() => (isNew ? emptyScheduleForm(type) : scheduleToForm(schedule)));
  const [error, setError] = useState(null);

  // a new schedule starts on the default account, in its first currency
  const sourceId = form.sourceAccountId || (isNew ? defaultAccount?.id ?? "" : "");
  const sourceAccount = accounts.find((a) => a.id === sourceId);
  const destinationAccount = accounts.find((a) => a.id === form.destinationAccountId);
  const current = {
    ...form,
    sourceAccountId: sourceId,
    sourceCurrency: form.sourceCurrency || firstCurrency(sourceAccount),
    destinationCurrency: form.destinationCurrency || firstCurrency(destinationAccount),
  };
  const sameCurrency = current.sourceCurrency === current.destinationCurrency;

  const set = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setError(null);
  };

  const chooseSource = (account) => {
    // another account starts in its first currency; a transfer receiver keeps its own
    set({ sourceAccountId: account?.id ?? "", sourceCurrency: firstCurrency(account) });
  };

  const chooseDestination = (account) => {
    // the sent currency when the other account has it, else another one
    const codes = currenciesOf(account);
    const same = account?.id === sourceId;
    const currency = !same && hasCurrency(account, current.sourceCurrency)
      ? current.sourceCurrency
      : codes.find((c) => c !== current.sourceCurrency) ?? codes[0] ?? "";
    set({ destinationAccountId: account?.id ?? "", destinationCurrency: currency });
  };

  const mutation = useMutation({
    mutationFn: (request) => (isNew ? addSchedule(request) : updateSchedule(schedule.id, request)),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
      onSaved?.(saved);
      onClose();
    },
    onError: (err) => setError(quotaMessage(err)
      ?? i18n.t(isNew ? "messages.errorCreateSchedule" : "messages.errorUpdateSchedule")),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    // a category saved as text by the old form is not one of the user's categories
    const checked = { ...current, category: find(current.category, categoryType) ? current.category : "" };
    const key = validateScheduleForm(checked, { isNew });
    if (key) {
      setError(i18n.t(key));
      return;
    }
    mutation.mutate(isNew ? formToCreateRequest(checked) : formToUpdateRequest(checked));
  };

  const title = isNew ? i18n.t(`scheduleForm.new.${kind}`) : i18n.t("scheduleForm.edit");

  return (
    <Modal isOpen onClose={onClose}>
      <div className={styles.formContainer}>
        <h2 className={styles.title}>{title}</h2>
        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.inputContainer}>
            <FormInput
              label={i18n.t("createSchedule.name")}
              placeholder={i18n.t("placeholder.name")}
              name="name"
              type="text"
              value={form.name}
              onChange={(e) => set({ name: e.target.value })}
            />
          </div>

          <div className={styles.inputContainer}>
            <AccountField
              label={i18n.t(kind === "TRANSFER" ? "scheduleForm.fromAccount" : "scheduleInfo.account")}
              accounts={accounts}
              value={sourceAccount ?? null}
              onChange={chooseSource}
            />
          </div>

          <div className={styles.inputContainer}>
            {kind === "DEBT_PAYMENT" ? (
              // a debt payment is in the debt's currency
              <FormInput
                label={`${i18n.t("createSchedule.amount")} (${schedule?.sourceCurrency ?? ""})`}
                name="amountSend"
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={(e) => set({ amount: e.target.value })}
              />
            ) : (
              <AmountWithCurrency
                label={i18n.t(kind === "TRANSFER" ? "scheduleForm.amountSent" : "createSchedule.amount")}
                name="amountSend"
                value={form.amount}
                onChange={(e) => set({ amount: e.target.value })}
                account={sourceAccount}
                currency={current.sourceCurrency}
                onCurrencyChange={(code) => set({ sourceCurrency: code })}
                showAvailable={false}
              />
            )}
          </div>

          {kind === "TRANSFER" && (
            <>
              <div className={styles.inputContainer}>
                <AccountField
                  label={i18n.t("scheduleForm.toAccount")}
                  accounts={accounts}
                  value={destinationAccount ?? null}
                  onChange={chooseDestination}
                />
              </div>

              {/* what arrives, in the receiving account's currency */}
              <div className={styles.inputContainer}>
                <div className={sheet.field}>
                  <span className={sheet.label}>{i18n.t("scheduleForm.amountReceived")}</span>
                  <div className={sheet.money}>
                    <input type="number" readOnly aria-label={i18n.t("scheduleForm.amountReceived")}
                      value={receivedOf(current)} />
                    <CurrencySelect currencies={currenciesOf(destinationAccount)} value={current.destinationCurrency}
                      label={i18n.t("scheduleForm.amountReceived")}
                      onChange={(code) => set({ destinationCurrency: code })} />
                  </div>
                </div>
              </div>

              {!sameCurrency && (
                <div className={styles.inputContainer}>
                  <FormInput
                    label={`${i18n.t("createTransfer.exchangeRate")} (1 ${current.sourceCurrency} = ? ${current.destinationCurrency})`}
                    name="exChangeRate"
                    type="number"
                    step="any"
                    value={form.rate}
                    onChange={(e) => set({ rate: e.target.value })}
                  />
                  <RateHint from={current.sourceCurrency} to={current.destinationCurrency}
                    onUse={(rate) => set({ rate })} />
                </div>
              )}
            </>
          )}

          <div className={styles.inputContainer}>
            <LabeledDropDown
              label={i18n.t("createSchedule.interval")}
              name="interval"
              options={INTERVALS}
              value={form.interval}
              onChange={(value) => set({ interval: value })}
            />
          </div>

          <div className={styles.inputContainer}>
            <label>{i18n.t(isNew ? "scheduleForm.firstDate" : "createSchedule.nextExecutionDate")}</label>
            <Datepicker value={form.day} onChange={(day) => set({ day })} min={isNew ? todayDay() : undefined} />
          </div>

          {(kind === "INCOMSE" || kind === "EXPENSE") && (
            <div className={styles.inputContainer}>
              <CategoryPicker type={categoryType} value={form.category} onChange={(key) => set({ category: key })} />
            </div>
          )}

          <div className={styles.inputContainer}>
            <FormInput
              label={i18n.t("createSchedule.description")}
              name="description"
              type="textarea"
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
            />
          </div>

          {error && <p className={styles.errorMessage} role="alert">{error}</p>}

          <div className={styles.buttonContainer}>
            <Button
              variant="primary"
              text={mutation.isPending ? i18n.t("buttons.loading") : i18n.t("buttons.save")}
              type="submit"
              disabled={mutation.isPending}
            />
            <Button variant="cancel" text={i18n.t("buttons.cancel")} onClick={onClose} type="button" />
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default ScheduleForm;
