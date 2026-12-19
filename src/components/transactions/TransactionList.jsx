import React from "react";
import { format, parseISO } from "date-fns";
import Row from "../accounts/TransactionRow";
import Button from "../btns/Button";
import styles from "../../styles/components/transactions/transactionList.module.scss";
import { groupByMonth, originalOf, rowKey } from "../../utils/transactions/transactionList";
import { formatNumber } from "../../utils/formating";
import { dateFnsLocale } from "../../utils/dates";
import i18n from "../../configuration/i18n";

// the months with only their first rows, up to limit rows in all
const firstRows = (groups, limit) => {
  const shown = [];
  let left = limit;
  for (const g of groups) {
    if (left <= 0) break;
    const items = g.items.slice(0, left);
    left -= items.length;
    shown.push({ ...g, items });
  }
  return shown;
};

// With limit, only the newest rows up to it are shown (a month's totals still count all its rows),
// and a "show more" button calls onShowMore.
const TransactionList = ({ transactions, onSelect, showAccount = false, showReceipt = false, emptyText, limit, onShowMore }) => {

  const allGroups = groupByMonth(transactions);
  const locale = dateFnsLocale(i18n.language);
  const groups = firstRows(allGroups, limit ?? Infinity);
  const hidden = (transactions?.length ?? 0) - groups.reduce((n, g) => n + g.items.length, 0);

  if (groups.length === 0) {
    return <p className={styles.empty}>{emptyText ?? i18n.t("account.noTransactions")}</p>;
  }

  return (
    <div className={styles.list}>
      {groups.map((group) => (
        <section key={group.key} className={styles.month} aria-labelledby={`month-${group.key}`}>
          <header className={styles.monthHeader}>
            <h3 id={`month-${group.key}`} className={styles.monthTitle}>
              {format(parseISO(`${group.key}-01`), "LLLL yyyy", { locale })}
            </h3>
            <p className={styles.monthTotals}>
              <span className={styles.in}>+{formatNumber(group.totalIn)}</span>
              <span className={styles.out}>−{formatNumber(group.totalOut)}</span>
            </p>
          </header>
          <ul className={styles.items}>
            {group.items.map((t) => (
              <li key={rowKey(t)}>
                <Row
                  transaction={t}
                  onClick={() => onSelect(originalOf(t, transactions))}
                  showAccount={showAccount}
                  showReceipt={showReceipt}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {hidden > 0 && onShowMore && (
        <div className={styles.showMore}>
          <Button variant="secondary" text={i18n.t("projectRows.showMore", { count: hidden })} onClick={onShowMore} />
        </div>
      )}
    </div>
  );
};

export default TransactionList;
