import React from "react";
import { useCategories } from "../../hooks/useCategories";
import { categoryLabel } from "../../utils/categories/categories";
import { transactionsCsv } from "../../utils/export/transactionsCsv";
import { reportFileName } from "../../utils/reports/report";
import { savePdfFile } from "../../utils/projects/pdf";
import styles from "../../styles/pages/report/report.module.scss";
import i18n from "../../configuration/i18n";

// The report as a file: its transactions as CSV (the same columns as "Export my data"),
// or the page itself printed or saved as PDF by the browser (the print styles hide the menus)
const ReportExport = ({ rows, range, currency, projectOf }) => {
  const { find } = useCategories();

  const downloadCsv = () => {
    const text = transactionsCsv(rows, {
      t: i18n.t,
      language: i18n.language,
      categoryOf: (tr) => categoryLabel(find(tr.category, tr.type)),
      projectOf,
    });
    savePdfFile(new File([text], reportFileName(range, currency), { type: "text/csv;charset=utf-8" }));
  };

  return (
    <div className={styles.export}>
      <button type="button" className={styles.back} onClick={downloadCsv} disabled={rows.length === 0}>
        {i18n.t("report.downloadCsv")}
      </button>
      <button type="button" className={styles.back} onClick={() => window.print()}>
        {i18n.t("report.print")}
      </button>
    </div>
  );
};

export default ReportExport;