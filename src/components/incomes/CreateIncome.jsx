import React, { useState } from "react";
import Modal from "../modals/Modal";
import FormInput from "../../components/inputs/FormInput";
import AmountWithCurrency from "../inputs/AmountWithCurrency";
import { firstCurrency } from "../../utils/accounts/pockets";
import styles from "../../styles/components/incomes/createIncome.module.scss";
import Button from "../../components/btns/Button";
import { addIncomse } from "../../api/incomseService";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import i18n from "../../configuration/i18n";
import { ImagePicker } from "../ImagePicker";
import CategoryPicker from "../categories/CategoryPicker";
import ProjectPicker from "../projects/ProjectPicker";
import PartnerPicker from "../projects/PartnerPicker";
import ClientPicker from "../projects/ClientPicker";
import { clientFields, validateClientPayment } from "../../utils/projects/sales";
import AccountField from "../inputs/AccountField";
import { createdAtFor, isFutureDay, todayString } from "../../utils/transactions/transactionDate.js";
import TransactionDateField from "../inputs/TransactionDateField.jsx";

// currency: the currency of the account the money is in (empty = the account's first one)
// accounts: opened without an account (from a project's page), the user picks one of these
const CreateIncomse = ({ isOpen, isClose, account: givenAccount, initialData, currency, accounts }) => {
  const [pickedAccount, setPickedAccount] = useState(null);
  const account = givenAccount ?? pickedAccount;
  const queryClient = useQueryClient();
  const [incomseData, setIncomseData] = useState({
    category: initialData?.category ?? "",
    amount: initialData?.amount ?? "",
    description: initialData?.description ?? "",
    image: null,
    projectId: initialData?.projectId ?? "",
    partnerId: initialData?.partnerId ?? "",
    clientId: initialData?.clientId ?? "",
    settledCurrency: "",
    settledAmount: "",
  });
  const [imageUrls, setImageUrls] = useState(null);
  // the save button waits for the image, or the row is saved without it
  const [imageUploading, setImageUploading] = useState(false);
  const [date, setDate] = useState(todayString);
  const [error, setError] = useState({ hasError: false, message: "" });

  const nutation = useMutation({
    mutationFn: addIncomse,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });

      isClose();
      setDate(todayString());
      setIncomseData({ category: "", amount: "", description: "" });
    },
    onError: () => {
      setError({
        hasError: true,
        message: i18n.t("messages.errorCreateIncomse"),
      });
    }

  });

  const handleCreateIncomse = async (e) => {
    e.preventDefault(); // avoid form submission causing page reload
    if (!handleValidation()) return; // Stop if validation fails;
    // Implement the logic to create an incomse using the API
    nutation.mutate({
      ...incomseData,
      ...clientFields(incomseData, chosenCurrency),
      account: { id: account?.id || "" },
      currency: chosenCurrency,
      image: imageUrls || null,
      createdAt: createdAtFor(date),
    });
  };

  // the currency next to the amount: picked here, else the tab's, else the account's first
  const chosenCurrency = incomseData.currency || currency || initialData?.currency || firstCurrency(account);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setIncomseData({ ...incomseData, [name]: value });
    setError({ hasError: false, message: "" }); // Clear error on input change
  };
  const handleValidation = () => {
    if (!account) {
      setError({ hasError: true, message: i18n.t("messages.chooseAccount") });
      return false;
    }
    if (!incomseData.amount || parseFloat(incomseData.amount) <= 0) {
      setError({
        hasError: true,
        message: i18n.t("messages.amountless"),
      });
      return false;
    }
    if (!incomseData.category) {
      setError({ hasError: true, message: i18n.t("messages.categoryRequired") });
      return false;
    }
    const clientProblem = validateClientPayment(incomseData, chosenCurrency);
    if (clientProblem) {
      setError({ hasError: true, message: i18n.t(clientProblem) });
      return false;
    }
    if (isFutureDay(date)) {
      setError({ hasError: true, message: i18n.t("transactionDate.future") });
      return false;
    }
    return true;
  };

  const handleCategoryChange = (key) => {
    setIncomseData((prev) => ({ ...prev, category: key }));
  };
  return (
    <div className={styles.createIncomseContainer}>
      <Modal isOpen={isOpen} onClose={isClose}>
        <div className={styles.formContainer}>
          <h2>{i18n.t("createIncomse.title")}</h2>
          <form>
            {!givenAccount && accounts && (
              <div className={styles.inputContainer}>
                <AccountField label={i18n.t("createIncomse.account")} accounts={accounts} value={account}
                  onChange={(picked) => {
                    setPickedAccount(picked);
                    setError({ hasError: false, message: "" });
                    // the currency belongs to the account: the new account's first one
                    setIncomseData((prev) => ({ ...prev, currency: "" }));
                  }} />
              </div>
            )}
            <div className={styles.inputContainer}>
              <AmountWithCurrency
                label={i18n.t("createIncomse.amount")}
                placeholder={i18n.t("placeholder.amount")}
                value={incomseData.amount}
                onChange={handleInputChange}
                account={account}
                currency={chosenCurrency}
                onCurrencyChange={(code) => setIncomseData((prev) => ({ ...prev, currency: code }))}
              />
            </div>
            <div>
              <CategoryPicker type="incomse" value={incomseData.category} onChange={handleCategoryChange} />
            </div>
            <ProjectPicker value={incomseData.projectId} onChange={(id) => setIncomseData((prev) => ({ ...prev, projectId: id, partnerId: "", clientId: "" }))} />
            <PartnerPicker kind="incomse" projectId={incomseData.projectId} value={incomseData.partnerId ?? ""}
              onChange={(id) => setIncomseData((prev) => ({ ...prev, partnerId: id }))} />
            <ClientPicker projectId={incomseData.projectId} value={incomseData} incomeCurrency={chosenCurrency} amount={incomseData.amount}
              onChange={(patch) => { setIncomseData((prev) => ({ ...prev, ...patch })); setError({ hasError: false, message: "" }); }} />
            <TransactionDateField className={styles.inputContainer} value={date} onChange={setDate} />
            <div className={styles.inputContainer}>
              <FormInput
                label={i18n.t("createIncomse.description")}
                placeholder={i18n.t("placeholder.description")}
                name="description"
                type="text"
                value={incomseData.description}
                onChange={handleInputChange}
              />
            </div>
            <div>
              <ImagePicker value={imageUrls} onImageChange={setImageUrls} onUploadingChange={setImageUploading} />
            </div>
            <div>
              {error.hasError && <p style={{ color: "red" }}>{error.message}</p>}
            </div>
            <div className={styles.buttonContainer}>
              <Button
                variant="primary"
                text={imageUploading
                  ? i18n.t("imageUpload.uploading")
                  : nutation.isPending ? i18n.t("buttons.loading") : i18n.t("buttons.createIncomse")}
                type="submit"
                disabled={nutation.isPending || imageUploading}
                onClick={handleCreateIncomse}
              />
              <Button variant="cancel" text={i18n.t("buttons.cancel")} onClick={isClose} />
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
};

export default CreateIncomse;
