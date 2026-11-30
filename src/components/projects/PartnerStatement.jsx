import React from "react";
import Modal from "../modals/Modal";
import { formatAmount } from "../../utils/currencies/amountFormat";
import { partnerRowKind, partnerStatementRows } from "../../utils/projects/partners";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import overview from "../../styles/components/overview/overview.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

const day = (iso) => new Date(iso).toLocaleDateString(i18n.language, { day: "numeric", month: "short", year: "numeric" });

// One partner in one project: every capital he put in or cost he paid, every amount he got,
// and his numbers per currency (capital, part of the profit, received, still due)
const PartnerStatement = ({ partner, projectId, transactions = [], onClose }) => {
  const rows = partnerStatementRows(transactions, projectId, partner.id);
  return (
    <Modal isOpen onClose={onClose}>
      <div className={formStyles.formContainer}>
        <h2 className={formStyles.title}>{partner.name}</h2>
        <p className={formStyles.hint}>{i18n.t("partners.shareOf", { share: partner.share })}</p>

        {partner.amounts.map((a) => (
          <div key={a.currency} className={styles.partnerNumbers}>
            <span>{i18n.t("partners.capital")}</span><strong>{formatAmount(a.capital, a.currency)}</strong>
            <span>{i18n.t("partners.profitShare")}</span>
            <strong className={a.profitShare < 0 ? overview.negative : ""}>{formatAmount(a.profitShare, a.currency)}</strong>
            <span>{i18n.t("partners.received")}</span><strong>{formatAmount(a.received, a.currency)}</strong>
            <span>{i18n.t(a.due < 0 ? "partners.overpaid" : "partners.due")}</span>
            <strong className={a.due < 0 ? overview.negative : overview.in}>{formatAmount(Math.abs(a.due), a.currency)}</strong>
          </div>
        ))}

        <h3 className={styles.statementTitle}>{i18n.t("partners.movements")}</h3>
        {rows.length === 0 ? (
          <p className={formStyles.hint}>{i18n.t("partners.noMovements")}</p>
        ) : (
          <ul className={styles.statement}>
            {rows.map((row) => {
              const kind = partnerRowKind(row);
              return (
                <li key={`${row.id}-${row.type}`} className={styles.statementRow}>
                  <span className={overview.muted}>{day(row.createdAt)}</span>
                  <span>
                    {i18n.t(`partners.kinds.${kind}`)}
                    {row.description ? <span className={overview.muted}> · {row.description}</span> : null}
                  </span>
                  <strong className={kind === "capital" ? overview.in : ""}>
                    {formatAmount(row.amount, row.currency)}
                  </strong>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
};

export default PartnerStatement;
