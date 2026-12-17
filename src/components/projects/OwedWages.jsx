import React from "react";
import { formatAmount } from "../../utils/currencies/amountFormat";
import { owedWages } from "../../utils/projects/workers";
import overview from "../../styles/components/overview/overview.module.scss";
import i18n from "../../configuration/i18n";

// Next to the profit: wages earned by the workers and not paid yet. Not taken from the profit
// (the profit is cash in - cash out); shown so the owner sees what the profit still owes.
const OwedWages = ({ project }) => {
  const owed = owedWages(project);
  if (owed.length === 0) return null;
  return (
    <p className={overview.negative}>
      {i18n.t("workers.owedWages")}: {owed.map((o) => formatAmount(o.amount, o.currency)).join(" · ")}
    </p>
  );
};

export default OwedWages;