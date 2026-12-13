import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Modal from "../modals/Modal";
import Button from "../btns/Button";
import { downloadPartnerStatementPdf, getSettlements } from "../../api/projectService";
import { settlementRows } from "../../utils/projects/settlements";
import { formatAmount } from "../../utils/currencies/amountFormat";
import { partnerRowKind, partnerStatementRows, partnerStatementText } from "../../utils/projects/partners";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import overview from "../../styles/components/overview/overview.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

const day = (iso) => new Date(iso).toLocaleDateString(i18n.language, { day: "numeric", month: "short", year: "numeric" });

// One partner in one project: every capital he put in or cost he paid, every amount he got,
// and his numbers per currency (capital, part of the profit, received, still due)
// Sent as a PDF (download, or the phone's share sheet) or as text in WhatsApp.
const PartnerStatement = ({ partner, projectId, projectName, transactions = [], partners = [], onClose }) => {
  // the PDF with his receipt photos at the end (off by default: a much bigger file)
  const [withReceipts, setWithReceipts] = useState(false);


  // the same query as the settlements under the partners table (already loaded there)
  const { data: settlements = [] } = useQuery({ queryKey: ["settlements", projectId], queryFn: () => getSettlements(projectId) });
  const nameOf = (id) => partners.find((p) => p.id === id)?.name ?? "";
  const rows = [
    ...partnerStatementRows(transactions, projectId, partner.id),
    ...settlementRows(settlements, partner.id, nameOf),
  ].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const [busy, setBusy] = useState(false);
  const [pdfError, setPdfError] = useState("");

  const text = partnerStatementText({
    projectName, partner, rows, money: formatAmount, day, t: (key, values) => i18n.t(key, values),
  });
  const fileName = `${partner.name}-${projectName}.pdf`.replace(/[\\/:*?"<>|]+/g, "-");

  const withPdf = async (action) => {
    setPdfError("");
    setBusy(true);
    try {
      const blob = await downloadPartnerStatementPdf(projectId, partner.id, i18n.language, withReceipts);
      await action(new File([blob], fileName, { type: "application/pdf" }));
    } catch (err) {
      // the user closing the share sheet is not an error
      if (err?.name !== "AbortError") setPdfError(i18n.t("share.pdfError"));
    } finally {
      setBusy(false);
    }
  };
  const downloadPdf = () =>
    withPdf(async (file) => {
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  // on phones: the share sheet with the file (WhatsApp, mail...)
  const canSharePdf =
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [new File([""], "x.pdf", { type: "application/pdf" })] });
  const sharePdf = () => withPdf((file) => navigator.share({ files: [file], title: file.name }));
  const openWhatsApp = () =>
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");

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
                  <strong className={kind === "capital" || kind === "settlementPaid" ? overview.in : ""}>
                    {formatAmount(row.amount, row.currency)}
                  </strong>
                </li>
              );
            })}
          </ul>
        )}

        {pdfError && <p className={formStyles.errorMessage} role="alert">{pdfError}</p>}
        <div className={`${styles.actions} ${styles.statementActions}`}>
          <label className={styles.receiptsOption}>
            <input type="checkbox" checked={withReceipts} onChange={(e) => setWithReceipts(e.target.checked)} />
            {i18n.t("projects.withReceipts")}
          </label>
          <Button variant="secondary" type="button" disabled={busy}
            text={busy ? i18n.t("share.pdfPreparing") : i18n.t("share.pdfDownload")} onClick={downloadPdf} />
          {canSharePdf && (
            <Button variant="secondary" type="button" disabled={busy} text={i18n.t("share.pdfShare")} onClick={sharePdf} />
          )}
          <Button type="button" text={i18n.t("share.whatsapp")} onClick={openWhatsApp} />
        </div>
      </div>
    </Modal>
  );
};

export default PartnerStatement;