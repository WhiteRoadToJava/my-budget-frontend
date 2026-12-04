import React, { useEffect, useRef, useState } from "react";
import Row from "../accounts/TransactionRow";
import TransactionInfo from "../transactions/TransactionInfo";
import CashFlowChart from "../overview/CashFlowChart";
import { Change } from "./ReportSummary";
import { useGroupName } from "../../hooks/useGroupName";
import { rowKey } from "../../utils/transactions/transactionList";
import { formatAmount } from "../../utils/currencies/amountFormat";
import overview from "../../styles/components/overview/overview.module.scss";
import styles from "../../styles/pages/report/report.module.scss";
import i18n from "../../configuration/i18n";

// One category of the report: its total against the period before, the last 12 months,
// and its transactions in the period (a click opens the usual details)
const CategoryDetail = ({ group, incoming, detail, currency, accounts, transactions, onClose }) => {
  const nameOf = useGroupName();
  const [selected, setSelected] = useState(null);
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [group.key]);

  return (
    <div className={overview.grid} ref={ref}>
      <section className={overview.card} aria-label={nameOf(group)}>
        <div className={overview.cardHeader}>
          <h3 className={overview.cardTitle}>{nameOf(group)}</h3>
          <button type="button" className={styles.back} onClick={onClose}>
            {i18n.t("report.backToReport")}
          </button>
        </div>
        <div className={overview.stat}>
          <span className={overview.muted}>{i18n.t(incoming ? "share.moneyIn" : "share.moneyOut")}</span>
          <span className={`${overview.statValue} ${incoming ? overview.in : overview.out}`}>
            {formatAmount(detail.amount, currency)}
          </span>
          <Change percent={detail.change} good={incoming ? "up" : "down"} />
          <span className={overview.muted}>
            {i18n.t("report.previousPeriod", { amount: formatAmount(detail.previous, currency) })}
          </span>
        </div>

        <h4 className={styles.subTitle}>{i18n.t("report.transactionsCount", { count: detail.rows.length })}</h4>
        {detail.rows.length === 0 ? (
          <p className={overview.empty}>{i18n.t("report.nothingInPeriod")}</p>
        ) : (
          <ul className={overview.list}>
            {detail.rows.map((t) => (
              <li key={rowKey(t)}>
                <Row transaction={t} onClick={() => setSelected(t)} showAccount />
              </li>
            ))}
          </ul>
        )}
      </section>

      <CashFlowChart title={i18n.t("report.last12Months")} flows={detail.monthly} currency={currency} currencies={[currency]} />

      <TransactionInfo
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        transaction={selected || {}}
        accounts={accounts}
        transactions={transactions}
      />
    </div>
  );
};

export default CategoryDetail;