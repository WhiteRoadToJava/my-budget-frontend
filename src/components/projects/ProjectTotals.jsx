import React from "react";
import { formatAmount } from "../../utils/currencies/amountFormat";
import overview from "../../styles/components/overview/overview.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

const profitClass = (profit) => (profit < 0 ? overview.negative : overview.in);

// A project's money per currency: in, out and the cash profit (in - out).
// compact (the cards): the profit per currency, with in and out under it.
const ProjectTotals = ({ totals = [], compact = false }) => {
  if (totals.length === 0) return <p className={overview.empty}>{i18n.t("projects.noMoneyYet")}</p>;

  if (compact) {
    return (
      <div className={styles.totals}>
        {totals.map((t) => (
          <div key={t.currency} className={styles.totalCompact}>
            <div className={styles.totalLine}>
              <span className={overview.muted}>{i18n.t("projects.profit")}</span>
              <span className={`${styles.value} ${profitClass(t.profit)}`}>{formatAmount(t.profit, t.currency)}</span>
            </div>
            <span className={styles.small}>
              {i18n.t("projects.moneyIn")} {formatAmount(t.moneyIn, t.currency)} · {i18n.t("projects.moneyOut")}{" "}
              {formatAmount(t.moneyOut, t.currency)}
            </span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={styles.totals}>
      {totals.map((t) => (
        <div key={t.currency} className={overview.month}>
          <div className={overview.stat}>
            <span className={overview.muted}>{i18n.t("projects.moneyIn")}</span>
            <span className={`${overview.statValue} ${overview.in}`}>{formatAmount(t.moneyIn, t.currency)}</span>
          </div>
          <div className={overview.stat}>
            <span className={overview.muted}>{i18n.t("projects.moneyOut")}</span>
            <span className={`${overview.statValue} ${overview.out}`}>{formatAmount(t.moneyOut, t.currency)}</span>
          </div>
          <div className={overview.stat}>
            <span className={overview.muted}>{i18n.t("projects.profit")}</span>
            <span className={`${overview.statValue} ${profitClass(t.profit)}`}>{formatAmount(t.profit, t.currency)}</span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ProjectTotals;
