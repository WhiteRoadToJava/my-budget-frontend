import React, { useState } from "react";
import Button from "../btns/Button";
import CreateExpense from "../expenses/CreateExpense";
import WorkersFormModal from "./WorkersFormModal";
import AttendanceModal from "./AttendanceModal";
import { isArchived } from "../../utils/accounts/accountList";
import { formatAmount } from "../../utils/currencies/amountFormat";
import { reminderLink } from "../../utils/projects/reminders";
import { balanceState, balancesById, workerStatementText } from "../../utils/projects/workers";
import overview from "../../styles/components/overview/overview.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

const stateClass = { owed: overview.negative, advance: overview.out, settled: overview.in };

// The workers of a project: what each earned (due), got (paid) and the balance, with his days,
// a payment (an expense of the project paid to him) and a statement for WhatsApp.
// Wages owed are shown here and next to the profit; they are not taken from the profit.
const WorkersSection = ({ project, accounts, closed }) => {
  const [editing, setEditing] = useState(false);
  const [daysOf, setDaysOf] = useState(null);
  const [paying, setPaying] = useState(null);
  const workers = project.workers ?? [];
  const balances = balancesById(project);
  const t = (key, values) => i18n.t(key, values);

  const rate = (w) =>
    w.payType === "FIXED"
      ? t("workers.jobsCount", { count: (w.jobs ?? []).length })
      : `${formatAmount(w.rate, w.currency)} / ${t(w.payType === "MONTHLY" ? "workers.perMonth" : "workers.perDay")}`;

  const share = (w) => {
    const text = workerStatementText({ worker: w, balance: balances[w.id], project, money: formatAmount, t });
    if (w.phone) window.open(reminderLink(w.phone, text), "_blank", "noopener");
    else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  return (
    <section className={overview.card} aria-labelledby="project-workers">
      <div className={overview.cardHeader}>
        <h3 id="project-workers" className={overview.cardTitle}>{t("workers.title")}</h3>
        <Button variant="edit-outlined" disabled={closed}
          text={t(workers.length ? "workers.edit" : "workers.addFirst")} onClick={() => setEditing(true)} />
      </div>

      {workers.length === 0 ? (
        <p className={overview.muted}>{t("workers.none")}</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.partnersTable}>
            <thead>
              <tr>
                <th scope="col">{t("workers.workerColumn")}</th>
                <th scope="col">{t("workers.due")}</th>
                <th scope="col">{t("workers.paid")}</th>
                <th scope="col">{t("workers.balance")}</th>
                <th scope="col"><span className={styles.srOnly}>{t("workers.actions")}</span></th>
              </tr>
            </thead>
            <tbody>
              {workers.map((w) => {
                const b = balances[w.id] ?? { due: 0, paid: 0, balance: 0 };
                const state = balanceState(b.balance);
                return (
                  <tr key={w.id}>
                    <th scope="row">
                      <button type="button" className={styles.linkButton} onClick={() => setDaysOf(w)}>{w.name}</button>
                      <span className={`${styles.small} ${styles.smallBlock}`}>
                        {t(`workers.payTypes.${w.payType}`)} · {rate(w)}
                        {w.endDate ? ` · ${t("workers.ended")}` : ""}
                      </span>
                      {b.monthSoFar != null && (
                        <span className={`${styles.small} ${styles.smallBlock}`}>{t("workers.monthSoFar")}: {formatAmount(b.monthSoFar, w.currency)}</span>
                      )}
                    </th>
                    <td>{formatAmount(b.due, w.currency)}</td>
                    <td>{formatAmount(b.paid, w.currency)}</td>
                    <td className={stateClass[state]}>
                      {formatAmount(Math.abs(b.balance), w.currency)}
                      <span className={`${styles.small} ${styles.smallBlock}`}>{t(`workers.state.${state}`)}</span>
                    </td>
                    <td className={styles.rowActions}>
                      <button type="button" className={styles.linkButton} onClick={() => setDaysOf(w)}>
                        {t(w.payType === "FIXED" ? "workers.jobs" : "workers.days")}
                      </button>
                      <button type="button" className={styles.linkButton} disabled={closed} onClick={() => setPaying(w)}>
                        {t("workers.pay")}
                      </button>
                      <button type="button" className={styles.linkButton} onClick={() => share(w)}>
                        {t("workers.statement")}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className={overview.muted}>{t("workers.rules")}</p>

      {editing && <WorkersFormModal project={project} onClose={() => setEditing(false)} />}
      {daysOf && daysOf.payType !== "FIXED" && (
        <AttendanceModal project={project} worker={workers.find((w) => w.id === daysOf.id) ?? daysOf}
          balance={balances[daysOf.id]} closed={closed} onClose={() => setDaysOf(null)} />
      )}
      {daysOf && daysOf.payType === "FIXED" && (
        <WorkersFormModal project={project} onClose={() => setDaysOf(null)} />
      )}
      {paying && (
        <CreateExpense isOpen isClose={() => setPaying(null)} accounts={accounts.filter((a) => !isArchived(a))}
          initialData={{
            projectId: project.id,
            workerId: paying.id,
            amount: (balances[paying.id]?.balance ?? 0) > 0 ? String(balances[paying.id].balance) : "",
            description: t("workers.payDescription", { name: paying.name }),
            currency: paying.currency,
          }} />
      )}
    </section>
  );
};

export default WorkersSection;