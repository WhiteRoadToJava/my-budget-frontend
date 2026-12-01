import React from "react";
import Modal from "../modals/Modal";
import Button from "../btns/Button";
import { downloadClientStatementPdf } from "../../api/projectService";
import { usePdf } from "../../hooks/usePdf";
import { pdfFileName } from "../../utils/projects/pdf";
import { formatAmount } from "../../utils/currencies/amountFormat";
import { clientStatementRows, clientStatementText } from "../../utils/projects/sales";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import overview from "../../styles/components/overview/overview.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

const day = (date) =>
  new Date(`${String(date).slice(0, 10)}T12:00:00`)
    .toLocaleDateString(i18n.language, { day: "numeric", month: "short", year: "numeric" });

// One client in one project: what he bought and paid, and what he still owes, per currency,
// with every sale line and payment. Sent as text in WhatsApp (to his phone when there is one).
const ClientStatement = ({ client, project, sales = [], transactions = [], onClose }) => {
  const t = (key, values) => i18n.t(key, values);
  const rows = clientStatementRows({
    sales, transactions, projectId: project.id, clientId: client.id, items: project.items ?? [], t,
  });
  const text = clientStatementText({ projectName: project.name, client, rows, money: formatAmount, day, t });
  const phone = String(client.phone ?? "").replace(/[^\d]/g, "");
  const pdf = usePdf(() => downloadClientStatementPdf(project.id, client.id, i18n.language),
    pdfFileName(client.name, project.name));
  const openWhatsApp = () =>
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, "_blank", "noopener");

  return (
    <Modal isOpen onClose={onClose}>
      <div className={formStyles.formContainer}>
        <h2 className={formStyles.title}>{client.name}</h2>
        {client.phone && <p className={formStyles.hint}>{client.phone}</p>}

        {(client.amounts ?? []).map((a) => (
          <div key={a.currency} className={styles.partnerNumbers}>
            <span>{i18n.t("sales.sold")}</span><strong>{formatAmount(a.sold, a.currency)}</strong>
            <span>{i18n.t("sales.paid")}</span><strong>{formatAmount(a.paid, a.currency)}</strong>
            <span>{i18n.t(a.due < 0 ? "sales.paidAhead" : "sales.due")}</span>
            <strong className={a.due > 0 ? overview.negative : overview.in}>{formatAmount(Math.abs(a.due), a.currency)}</strong>
          </div>
        ))}

        <h3 className={styles.statementTitle}>{i18n.t("sales.lines")}</h3>
        {rows.length === 0 ? (
          <p className={formStyles.hint}>{i18n.t("sales.noLines")}</p>
        ) : (
          <ul className={styles.statement}>
            {rows.map((row) => (
              <li key={row.key} className={styles.statementRow}>
                <span className={overview.muted}>{day(row.date)}</span>
                <span>
                  {i18n.t(row.kind === "sale" ? "sales.kinds.sale" : "sales.kinds.payment")}
                  {row.title ? <span className={overview.muted}> · {row.title}</span> : null}
                </span>
                <strong className={row.kind === "payment" ? overview.in : ""}>{formatAmount(row.amount, row.currency)}</strong>
              </li>
            ))}
          </ul>
        )}

        {pdf.error && <p className={formStyles.errorMessage} role="alert">{pdf.error}</p>}
        <div className={`${styles.actions} ${styles.statementActions}`}>
          <Button variant="secondary" type="button" disabled={pdf.busy}
            text={pdf.busy ? i18n.t("share.pdfPreparing") : i18n.t("share.pdfDownload")} onClick={pdf.download} />
          {pdf.canShare && (
            <Button variant="secondary" type="button" disabled={pdf.busy} text={i18n.t("share.pdfShare")} onClick={pdf.share} />
          )}
          <Button type="button" text={i18n.t("share.whatsapp")} onClick={openWhatsApp} />
        </div>
      </div>
    </Modal>
  );
};

export default ClientStatement;
