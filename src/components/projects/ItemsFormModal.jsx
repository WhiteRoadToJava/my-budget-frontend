import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Modal from "../modals/Modal";
import FormInput from "../inputs/FormInput";
import DropDown from "../elements/DropDown";
import CurrencyLabel from "../currencies/CurrencyLabel";
import RowFormButtons from "./RowFormButtons";
import { updateItems } from "../../api/projectService";
import { useCurrencies } from "../../hooks/useCurrencies";
import { useBaseCurrency } from "../../hooks/usePreferences";
import { useOneRow } from "../../hooks/useOneRow";
import { duplicateFromServer, sameNameAs } from "../../utils/lists/names";
import { UNITS, emptyItem, itemRowsOf, toItemRequests, validateItems } from "../../utils/projects/sales";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// One thing the project sells (an hour of work, a trip, a can...): add (editId null) or edit,
// with its unit, currency and usual price. The server saves the items as one list,
// so the whole list is sent with this item changed. An item used by a sale cannot be removed (409).
const ItemsFormModal = ({ project, editId = null, onClose }) => {
  const queryClient = useQueryClient();
  const { codes } = useCurrencies();
  const baseCurrency = useBaseCurrency() || "";
  const { rows, row, index, isNew, change: setField, without } = useOneRow(itemRowsOf(project), editId,
    () => emptyItem(baseCurrency));
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState("");

  const change = (field, value) => {
    setField(field, value);
    setError("");
    if (field === "name") setNameError("");
  };

  const mutation = useMutation({
    mutationFn: (list) => updateItems(project.id, toItemRequests(list)),
    onSuccess: (saved) => {
      queryClient.setQueryData(["projects", project.id], saved);
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      onClose();
    },
    onError: (err) => {
      const repeated = duplicateFromServer(err);
      if (repeated !== null) return setError(i18n.t("rowForm.duplicate", { name: repeated }));
      setError(i18n.t(err?.response?.status === 409 ? "sales.itemInUse" : "sales.errorSave"));
    },
  });

  const save = (e) => {
    e.preventDefault();
    const problem = validateItems(rows);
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
          {isNew ? i18n.t("rowForm.newItem") : i18n.t("rowForm.edit", { name: row.name })}
        </h2>
        {isNew && <p className={formStyles.hint}>{i18n.t("sales.itemsHint")}</p>}
        <form onSubmit={save} noValidate>
          <FormInput label={i18n.t("sales.itemName")} name="name" error={nameError} value={row.name} maxLength={100} autoFocus={isNew}
            onChange={(e) => change("name", e.target.value)} />
          <div className={styles.pair}>
            <FormInput label={i18n.t("sales.price")} name="price" type="number" min="0" step="0.01"
              value={row.price} onChange={(e) => change("price", e.target.value)} />
            <DropDown label={i18n.t("sales.currency")} name="currency" list={codes}
              renderItem={(code) => <CurrencyLabel code={code} withName />} value={row.currency}
              onChange={(e) => change("currency", e.target.value)} />
          </div>
          <div className={styles.pair}>
            <DropDown label={i18n.t("sales.unit")} name="unit" list={UNITS}
              value={i18n.t(`sales.units.${row.unit}`)} renderItem={(u) => i18n.t(`sales.units.${u}`)}
              onChange={(e) => change("unit", e.target.value)} />
            {row.unit === "OTHER" && (
              <FormInput label={i18n.t("sales.unitLabel")} name="unitLabel" value={row.unitLabel}
                maxLength={20} onChange={(e) => change("unitLabel", e.target.value)} />
            )}
          </div>
          <label className={formStyles.checkbox}>
            <input type="checkbox" checked={Boolean(row.trackStock)}
              onChange={(e) => change("trackStock", e.target.checked)} />
            {i18n.t("sales.trackStock")}
          </label>

          {error && <p className={formStyles.errorMessage} role="alert">{error}</p>}
          <RowFormButtons isNew={isNew} busy={mutation.isPending} onCancel={onClose} onDelete={remove} />
        </form>
      </div>
    </Modal>
  );
};

export default ItemsFormModal;
