import React from "react";
import DropDown from "../elements/DropDown";
import FormInput from "../inputs/FormInput";
import RateHint from "../exchange/RateHint";
import { useProjects } from "../../hooks/useProjects";
import i18n from "../../configuration/i18n";

// The "Paid to worker" field of the expense forms: shown only when the chosen project has workers.
// In the worker's currency the expense settles its own amount of his wage; in another currency
// the user types how much of his wage it settles (that is the exchange rate).
// value: { workerId, settledAmount }; onChange(patch)
const WorkerPicker = ({ projectId, value = {}, expenseCurrency, amount, onChange }) => {
  const { projects } = useProjects();
  const workers = projects.find((p) => p.id === projectId)?.workers ?? [];
  if (!projectId || workers.length === 0) return null;

  const worker = workers.find((w) => w.id === value.workerId);
  const nameOf = (id) => (id ? workers.find((w) => w.id === id)?.name ?? "" : i18n.t("workers.noWorker"));
  const other = Boolean(worker) && worker.currency && worker.currency !== expenseCurrency;

  return (
    <>
      <DropDown
        label={i18n.t("workers.paidTo")}
        name="workerId"
        list={["", ...workers.map((w) => w.id)]}
        value={nameOf(value.workerId)}
        placeholder={i18n.t("workers.noWorker")}
        renderItem={nameOf}
        onChange={(e) => onChange({ workerId: e.target.value, settledAmount: "" })}
      />
      {other && (
        <>
          <FormInput
            label={i18n.t("workers.settledAmount", { currency: worker.currency })}
            name="settledAmount"
            type="number"
            min="0"
            step="0.01"
            value={value.settledAmount ?? ""}
            onChange={(e) => onChange({ settledAmount: e.target.value })}
          />
          <RateHint from={expenseCurrency} to={worker.currency} amount={amount}
            onUse={(settledAmount) => onChange({ settledAmount })} />
        </>
      )}
    </>
  );
};

export default WorkerPicker;