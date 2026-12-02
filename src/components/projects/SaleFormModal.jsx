import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Modal from "../modals/Modal";
import FormInput from "../inputs/FormInput";
import Datepicker from "../inputs/Datepicker";
import DropDown from "../elements/DropDown";
import Button from "../btns/Button";
import CurrencyLabel from "../currencies/CurrencyLabel";
import AccountField from "../inputs/AccountField";
import CategoryPicker from "../categories/CategoryPicker";
import { createSale, updateSale } from "../../api/projectService";
import { addIncomse } from "../../api/incomseService";
import { useCurrencies } from "../../hooks/useCurrencies";
import { useBaseCurrency } from "../../hooks/usePreferences";
import { hasCurrency } from "../../utils/accounts/pockets";
import { isArchived } from "../../utils/accounts/accountList";
import { formatAmount } from "../../utils/currencies/amountFormat";
import { quotaMessage } from "../../utils/quota";
import { todayString } from "../../utils/transactions/transactionDate";
import {
  emptySaleForm, paymentFor, saleAmount, toSaleRequest, unitName, validatePaidNow, validateSaleForm, withItem,
} from "../../utils/projects/sales";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// A sale line (new, or sale given to edit): a client, an item × quantity × price, or a quick
// sale with a description. "Paid now" (new lines only) also records the payment: an income
// into the chosen account, linked to the project and the client.
const SaleFormModal = ({ project, sale, accounts = [], onClose }) => {
  const isEdit = Boolean(sale?.id);
  const queryClient = useQueryClient();
  const { codes } = useCurrencies();
  const baseCurrency = useBaseCurrency() || "";
  const clients = project.clients ?? [];
  const items = project.items ?? [];
  const today = todayString();
  const [form, setForm] = useState(() =>
    emptySaleForm(sale, today, { clientId: clients.length === 1 ? clients[0].id : "", currency: baseCurrency }));
  const [account, setAccount] = useState(null);
  const [category, setCategory] = useState("");
  const [error, setError] = useState("");

  const set = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError("");
  };
  const item = items.find((i) => i.id === form.itemId);
  const amount = saleAmount(form);
  // the payment goes into an open account that has the sale's currency
  const payAccounts = accounts.filter((a) => !isArchived(a) && hasCurrency(a, form.currency));

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["projects"] });
    queryClient.invalidateQueries({ queryKey: ["sales", project.id] });
  };
  const mutation = useMutation({
    mutationFn: async () => {
      const request = toSaleRequest(form);
      if (isEdit) return updateSale(project.id, sale.id, request);
      const saved = await createSale(project.id, request);
      if (form.paidNow) {
        try {
          await addIncomse(paymentFor(saved, {
            projectId: project.id, accountId: account.id, category, paidAmount: form.paidAmount,
            description: form.itemId ? item?.name : form.description,
          }));
        } catch {
          // the sale is saved; only the payment failed: say so, the user can add it as an income
          refresh();
          throw new Error("payment");
        }
        queryClient.invalidateQueries({ queryKey: ["transactions"] });
        queryClient.invalidateQueries({ queryKey: ["accounts"] });
      }
      return saved;
    },
    onSuccess: () => {
      refresh();
      onClose();
    },
    onError: (err) =>
      setError(err?.message === "payment" ? i18n.t("sales.paymentFailed") : quotaMessage(err) ?? i18n.t("sales.errorSave")),
  });

  const save = (e) => {
    e.preventDefault();
    const problem = validateSaleForm(form, today);
    if (problem) return setError(i18n.t(problem));
    const paidProblem = validatePaidNow(form);
    if (paidProblem) return setError(i18n.t(paidProblem));
    if (form.paidNow && !account) return setError(i18n.t("messages.chooseAccount"));
    if (form.paidNow && !category) return setError(i18n.t("messages.categoryRequired"));
    mutation.mutate();
  };

  const clientName = (id) => clients.find((c) => c.id === id)?.name ?? "";
  const itemName = (id) => (id ? items.find((i) => i.id === id)?.name ?? "" : i18n.t("sales.quickSale"));

  if (clients.length === 0) {
    return (
      <Modal isOpen onClose={onClose}>
        <div className={formStyles.formContainer}>
          <h2 className={formStyles.title}>{i18n.t("sales.newSale")}</h2>
          <p className={formStyles.hint}>{i18n.t("sales.needClient")}</p>
          <div className={formStyles.buttonContainer}>
            <Button variant="cancel" type="button" text={i18n.t("buttons.close")} onClick={onClose} />
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal isOpen onClose={onClose}>
      <div className={formStyles.formContainer}>
        <h2 className={formStyles.title}>{i18n.t(isEdit ? "sales.editSale" : "sales.newSale")}</h2>
        <form onSubmit={save} noValidate>
          <DropDown label={i18n.t("sales.clientField")} name="clientId" list={clients.map((c) => c.id)}
            value={clientName(form.clientId)} placeholder={i18n.t("sales.chooseClient")} renderItem={clientName}
            onChange={(e) => set("clientId", e.target.value)} />
          {items.length > 0 && (
            <DropDown label={i18n.t("sales.itemField")} name="itemId" list={["", ...items.map((i) => i.id)]}
              value={itemName(form.itemId)} renderItem={itemName}
              onChange={(e) => {
                setForm((prev) => withItem(prev, items.find((i) => i.id === e.target.value)));
                setError("");
              }} />
          )}
          <FormInput label={i18n.t(item ? "sales.descriptionOptional" : "sales.description")} name="description"
            value={form.description} maxLength={200} onChange={(e) => set("description", e.target.value)} />
          <div className={styles.pair}>
            <FormInput label={item ? `${i18n.t("sales.quantity")} (${unitName(item, i18n.t.bind(i18n))})` : i18n.t("sales.quantity")}
              name="quantity" type="number" min="0" step="any" value={form.quantity}
              onChange={(e) => set("quantity", e.target.value)} />
            <FormInput label={i18n.t("sales.unitPrice")} name="unitPrice" type="number" min="0" step="0.01"
              value={form.unitPrice} onChange={(e) => set("unitPrice", e.target.value)} />
          </div>
          <div className={styles.pair}>
            <DropDown label={i18n.t("sales.currency")} name="currency" list={codes}
              renderItem={(code) => <CurrencyLabel code={code} withName />} value={form.currency}
              onChange={(e) => { set("currency", e.target.value); setAccount(null); }} />
            <div>
              <label>{i18n.t("sales.date")}</label>
              <Datepicker value={form.date} max={today} onChange={(d) => set("date", d)} />
            </div>
          </div>
          <p className={styles.saleAmount}>
            {i18n.t("sales.amount")}: <strong>{form.currency ? formatAmount(amount, form.currency) : amount}</strong>
          </p>
          <FormInput label={i18n.t("sales.note")} name="note" value={form.note} maxLength={500}
            onChange={(e) => set("note", e.target.value)} />

          {!isEdit && (
            <label className={formStyles.checkbox}>
              <input type="checkbox" checked={form.paidNow} onChange={(e) => set("paidNow", e.target.checked)} />
              {i18n.t("sales.paidNow")}
            </label>
          )}
          {!isEdit && form.paidNow && (
            payAccounts.length === 0 ? (
              <p className={formStyles.hint}>{i18n.t("sales.noAccountInCurrency", { currency: form.currency || "—" })}</p>
            ) : (
              <>
                <FormInput label={i18n.t("sales.paidAmount")} name="paidAmount" type="number" min="0" step="0.01"
                  value={form.paidAmount} placeholder={form.currency ? formatAmount(amount, form.currency) : String(amount)}
                  onChange={(e) => set("paidAmount", e.target.value)} />
                {form.paidAmount !== "" && Number(form.paidAmount) > 0 && Number(form.paidAmount) < amount && (
                  <p className={`${formStyles.hint} ${styles.saleAmount}`}>
                    {i18n.t("sales.leftOnClient", { amount: formatAmount(amount - Number(form.paidAmount), form.currency) })}
                  </p>
                )}
                <AccountField label={i18n.t("sales.paidInto")} accounts={payAccounts} value={account}
                  onChange={(picked) => { setAccount(picked); setError(""); }} />
                <CategoryPicker type="incomse" value={category} onChange={(key) => { setCategory(key); setError(""); }} />
              </>
            )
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

export default SaleFormModal;
