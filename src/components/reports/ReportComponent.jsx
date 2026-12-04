import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAccounts, getUserAllTransactions } from "../../api/accountService";
import CurrencyChips from "../overview/CurrencyChips";
import CashFlowChart from "../overview/CashFlowChart";
import ReportPeriod from "./ReportPeriod";
import ReportSummary from "./ReportSummary";
import CategoryBreakdown from "./CategoryBreakdown";
import BiggestTransactions from "./BiggestTransactions";
import { useBaseCurrency } from "../../hooks/usePreferences";
import { useProjects } from "../../hooks/useProjects";
import DropDown from "../elements/DropDown";
import { ALL_PROJECTS, WITHOUT_PROJECTS, filterByProject, sortProjects } from "../../utils/projects/projects";
import overview from "../../styles/components/overview/overview.module.scss";
import styles from "../../styles/pages/report/report.module.scss";
import i18n from "../../configuration/i18n";
import ReportExport from "./ReportExport";
import { dateFnsLocale } from "../../utils/dates";

import CategoryDetail from "./CategoryDetail";
import {
  buildCategoryDetail, buildReport, periodRange, reportCurrencies, reportCurrency, periodLabel
} from "../../utils/reports/report";

// The report of a period: totals compared with the period before, where the money went
// and came from, month by month, and the biggest transactions. One currency at a time.
// It uses the same "transactions" query as the other pages, so it is always up to date.
const ReportComponent = () => {
  const accountsQuery = useQuery({ queryKey: ["accounts"], queryFn: getAccounts });
  const transactionsQuery = useQuery({ queryKey: ["transactions"], queryFn: getUserAllTransactions });
  const accounts = useMemo(() => accountsQuery.data?.accounts ?? [], [accountsQuery.data]);
  const transactions = useMemo(() => transactionsQuery.data ?? [], [transactionsQuery.data]);

  const [period, setPeriod] = useState("thisMonth");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [chosenCurrency, setChosenCurrency] = useState(null);
  const baseCurrency = useBaseCurrency();
  // with the projects feature on, the personal report leaves the projects' money out
  // by default; the user can look at all of it, or at one project
  const { projects, enabled: projectsOn } = useProjects();
  const [projectFilter, setProjectFilter] = useState(WITHOUT_PROJECTS);
  const scoped = useMemo(
    () => (projectsOn ? filterByProject(transactions, projectFilter) : transactions),
    [transactions, projectsOn, projectFilter],
  );
  const projectLabel = (value) =>
    value === WITHOUT_PROJECTS ? i18n.t("report.withoutProjects")
      : value === ALL_PROJECTS ? i18n.t("report.allProjects")
        : projects.find((p) => p.id === value)?.name ?? "";

  const currencies = useMemo(() => reportCurrencies(scoped), [scoped]);
  const currency = reportCurrency(currencies, chosenCurrency, baseCurrency);
  const range = useMemo(() => periodRange(period, new Date(), custom), [period, custom]);
  const report = useMemo(
    () => (range && currency ? buildReport(scoped, currency, range) : null),
    [scoped, currency, range],
  );

  // the category opened from the report: { group, incoming }; the period, currency and
  // project filters still apply to it
  const [opened, setOpened] = useState(null);
  const detail = useMemo(
    () => (opened && range && currency
      ? buildCategoryDetail(scoped, currency, range, opened.group.key, opened.incoming) : null),
    [opened, scoped, currency, range],
  );

  if (accountsQuery.isLoading || transactionsQuery.isLoading) {
    return <div className={overview.page}>{i18n.t("messages.loading")}</div>;
  }
  if (accountsQuery.isError || transactionsQuery.isError) {
    return <div className={overview.page}>{i18n.t("report.error")}</div>;
  }

  return (
    <div className={overview.page}>
      <div className={styles.header}>
        <h2 className={overview.title}>{i18n.t("report.title")}</h2>
        <CurrencyChips currencies={currencies} value={currency} onChange={setChosenCurrency} />
      </div>

      <ReportPeriod period={period} onPeriodChange={setPeriod} custom={custom} onCustomChange={setCustom} />
      {projectsOn && projects.length > 0 && (
        <div className={styles.projectFilter}>
          <DropDown
            label={i18n.t("report.projects")}
            name="projectFilter"
            list={[WITHOUT_PROJECTS, ALL_PROJECTS, ...sortProjects(projects).map((p) => p.id)]}
            value={projectLabel(projectFilter)}
            renderItem={projectLabel}
            onChange={(e) => setProjectFilter(e.target.value)}
          />
        </div>
      )}

      {!currency ? (
        <p className={overview.empty}>{i18n.t("report.noTransactions")}</p>
      ) : !report ? (
        <p className={overview.empty}>{i18n.t("report.chooseDates")}</p>
      ) : (
        <>

          <ReportExport
            rows={detail ? detail.rows : report.rows}
            range={range}
            currency={currency}
            projectOf={(id) => projects.find((p) => p.id === id)?.name}
          />
          {/* on paper only: what the printed report is about */}
          <p className={styles.printOnly}>
            {periodLabel(range, dateFnsLocale(i18n.language))} · {currency}
            {projectsOn && projects.length > 0 ? ` · ${projectLabel(projectFilter)}` : ""}
          </p>
          <ReportSummary report={report} currency={currency} />
          {detail ? (
            <CategoryDetail
              group={opened.group}
              incoming={opened.incoming}
              detail={detail}
              currency={currency}
              accounts={accounts}
              transactions={transactions}
              onClose={() => setOpened(null)}
            />
          ) : (
            <div className={overview.grid}>
              <CategoryBreakdown title={i18n.t("report.expensesByCategory")} groups={report.expenses} currency={currency}
                onSelect={(group) => setOpened({ group, incoming: false })} />
              <CategoryBreakdown title={i18n.t("report.incomeByCategory")} groups={report.incomes} currency={currency} incoming
                onSelect={(group) => setOpened({ group, incoming: true })} />
              {report.monthly.length > 1 && (
                <CashFlowChart title={i18n.t("report.byMonth")} flows={report.monthly} currency={currency} currencies={[currency]} />
              )}
              <BiggestTransactions rows={report.biggest} accounts={accounts} transactions={transactions} />
            </div>
          )}
          <p className={overview.muted}>{i18n.t("report.rules")}</p>
        </>
      )}
    </div>
  );
};

export default ReportComponent;