import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { closeProject, deleteProject, downloadProjectReportPdf, getProject, reopenProject } from "../../../api/projectService";
import { usePdf } from "../../../hooks/usePdf";
import { pdfFileName } from "../../../utils/projects/pdf";
import { getAccounts, getUserAllTransactions } from "../../../api/accountService";
import { getMessagesInbox } from "../../../api/projectService";
import ProjectFormModal from "../../../components/projects/ProjectFormModal";
import ProjectTotals from "../../../components/projects/ProjectTotals";
import ProjectQuickAdd from "../../../components/projects/ProjectQuickAdd";
import PartnersSection from "../../../components/projects/PartnersSection";
import SalesSection from "../../../components/projects/SalesSection";
import TransactionList from "../../../components/transactions/TransactionList";
import TransactionInfo from "../../../components/transactions/TransactionInfo";
import Button from "../../../components/btns/Button";
import { budgetUse, isClosed, projectRows } from "../../../utils/projects/projects";
import { formatAmount } from "../../../utils/currencies/amountFormat";
import overview from "../../../styles/components/overview/overview.module.scss";
import styles from "../../../styles/pages/projects/projects.module.scss";
import i18n from "../../../configuration/i18n";
import WorkersSection from "../../../components/projects/WorkersSection";
import OwedWages from "../../../components/projects/OwedWages";
import ProjectRowsFilter from "../../../components/projects/ProjectRowsFilter";
import { PROJECT_ROWS_ID, useProjectRowsFilter } from "../../../hooks/useProjectRowsFilter";
import { PAGE_SIZE, filterProjectRows, normalizeRowsFilter } from "../../../utils/projects/projectRows";
import { categoryName } from "../../../utils/transactionTypes";
import { useCategories } from "../../../hooks/useCategories";
import ProjectTabs from "../../../components/projects/ProjectTabs";
import SaleFormModal from "../../../components/projects/SaleFormModal";
import { useProjectTab } from "../../../hooks/useProjectTab";
import { PROJECT_TABS, panelId, tabId, workersBadge } from "../../../utils/projects/projectTabs";

// One project: its money per currency, the budget, and the transactions linked to it.
// The transactions come from the shared "transactions" query, so they are always up to date.
const ProjectPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  // "expense" | "incomse" while the quick add is open, "sale" while the sale form is open
  const [adding, setAdding] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");

  const projectQuery = useQuery({ queryKey: ["projects", id], queryFn: () => getProject(id) });
  const transactionsQuery = useQuery({ queryKey: ["transactions"], queryFn: getUserAllTransactions });
  const { data: accountsData } = useQuery({ queryKey: ["accounts"], queryFn: getAccounts });
  const transactions = useMemo(() => transactionsQuery.data ?? [], [transactionsQuery.data]);
  const rows = useMemo(() => projectRows(transactions, id), [transactions, id]);
  const { find } = useCategories();
  const rowsFilter = useProjectRowsFilter();
  const { tab, setTab } = useProjectTab();
  const [query, setQuery] = useState("");
  // how many rows are shown; back to the first page when the filter changes
  const [paging, setPaging] = useState({ key: "", limit: PAGE_SIZE });
  // a transaction added, changed or cancelled (here or elsewhere) changes the project's numbers
  // (the first load is skipped: the project was just fetched with them)
  const transactionsUpdatedAt = transactionsQuery.dataUpdatedAt;
  // with the other useState calls, before transactionsQuery
  // the report with the receipt photos at the end (off by default: a much bigger file)
  const [withReceipts, setWithReceipts] = useState(false);

  const seenUpdate = useRef(0);
  useEffect(() => {
    if (!transactionsUpdatedAt) return;
    if (seenUpdate.current) queryClient.invalidateQueries({ queryKey: ["projects"] });
    seenUpdate.current = transactionsUpdatedAt;
  }, [transactionsUpdatedAt, queryClient]);

  const refresh = (saved) => {
    queryClient.setQueryData(["projects", id], saved);
    queryClient.invalidateQueries({ queryKey: ["projects"] });
  };
  const status = useMutation({
    mutationFn: (close) => (close ? closeProject(id) : reopenProject(id)),
    onSuccess: refresh,
    onError: () => setError(i18n.t("projects.errorSave")),
  });
  const removal = useMutation({
    mutationFn: () => deleteProject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      navigate("/user/projects");
    },
    onError: (err) =>
      setError(i18n.t(err?.response?.status === 409 ? "projects.deleteInUse" : "projects.errorSave")),
  });

  const project = projectQuery.data;
  // the same query as the workers tab: new messages and open objections on the tab's badge
  const inboxQuery = useQuery({
    queryKey: ["projectInbox", id],
    queryFn: () => getMessagesInbox(id),
    enabled: (project?.workers?.length ?? 0) > 0,
    refetchInterval: 60 * 1000,
  });
  const filter = normalizeRowsFilter(project, rowsFilter);
  const filterKey = `${filter.kind}|${filter.person}|${query.trim()}`;
  const limit = paging.key === filterKey ? paging.limit : PAGE_SIZE;
  const visibleRows = useMemo(
    () => filterProjectRows(rows, {
      kind: filter.kind, person: filter.person, query,
      categoryName: (t) => categoryName(find(t.category, t.type)),
    }),
    [rows, filter.kind, filter.person, query, find],
  );
  const report = usePdf(() => downloadProjectReportPdf(id, i18n.language, withReceipts),
    pdfFileName(project?.name, i18n.t("projects.reportFile")));
  if (projectQuery.isLoading) return <div className={overview.page}>{i18n.t("messages.loading")}</div>;
  if (projectQuery.isError || !project) {
    return (
      <div className={overview.page}>
        <p className={overview.empty}>{i18n.t("projects.notFound")}</p>
        <Link className={overview.link} to="/user/projects">{i18n.t("projects.back")}</Link>
      </div>
    );
  }

  const closed = isClosed(project);
  const budget = budgetUse(project);
  const askDelete = () => {
    setError("");
    if (window.confirm(i18n.t("projects.deleteConfirm", { name: project.name }))) removal.mutate();
  };

  return (
    <div className={overview.page}>
      <Link className={overview.link} to="/user/projects">← {i18n.t("projects.back")}</Link>
      <div className={styles.header}>
        <h2 className={overview.title}>
          {project.name}{" "}
          <span className={`${styles.badge} ${closed ? styles.closed : ""}`}>
            {closed ? i18n.t("projects.closed") : i18n.t(`projects.kinds.${project.kind ?? "MIXED"}`)}
          </span>
        </h2>
        <div className={styles.actions}>
          <Button variant="secondary" disabled={report.busy} onClick={report.download}
            text={report.busy ? i18n.t("share.pdfPreparing") : i18n.t("projects.reportPdf")} />
          <label className={styles.receiptsOption}>
            <input type="checkbox" checked={withReceipts} onChange={(e) => setWithReceipts(e.target.checked)} />
            {i18n.t("projects.withReceipts")}
          </label>
          {report.canShare && (
            <Button variant="secondary" disabled={report.busy} text={i18n.t("share.pdfShare")} onClick={report.share} />
          )}
          <Button variant="edit-outlined" text={i18n.t("projects.edit")} onClick={() => setEditing(true)} />
          <Button variant={closed ? "secondary" : "cancel-outlined"} disabled={status.isPending}
            text={i18n.t(closed ? "projects.reopen" : "projects.close")}
            onClick={() => { setError(""); status.mutate(!closed); }} />
          {project.transactions === 0 && !project.saleLines && (
            <Button variant="delete-outlined" text={i18n.t("projects.delete")} onClick={askDelete}
              disabled={removal.isPending} />
          )}
        </div>
      </div>
      {error && <p className={overview.negative} role="alert">{error}</p>}
      {report.error && <p className={overview.negative} role="alert">{report.error}</p>}
      {closed && <p className={overview.muted}>{i18n.t("projects.closedHint")}</p>}

      <section className={overview.card} aria-labelledby="project-money">
        <h3 id="project-money" className={overview.cardTitle}>{i18n.t("projects.money")}</h3>
        <ProjectTotals totals={project.totals} />
        <OwedWages project={project} />
        <p className={overview.muted}>{i18n.t("projects.moneyRules")}</p>
      </section>

      <ProjectTabs tabs={PROJECT_TABS} current={tab} onChange={setTab}
        badges={{ workers: workersBadge(inboxQuery.data) }} />

      <div role="tabpanel" id={panelId(tab)} aria-labelledby={tabId(tab)} className={styles.tabPanel}>
        {tab === "transactions" && (
          <section className={overview.card} aria-labelledby={PROJECT_ROWS_ID}>
            <div className={overview.cardHeader}>
              <h3 id={PROJECT_ROWS_ID} className={overview.cardTitle}>{i18n.t("projects.transactions")}</h3>
              {!closed && (
                <div className={styles.actions}>
                  <Button variant="secondary" text={i18n.t("projects.addExpense")} onClick={() => setAdding("expense")} />
                  <Button variant="secondary" text={i18n.t("projects.addIncome")} onClick={() => setAdding("incomse")} />
                  <Button variant="secondary" text={i18n.t("sales.addSale")} onClick={() => setAdding("sale")} />
                </div>
              )}
            </div>
            {rows.length > 0 && (
              <ProjectRowsFilter project={project} kind={filter.kind} person={filter.person}
                onChange={rowsFilter.setFilter} query={query} onQueryChange={setQuery} />
            )}
            {transactionsQuery.isLoading ? (
              <p className={overview.empty}>{i18n.t("messages.loading")}</p>
            ) : (
              <TransactionList transactions={visibleRows} onSelect={setSelected} showAccount showReceipt
                limit={limit} onShowMore={() => setPaging({ key: filterKey, limit: limit + PAGE_SIZE })}
                emptyText={rows.length > 0
                  ? i18n.t("projectRows.noMatch")
                  : i18n.t(closed ? "projects.noTransactions" : "projects.noTransactionsHint")} />
            )}
          </section>
        )}
        {(tab === "sales" || tab === "items") && (
          <SalesSection key={tab} part={tab} onMovements={rowsFilter.showMovements} project={project}
            accounts={accountsData?.accounts ?? []} transactions={transactions} closed={closed} />
        )}
        {tab === "partners" && (
          <PartnersSection onMovements={rowsFilter.showMovements} project={project}
            accounts={accountsData?.accounts ?? []} transactions={transactions} />
        )}
        {tab === "workers" && (
          <WorkersSection onMovements={rowsFilter.showMovements} project={project}
            accounts={accountsData?.accounts ?? []} closed={closed} transactions={transactions} />
        )}
        {tab === "about" && (
          <section className={overview.card} aria-labelledby="project-about">
            <h3 id="project-about" className={overview.cardTitle}>{i18n.t("projects.about")}</h3>
            {(project.startDate || project.endDate) && (
              <p className={overview.muted}>
                {i18n.t("projects.dates", { start: project.startDate || "…", end: project.endDate || "…" })}
              </p>
            )}
            {budget && (
              <div className={styles.budget}>
                <p className={overview.muted}>
                  {i18n.t("projects.budgetUse", {
                    spent: formatAmount(budget.spent, budget.currency),
                    budget: formatAmount(budget.budget, budget.currency),
                  })}
                </p>
                <div className={overview.barTrack} role="progressbar" aria-valuemin={0} aria-valuemax={100}
                  aria-valuenow={Math.round(Math.min(budget.ratio, 1) * 100)}>
                  <div className={`${overview.barFill} ${budget.ratio > 1 ? styles.budgetOver : ""}`}
                    style={{ width: `${Math.min(budget.ratio, 1) * 100}%` }} />
                </div>
              </div>
            )}
            {project.notes && <p className={styles.notes}>{project.notes}</p>}
            {!budget && !project.notes && !project.startDate && !project.endDate && (
              <p className={overview.muted}>{i18n.t("projectTabs.noAbout")}</p>
            )}
          </section>
        )}
      </div>

      <TransactionInfo isOpen={!!selected} onClose={() => setSelected(null)} transaction={selected || {}}
        accounts={accountsData?.accounts ?? []} transactions={transactions} />
      {editing && <ProjectFormModal project={project} onClose={() => setEditing(false)} />}
      {adding === "sale" && (
        <SaleFormModal project={project} accounts={accountsData?.accounts ?? []} onClose={() => setAdding(null)} />
      )}
      {(adding === "expense" || adding === "incomse") && (
        <ProjectQuickAdd kind={adding} projectId={id} accounts={accountsData?.accounts ?? []}
          onClose={() => setAdding(null)} />
      )}
    </div>
  );
};

export default ProjectPage;
