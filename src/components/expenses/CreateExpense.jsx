import React, { useState } from "react";
import Modal from "../modals/Modal";
import FormInput from "../../components/inputs/FormInput";
import AmountWithCurrency from "../inputs/AmountWithCurrency";
import { firstCurrency } from "../../utils/accounts/pockets";
import styles from "../../styles/components/expenses/createExpense.module.scss";
import Button from "../../components/btns/Button";
import { addExpense } from "../../api/expenseService";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import i18n from "../../configuration/i18n";
import { ImagePicker } from "../ImagePicker";
import CategoryPicker from "../categories/CategoryPicker";
import ProjectPicker from "../projects/ProjectPicker";
import PartnerPicker from "../projects/PartnerPicker";
import ItemPurchasePicker from "../projects/ItemPurchasePicker";
import { useProjects } from "../../hooks/useProjects";
import { purchaseFields, validatePurchase } from "../../utils/projects/sales";
import AccountField from "../inputs/AccountField";
import { createdAtFor, isFutureDay, todayString } from "../../utils/transactions/transactionDate.js";
import TransactionDateField from "../inputs/TransactionDateField.jsx";
import WorkerPicker from "../projects/WorkerPicker";
import { validateWorkerPay, workerPayFields } from "../../utils/projects/workers";

// currency: the currency of the account the money is in (empty = the account's first one)
// accounts: opened without an account (from a project's page), the user picks one of these
const CreateExpense = ({ isOpen, isClose, account: givenAccount, initialData, currency, accounts }) => {
  const [pickedAccount, setPickedAccount] = useState(null);
  const account = givenAccount ?? pickedAccount;
  const queryClient = useQueryClient();

  const [expenseData, setExpenseData] = useState({
    category: initialData?.category ?? "",
    amount: initialData?.amount ?? "", description: initialData?.description ?? "",
    image: null,
    projectId: initialData?.projectId ?? "",
    partnerId: initialData?.partnerId ?? "",
    itemId: "",
    quantity: "",
    costAmount: "",
    workerId: initialData?.workerId ?? "",
    settledAmount: "",
  });
  const [imageUrls, setImageUrls] = useState(null);
  // the save button waits for the image, or the row is saved without it
  const [imageUploading, setImageUploading] = useState(false);
  const [date, setDate] = useState(todayString);

  const [error, setError] = useState({ hasError: false, message: "" });

  const mutation = useMutation({
    mutationFn: addExpense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });

      isClose();
      setDate(todayString());
      setExpenseData({
        category: "",
        amount: "",
        description: "",
      });
    },
    onError: () => {
      setError({
        hasError: true,
        message: i18n.t("messages.errorCreateExpense"),
      });
    },
  });

  // the currency next to the amount: picked here, else the tab's, else the account's first
  const chosenCurrency = expenseData.currency || currency || initialData?.currency || firstCurrency(account);
  // the item bought, for its currency (stock bought in another currency needs its cost in the item's)
  const { projects } = useProjects();
  const itemCurrency = projects.find((p) => p.id === expenseData.projectId)?.items
    ?.find((i) => i.id === expenseData.itemId)?.currency;

  const workerCurrency = projects.find((p) => p.id === expenseData.projectId)?.workers
    ?.find((w) => w.id === expenseData.workerId)?.currency;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setExpenseData({ ...expenseData, [name]: value });
    setError({ hasError: false, message: "" });
  };

  const handleCreateExpense = async (e) => {
    e.preventDefault();
    if (!handleValidation()) return;
    const finalExpenseData = {
      ...expenseData,
      ...purchaseFields(expenseData, itemCurrency, chosenCurrency),
      ...workerPayFields(expenseData, workerCurrency, chosenCurrency),
      account: { id: account?.id || "" },
      currency: chosenCurrency,
      image: imageUrls || null,
      createdAt: createdAtFor(date),
    };
    // 3. تنفيذ الـ Mutation
    setExpenseData(finalExpenseData);
    mutation.mutate(finalExpenseData);
  };

  const handleValidation = () => {
    if (!account) {
      setError({ hasError: true, message: i18n.t("messages.chooseAccount") });
      return false;
    }
    if (!expenseData.amount || parseFloat(expenseData.amount) <= 0) {
      setError({ hasError: true, message: i18n.t("messages.amountless") });
      return false;
    }
    if (!expenseData.category) {
      setError({ hasError: true, message: i18n.t("messages.categoryRequired") });
      return false;
    }
    const purchaseProblem = validatePurchase(expenseData, itemCurrency, chosenCurrency);
    if (purchaseProblem) {
      setError({ hasError: true, message: i18n.t(purchaseProblem) });
      return false;
    }
    const workerProblem = validateWorkerPay(expenseData, workerCurrency, chosenCurrency);
    if (workerProblem) {
      setError({ hasError: true, message: i18n.t(workerProblem) });
      return false;
    }
    if (isFutureDay(date)) {
      setError({ hasError: true, message: i18n.t("transactionDate.future") })
      return false;
    }
    return true;
  };


  const handleCategoryChange = (key) => {
    setExpenseData((prev) => ({ ...prev, category: key }));
  };

  return (
    <div className={styles.createExpenseContainer}>
      <Modal isOpen={isOpen} onClose={isClose}>
        <div className={styles.formContainer}>
          <h2>{i18n.t("createExpense.title")}</h2>
          <form onSubmit={handleCreateExpense}>
            {!givenAccount && accounts && (
              <div className={styles.inputContainer}>
                <AccountField label={i18n.t("createExpense.account")} accounts={accounts} value={account}
                  onChange={(picked) => {
                    setPickedAccount(picked);
                    setError({ hasError: false, message: "" });
                    // the currency belongs to the account: the new account's first one
                    setExpenseData((prev) => ({ ...prev, currency: "" }));
                  }} />
              </div>
            )}
            <div className={styles.inputContainer}>
              <AmountWithCurrency
                label={i18n.t("createExpense.amount")}
                placeholder={i18n.t("placeholder.amount")}
                value={expenseData.amount}
                onChange={handleInputChange}
                account={account}
                currency={chosenCurrency}
                onCurrencyChange={(code) => setExpenseData((prev) => ({ ...prev, currency: code }))}
              />
            </div>
            <div>
              <CategoryPicker type="expense" value={expenseData.category} onChange={handleCategoryChange} />
            </div>
            <ProjectPicker value={expenseData.projectId} onChange={(id) => setExpenseData((prev) => ({ ...prev, projectId: id, partnerId: "", itemId: "", workerId: "", settledAmount: "" }))} />
            <PartnerPicker kind="expense" projectId={expenseData.projectId} value={expenseData.partnerId ?? ""}
              onChange={(id) => setExpenseData((prev) => ({ ...prev, partnerId: id }))} />
            <ItemPurchasePicker projectId={expenseData.projectId} value={expenseData} expenseCurrency={chosenCurrency} amount={expenseData.amount}
              onChange={(patch) => { setExpenseData((prev) => ({ ...prev, ...patch })); setError({ hasError: false, message: "" }); }} />
            <WorkerPicker projectId={expenseData.projectId} value={expenseData} expenseCurrency={chosenCurrency} amount={expenseData.amount}
              onChange={(patch) => { setExpenseData((prev) => ({ ...prev, ...patch })); setError({ hasError: false, message: "" }); }} />
            <TransactionDateField className={styles.inputContainer} value={date} onChange={setDate} />

            <div className={styles.inputContainer}>
              <FormInput
                label={i18n.t("createExpense.description")}
                placeholder={i18n.t("placeholder.description")}
                name="description"
                type="text"
                value={expenseData.description}
                onChange={handleInputChange}
              />
            </div>
            <div>
              {error.hasError && (
                <p style={{ color: "red" }}>{error.message}</p>
              )}
            </div>
            <div>
              <ImagePicker value={imageUrls} onImageChange={setImageUrls} onUploadingChange={setImageUploading} />
            </div>
            <div className={styles.buttonContainer}>
              <Button
                variant="primary"
                text={
                  imageUploading
                    ? i18n.t("imageUpload.uploading")
                    : mutation.isPending
                      ? i18n.t("buttons.loading")
                      : i18n.t("buttons.createExpense")
                }
                type="submit"
                disabled={mutation.isPending || imageUploading}
              />
              <Button
                variant="cancel"
                text={i18n.t("buttons.cancel")}
                onClick={isClose}
                type="button"
              />
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
};

export default CreateExpense;