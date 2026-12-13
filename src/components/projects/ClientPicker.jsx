import React from "react";
import DropDown from "../elements/DropDown";
import FormInput from "../inputs/FormInput";
import CurrencyLabel from "../currencies/CurrencyLabel";
import RateHint from "../exchange/RateHint";
import { useProjects } from "../../hooks/useProjects";
import i18n from "../../configuration/i18n";

// The "From client" field of the income forms: shown only when the chosen project has clients.
// The payment settles the client's debt in the income's currency; when his debt is in another
// currency, the user picks it and types how much of it this money settles (the exchange rate).
// value: { clientId, settledCurrency, settledAmount }; onChange(patch)
// amount: the income's amount, for the "at the last rate" hint
const ClientPicker = ({ projectId, value = {}, incomeCurrency, amount, onChange }) => {
  const { projects } = useProjects();
  const clients = projects.find((p) => p.id === projectId)?.clients ?? [];
  if (!projectId || clients.length === 0) return null;

  const client = clients.find((c) => c.id === value.clientId);
  const nameOf = (id) => (id ? clients.find((c) => c.id === id)?.name ?? "" : i18n.t("sales.noClient"));
  const debtCurrencies = [...new Set([incomeCurrency, ...(client?.amounts ?? []).map((a) => a.currency)])].filter(Boolean);
  const settledCurrency = value.settledCurrency || incomeCurrency;
  const other = Boolean(client) && settledCurrency && settledCurrency !== incomeCurrency;

  return (
    <>
      <DropDown
        label={i18n.t("sales.fromClient")}
        name="clientId"
        list={["", ...clients.map((c) => c.id)]}
        value={nameOf(value.clientId)}
        placeholder={i18n.t("sales.noClient")}
        renderItem={nameOf}
        onChange={(e) => onChange({ clientId: e.target.value, settledCurrency: "", settledAmount: "" })}
      />
      {client && debtCurrencies.length > 1 && (
        <DropDown
          label={i18n.t("sales.debtCurrency")}
          name="settledCurrency"
          list={debtCurrencies}
          value={settledCurrency}
          renderItem={(code) => <CurrencyLabel code={code} withName />}
          onChange={(e) => onChange({ settledCurrency: e.target.value === incomeCurrency ? "" : e.target.value })}
        />
      )}
      {other && (
        <FormInput
          label={i18n.t("sales.settledAmount", { currency: settledCurrency })}
          name="settledAmount"
          type="number"
          min="0"
          step="0.01"
          value={value.settledAmount ?? ""}
          onChange={(e) => onChange({ settledAmount: e.target.value })}
        />
      )}
      {other && (
        <RateHint from={incomeCurrency} to={settledCurrency} amount={amount}
          onUse={(settledAmount) => onChange({ settledAmount })} />
      )}
    </>
  );
};

export default ClientPicker;
