import React, { useEffect, useState } from "react";
import Modal from "../modals/Modal";
import FormInput from "../../components/inputs/FormInput";
import styles from "../../styles/components/incomes/createIncome.module.scss";
import Button from "../../components/btns/Button";
import { updateExpense, getExpenseById } from "../../api/expenseService";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAccounts } from "../../api/accountService";
import AmountWithCurrency from "../inputs/AmountWithCurrency";
import { firstCurrency } from "../../utils/accounts/pockets";
import i18n from "../../configuration/i18n";
import Datepicker from "../inputs/Datepicker";
import { ImagePicker } from "../ImagePicker";
import CategoryPicker from "../categories/CategoryPicker";
import ProjectPicker from "../projects/ProjectPicker";
import PartnerPicker from "../projects/PartnerPicker";
import ItemPurchasePicker from "../projects/ItemPurchasePicker";
import { useProjects } from "../../hooks/useProjects";
import { purchaseFields, validatePurchase } from "../../utils/projects/sales";
import WorkerPicker from "../projects/WorkerPicker";
import { validateWorkerPay, workerPayFields } from "../../utils/projects/workers";

const UpdateExpense = ({ isOpen, isClose, expense }) => {
  const [expwnseData, setExpenseData] = useState({
    account: { id: "" },
    category: "",
    amount: "",
    description: "",
    createdAt: "",
    image: null,
  });
  // the save button waits for the image, or the row is saved without it
  const [imageUploading, setImageUploading] = useState(false);
  const [error, setError] = useState({ hasError: false, message: "" });
  const queryClient = useQueryClient();
  // the record's account, for the currencies it can be in
  const { data: accountsData } = useQuery({ queryKey: ["accounts"], queryFn: getAccounts });
  const recordAccount = accountsData?.accounts?.find((a) => a.id === expwnseData.account?.id);
  const { projects } = useProjects();
  const nutation = useMutation({
    mutationFn: (data) => updateExpense(expense.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });

      isClose();
      setExpenseData({ account: { id: "" }, category: "", amount: "" });
    },
    onError: () => {
      setError({
        hasError: true,
        message: i18n.t("messages.errorUpdateExpenses"),
      });
    },
  });
  useEffect(() => {
    const fetchAccount = async () => {
      if (isOpen && expense && expense?.id) {
        try {
          const data = await getExpenseById(expense.id);
          if (data) {
            setExpenseData({
              ...data,
              account: { id: data.account?.id || "" },
              category: data.category || "",
              amount: data.amount || "",
              // the record keeps its currency; without it the backend would move it to the account's first one
              currency: data.currency,
              description: data.description || "",
              image: data.image || null,
            });
          }
          isOpen == false;
        } catch (err) {
          console.error("Error fetching expense:", err);
        }
      }
    };

    fetchAccount();
    return () => {
      setExpenseData({ account: { id: "" }, category: "", amount: "" });
    };
  }, [isOpen, expense]);

  const handleUpdateExpense = async (e) => {
    e.preventDefault(); // avoid form submission causing page reload
    const expenseCurrency = expwnseData.currency || firstCurrency(recordAccount);
    const itemCurrency = projects.find((p) => p.id === expwnseData.projectId)?.items
      ?.find((i) => i.id === expwnseData.itemId)?.currency;
    const workerCurrency = projects.find((p) => p.id === expwnseData.projectId)?.workers
      ?.find((w) => w.id === expwnseData.workerId)?.currency;
    const purchaseProblem = validatePurchase(expwnseData, itemCurrency, expenseCurrency)
      || validateWorkerPay(expwnseData, workerCurrency, expenseCurrency);
    if (purchaseProblem) {
      setError({ hasError: true, message: i18n.t(purchaseProblem) });
      return;
    }
    nutation.mutate({
      ...expwnseData,
      ...purchaseFields(expwnseData, itemCurrency, expenseCurrency),
      ...workerPayFields(expwnseData, workerCurrency, expenseCurrency),
    });
    isClose(false);
  };
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setExpenseData({ ...expwnseData, [name]: value });
    setError({ hasError: false, message: "" }); // Clear error on input change
  };


  return (
    <div className={styles.createIncomseContainer}>
      <Modal isOpen={isOpen} onRequestClose={isClose}>
        <div className={styles.formContainer}>
          <h2>{i18n.t("updateExpense.title")}</h2>
          <form>
            <div className={styles.inputContainer}>
              <AmountWithCurrency
                label={i18n.t("updateExpense.amount")}
                placeholder={i18n.t("placeholder.amount")}
                value={expwnseData.amount}
                onChange={handleInputChange}
                account={recordAccount}
                currency={expwnseData.currency || firstCurrency(recordAccount)}
                onCurrencyChange={(code) => setExpenseData((prev) => ({ ...prev, currency: code }))}
                showAvailable={false}
              />
            </div>
            <div>
              <CategoryPicker
                type="expense"
                value={expwnseData.category}
                onChange={(key) => setExpenseData((prev) => ({ ...prev, category: key }))}
              />
            </div>
            <ProjectPicker value={expwnseData.projectId ?? ""} onChange={(id) => setExpenseData((prev) => ({ ...prev, projectId: id, partnerId: "", itemId: "", workerId: "", settledAmount: "" }))} />
            <PartnerPicker kind="expense" projectId={expwnseData.projectId} value={expwnseData.partnerId ?? ""}
              onChange={(id) => setExpenseData((prev) => ({ ...prev, partnerId: id }))} />
            <ItemPurchasePicker projectId={expwnseData.projectId} value={expwnseData}
              expenseCurrency={expwnseData.currency || firstCurrency(recordAccount)} amount={expwnseData.amount}
              onChange={(patch) => { setExpenseData((prev) => ({ ...prev, ...patch })); setError({ hasError: false, message: "" }); }} />
            <WorkerPicker projectId={expwnseData.projectId} value={expwnseData}
              expenseCurrency={expwnseData.currency || firstCurrency(recordAccount)} amount={expwnseData.amount}
              onChange={(patch) => { setExpenseData((prev) => ({ ...prev, ...patch })); setError({ hasError: false, message: "" }); }} />
            <div className={styles.inputContainer}>
              <FormInput
                label={i18n.t("updateExpense.description")}
                placeholder={i18n.t("placeholder.description")}
                name="description"
                type="text"
                value={expwnseData.description}
                onChange={handleInputChange}
              />
            </div>
            <div className={styles.inputContainer}>
              <p>{i18n.t("updateExpense.createdAt")}:</p>
              <Datepicker
                placeholder={i18n.t("placeholder.date")}
                name="createdAt"
                value={expwnseData.createdAt}
                onChange={(date) => {
                  const localDateTime = `${date}T00:00:00.000Z`;
                  setExpenseData((prev) => ({
                    ...prev,
                    createdAt: localDateTime,
                  }));
                  setError({ hasError: false, message: "" });
                }}
              />
            </div>
            <div className={styles.inputContainer}>
              <ImagePicker value={expwnseData.image} onUploadingChange={setImageUploading}
                onImageChange={(image) => setExpenseData((prev) => ({ ...prev, image }))} />
            </div>
            <div>
              {error.hasError && (
                <p style={{ color: "red" }}>{error.message}</p>
              )}
            </div>
            <div className={styles.buttonContainer}>
              <Button
                variant="primary"
                text={
                  imageUploading
                    ? i18n.t("imageUpload.uploading")
                    : nutation.isPending
                      ? i18n.t("buttons.loading")
                      : i18n.t("buttons.updateExpense")
                }
                type="submit"
                disabled={nutation.isPending || imageUploading}
                onClick={handleUpdateExpense}
              />
              <Button
                variant="cancel"
                text={i18n.t("buttons.cancel")}
                onClick={isClose}
              />
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
};
export default UpdateExpense;
