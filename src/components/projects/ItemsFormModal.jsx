import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Modal from "../modals/Modal";
import FormInput from "../inputs/FormInput";
import DropDown from "../elements/DropDown";
import Button from "../btns/Button";
import CurrencyLabel from "../currencies/CurrencyLabel";
import { updateItems } from "../../api/projectService";
import { useCurrencies } from "../../hooks/useCurrencies";
import { useBaseCurrency } from "../../hooks/usePreferences";
import { UNITS, emptyItem, itemRowsOf, toItemRequests, validateItems } from "../../utils/projects/sales";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// What a project sells (an hour of work, a trip, a can...), each with its unit, currency and
// usual price, saved as one list. An item used by a sale cannot be removed (409).
const ItemsFormModal = ({ project, onClose }) => {
  const queryClient = useQueryClient();
  const { codes } = useCurrencies();
  const baseCurrency = useBaseCurrency() || "";
  const [rows, setRows] = useState(() => {
    const start = itemRowsOf(project);
    return start.length ? start : [emptyItem(baseCurrency)];
  });
  const [error, setError] = useState("");

  const change = (index, field, value) => {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
    setError("");
  };

  const mutation = useMutation({
    mutationFn: () => updateItems(project.id, toItemRequests(rows)),
    onSuccess: (saved) => {
      queryClient.setQueryData(["projects", project.id], saved);
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      onClose();
    },
    onError: (err) => setError(i18n.t(err?.response?.status === 409 ? "sales.itemInUse" : "sales.errorSave")),
  });

  const save = (e) => {
    e.preventDefault();
    const problem = validateItems(rows);
    if (problem) return setError(i18n.t(problem));
    mutation.mutate();
  };

  return (
    <Modal isOpen onClose={onClose}>
      <div className={formStyles.formContainer}>
        <h2 className={formStyles.title}>{i18n.t("sales.editItems")}</h2>
        <p className={formStyles.hint}>{i18n.t("sales.itemsHint")}</p>
        <form onSubmit={save} noValidate>
          {rows.map((row, index) => (
            <fieldset key={row.id || `new-${index}`} className={styles.partnerRow}>
              <legend className={styles.partnerLegend}>{i18n.t("sales.item", { n: index + 1 })}</legend>
              <FormInput label={i18n.t("sales.itemName")} name={`name-${index}`} value={row.name} maxLength={100}
                onChange={(e) => change(index, "name", e.target.value)} />
              <div className={styles.pair}>
                <DropDown label={i18n.t("sales.unit")} name={`unit-${index}`} list={UNITS}
                  value={i18n.t(`sales.units.${row.unit}`)} renderItem={(u) => i18n.t(`sales.units.${u}`)}
                  onChange={(e) => change(index, "unit", e.target.value)} />
                {row.unit === "OTHER" && (
                  <FormInput label={i18n.t("sales.unitLabel")} name={`unitLabel-${index}`} value={row.unitLabel}
                    maxLength={20} onChange={(e) => change(index, "unitLabel", e.target.value)} />
                )}
              </div>
              <div className={styles.pair}>
                <FormInput label={i18n.t("sales.price")} name={`price-${index}`} type="number" min="0" step="0.01"
                  value={row.price} onChange={(e) => change(index, "price", e.target.value)} />
                <DropDown label={i18n.t("sales.currency")} name={`currency-${index}`} list={codes}
                  renderItem={(code) => <CurrencyLabel code={code} withName />} value={row.currency}
                  onChange={(e) => change(index, "currency", e.target.value)} />
              </div>
              <label className={formStyles.checkbox}>
                <input type="checkbox" checked={Boolean(row.trackStock)}
                  onChange={(e) => change(index, "trackStock", e.target.checked)} />
                {i18n.t("sales.trackStock")}
              </label>
              <button type="button" className={styles.linkButton}
                onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}>
                {i18n.t("sales.remove")}
              </button>
            </fieldset>
          ))}
          <div className={styles.actions}>
            <Button type="button" variant="secondary" text={i18n.t("sales.addItem")}
              onClick={() => setRows((prev) => [...prev, emptyItem(baseCurrency)])} />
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

export default ItemsFormModal;
