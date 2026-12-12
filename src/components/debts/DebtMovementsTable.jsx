import React from "react";
import { parseISO } from "date-fns";
import styles from "../../styles/components/debts/debtDetails.module.scss";
import i18n from "../../configuration/i18n";
import { formatAmount } from "../../utils/currencies/amountFormat";
import { useIsPhone } from "../../hooks/useIsPhone";

// what both layouts show for one movement
const rowOf = (m, currency) => {
  const isIn = m.cashFlow === "IN";
  const repayment = m.movementType === "REPAYMENT";
  return {
    id: m.id,
    isIn,
    repayment,
    date: parseISO(m.date).toLocaleDateString(),
    type: repayment ? i18n.t("debts.repayment") : i18n.t("debts.disbursement"),
    recorded: m.countedAsTransaction,
    amount: (isIn ? "+" : "−") + formatAmount(m.amount, currency),
    account: m.accountName || i18n.t("account.accountdeleted"),
    interest: repayment ? formatAmount(m.interestPart ?? 0) : "—",
    principal: repayment ? formatAmount(m.principalPart ?? 0) : "—",
    description: m.description || "",
  };
};

const DeleteButton = ({ movement, onDelete, deletingId }) => (
  <button
    type="button"
    className={styles.deleteButton}
    onClick={() => onDelete(movement)}
    disabled={deletingId === movement.id}
    aria-label={i18n.t("debts.deleteMovement")}
  >
    {i18n.t("buttons.delete")}
  </button>
);

// on a phone: one card per movement
const MovementCards = ({ movements, currency, onDelete, deletingId }) => (
  <ul className={styles.movementList}>
    {movements.map((m) => {
      const row = rowOf(m, currency);
      return (
        <li key={row.id} className={styles.movementCard}>
          <div className={styles.movementTop}>
            <div>
              <span className={styles.value}>{row.type}</span>
              {row.recorded && <span className={styles.label}> · {i18n.t("debts.recorded")}</span>}
              <div className={styles.label}>{row.date}</div>
            </div>
            <span className={`${styles.movementAmount} ${row.isIn ? styles.in : styles.out}`}>
              <bdi dir="ltr">{row.amount}</bdi>
            </span>
          </div>
          <div className={styles.movementLine}>
            <span className={styles.label}>{i18n.t("debts.account")}</span>
            <span>{row.account}</span>
          </div>
          {row.repayment && (
            <>
              <div className={styles.movementLine}>
                <span className={styles.label}>{i18n.t("debts.interestPart")}</span>
                <bdi dir="ltr">{row.interest}</bdi>
              </div>
              <div className={styles.movementLine}>
                <span className={styles.label}>{i18n.t("debts.principalPart")}</span>
                <bdi dir="ltr">{row.principal}</bdi>
              </div>
            </>
          )}
          {row.description && <p className={styles.movementDescription}>{row.description}</p>}
          <div className={styles.movementActions}>
            <DeleteButton movement={m} onDelete={onDelete} deletingId={deletingId} />
          </div>
        </li>
      );
    })}
  </ul>
);

// on a computer: one table
const MovementTable = ({ movements, currency, onDelete, deletingId }) => (
  <div className={styles.tableWrapper}>
    <table className={styles.table}>
      <thead>
        <tr>
          <th scope="col">{i18n.t("debts.date")}</th>
          <th scope="col">{i18n.t("debts.type")}</th>
          <th scope="col" className={styles.number}>{i18n.t("debts.amount")}</th>
          <th scope="col">{i18n.t("debts.account")}</th>
          <th scope="col" className={styles.number}>{i18n.t("debts.interestPart")}</th>
          <th scope="col" className={styles.number}>{i18n.t("debts.principalPart")}</th>
          <th scope="col">{i18n.t("debts.description")}</th>
          <th scope="col"><span className={styles.visuallyHidden}>{i18n.t("buttons.delete")}</span></th>
        </tr>
      </thead>
      <tbody>
        {movements.map((m) => {
          const row = rowOf(m, currency);
          return (
            <tr key={row.id}>
              <td>{row.date}</td>
              <td>
                {row.type}
                {row.recorded && <span className={styles.label}> · {i18n.t("debts.recorded")}</span>}
              </td>
              <td className={`${styles.number} ${row.isIn ? styles.in : styles.out}`}>{row.amount}</td>
              <td>{row.account}</td>
              <td className={styles.number}>{row.interest}</td>
              <td className={styles.number}>{row.principal}</td>
              <td className={styles.description}>{row.description}</td>
              <td>
                <DeleteButton movement={m} onDelete={onDelete} deletingId={deletingId} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

// movements come from the backend oldest first; the newest is shown on top
const DebtMovementsTable = ({ movements, currency, onDelete, deletingId }) => {
  const isPhone = useIsPhone();
  if (!movements || movements.length === 0) {
    return <p className={styles.empty}>{i18n.t("debts.noMovements")}</p>;
  }
  const rows = [...movements].reverse();
  const View = isPhone ? MovementCards : MovementTable;
  return <View movements={rows} currency={currency} onDelete={onDelete} deletingId={deletingId} />;
};

export default DebtMovementsTable;