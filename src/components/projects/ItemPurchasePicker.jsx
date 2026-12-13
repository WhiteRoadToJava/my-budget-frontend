import React from "react";
import DropDown from "../elements/DropDown";
import FormInput from "../inputs/FormInput";
import RateHint from "../exchange/RateHint";
import { useProjects } from "../../hooks/useProjects";
import { unitName } from "../../utils/projects/sales";
import i18n from "../../configuration/i18n";

// The "Stock bought" field of the expense forms: shown only when the chosen project has items.
// Choosing an item asks how many units; when the money went out in another currency than the
// item's, also what they cost in the item's currency (that is the exchange rate).
// value: { itemId, quantity, costAmount }; onChange(patch)
// amount: the expense's amount, for the "at the last rate" hint
const ItemPurchasePicker = ({ projectId, value = {}, expenseCurrency, amount, onChange }) => {
  const { projects } = useProjects();
  const items = projects.find((p) => p.id === projectId)?.items ?? [];
  if (!projectId || items.length === 0) return null;

  const item = items.find((i) => i.id === value.itemId);
  const nameOf = (id) => (id ? items.find((i) => i.id === id)?.name ?? "" : i18n.t("sales.noItem"));
  const t = (key) => i18n.t(key);

  return (
    <>
      <DropDown
        label={i18n.t("sales.boughtItem")}
        name="itemId"
        list={["", ...items.map((i) => i.id)]}
        value={nameOf(value.itemId)}
        placeholder={i18n.t("sales.noItem")}
        renderItem={nameOf}
        onChange={(e) => onChange({ itemId: e.target.value, quantity: "", costAmount: "" })}
      />
      {item && (
        <FormInput
          label={`${i18n.t("sales.boughtQuantity")} (${unitName(item, t)})`}
          name="quantity"
          type="number"
          min="0"
          step="any"
          value={value.quantity ?? ""}
          onChange={(e) => onChange({ quantity: e.target.value })}
        />
      )}
      {item && item.currency && item.currency !== expenseCurrency && (
        <FormInput
          label={i18n.t("sales.costIn", { currency: item.currency })}
          name="costAmount"
          type="number"
          min="0"
          step="0.01"
          value={value.costAmount ?? ""}
          onChange={(e) => onChange({ costAmount: e.target.value })}
        />
      )}
      {item && item.currency && item.currency !== expenseCurrency && (
        <RateHint from={expenseCurrency} to={item.currency} amount={amount}
          onUse={(costAmount) => onChange({ costAmount })} />
      )}
    </>
  );
};

export default ItemPurchasePicker;
