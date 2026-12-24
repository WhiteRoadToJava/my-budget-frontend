import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import Button from "../../btns/Button";
import { getUserAllTransactions } from "../../../api/accountService";
import { useCategories } from "../../../hooks/useCategories";
import { useProjects } from "../../../hooks/useProjects";
import { categoryLabel } from "../../../utils/categories/categories";
import { csvFileName, transactionsCsv } from "../../../utils/export/transactionsCsv";
import { savePdfFile } from "../../../utils/projects/pdf";
import styles from "../../../styles/pages/setting/settingPage.module.scss";
import i18n from "../../../configuration/i18n";
import DeleteAccountSection from "./DeleteAccountSection";

// The user's data: download all the transactions as a CSV file (opens in Excel)
const DataSection = () => {
  const [done, setDone] = useState(false);
  const { data, isLoading, isError } = useQuery({ queryKey: ["transactions"], queryFn: getUserAllTransactions });
  const transactions = Array.isArray(data) ? data : [];
  const { find } = useCategories();
  const { projects } = useProjects({ force: transactions.some((tr) => tr.projectId) });

  const download = () => {
    const text = transactionsCsv(transactions, {
      t: i18n.t,
      language: i18n.language,
      categoryOf: (tr) => categoryLabel(find(tr.category, tr.type)),
      projectOf: (id) => projects.find((p) => p.id === id)?.name,
    });
    savePdfFile(new File([text], csvFileName(), { type: "text/csv;charset=utf-8" }));
    setDone(true);
  };

  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{i18n.t("settings.data.title")}</h2>
      <p className={styles.label}>{i18n.t("settings.data.exportText")}</p>

      {isError && <p className={styles.error} role="alert">{i18n.t("settings.data.loadError")}</p>}
      {!isLoading && !isError && (
        <p className={styles.label}>{i18n.t("settings.data.count", { count: transactions.length })}</p>
      )}
      {done && <p className={styles.saved} role="status">{i18n.t("settings.data.done")}</p>}

      <div className={styles.actions}>
        <Button
          onClick={download}
          disabled={isLoading || isError || transactions.length === 0}
          text={isLoading ? i18n.t("messages.loading") : i18n.t("settings.data.download")}
        />
      </div>

      <h3 className={styles.sectionTitle}>{i18n.t("settings.data.importTitle")}</h3>
      <p className={styles.label}>{i18n.t("settings.data.importText")}</p>
      <div className={styles.actions}>
        <Link to="/user/import">{i18n.t("settings.data.importLink")}</Link>
      </div>

      <DeleteAccountSection />
      {/* the public page (public/privacy), outside the app; same tab, so the Android app keeps its mode */}
      <p className={styles.label}><a href={`/privacy/#${i18n.language}`}>{i18n.t("settings.data.privacy")}</a></p>
    </section>
  );
};

export default DataSection;