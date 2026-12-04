import React from "react";
import { useGroupName } from "../../hooks/useGroupName";
import overview from "../../styles/components/overview/overview.module.scss";
import styles from "../../styles/pages/report/report.module.scss";
import i18n from "../../configuration/i18n";
import { formatAmount } from "../../utils/currencies/amountFormat";

// a group's part of the total; a very small part is "<1 %" rather than "0 %"
const shareOf = (amount, total) => {
  const percent = Math.round((amount / total) * 100);
  return percent < 1 ? "<1 %" : `${percent} %`;
};

// where the money went (or came from), biggest first, with each group's share;
// a click on a row opens that category (onSelect)
const CategoryBreakdown = ({ title, groups, currency, incoming = false, onSelect }) => {
  const nameOf = useGroupName();
  const total = groups.reduce((sum, g) => sum + g.amount, 0);
  const max = Math.max(...groups.map((g) => g.amount), 0);

  return (
    <section className={overview.card} aria-label={title}>
      <h3 className={overview.cardTitle}>{title}</h3>
      {groups.length === 0 ? (
        <p className={overview.empty}>{i18n.t(incoming ? "report.noIncome" : "report.noExpenses")}</p>
      ) : (
        <ul className={overview.bars}>
          {groups.map((g) => (
            <li key={g.key}>
              <button type="button" className={`${overview.barRow} ${styles.barButton}`}
                onClick={() => onSelect?.(g)} title={i18n.t("report.openCategory")}>
                <span className={overview.barName}>{nameOf(g)}</span>
                <span className={overview.barTrack} aria-hidden="true">
                  <span
                    className={`${overview.barFill} ${incoming ? styles.incomeFill : ""}`}
                    style={{ display: "block", width: `${max ? (g.amount / max) * 100 : 0}%` }}
                  />
                </span>
                <span className={overview.barAmount}>
                  {formatAmount(g.amount, currency)}
                  <span className={styles.share}> · {shareOf(g.amount, total)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default CategoryBreakdown;