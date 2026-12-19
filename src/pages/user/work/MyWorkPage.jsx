import React, { useRef, useState } from "react";
import WorkCalendar from "../../../components/work/WorkCalendar";
import LoadingSpinner from "../../../components/displays/LoadingSpinner.jsx";
import { useMyWork } from "../../../hooks/useMyWork.js";
import { formatAmount } from "../../../utils/currencies/amountFormat";
import { balanceState } from "../../../utils/projects/workers";
import admin from "../../../styles/components/admin/admin.module.scss";
import overview from "../../../styles/components/overview/overview.module.scss";
import styles from "../../../styles/pages/projects/projects.module.scss";
import i18n from "../../../configuration/i18n";
import WorkMessages from "../../../components/work/WorkMessages";

const stateClass = { owed: overview.in, advance: overview.negative, settled: overview.out };

const terms = (w) => {
  const pay = i18n.t(`workers.payTypes.${w.payType}`);
  if (w.payType === "FIXED") return `${pay} · ${i18n.t("workers.jobsCount", { count: (w.jobs ?? []).length })}`;
  const per = i18n.t(w.payType === "MONTHLY" ? "workers.perMonth" : "workers.perDay");
  return `${pay} · ${formatAmount(w.rate, w.currency)} / ${per}`;
};

// One project where the user works: what he earned, got and is owed, his days, months and payments.
const WorkCard = ({ item }) => {
  const { worker, balance } = item;
  const state = balanceState(balance?.balance ?? 0);
  // the messages part is open, and what the worker is objecting to (a day or a payment)
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [objection, setObjection] = useState(null);
  const messagesRef = useRef(null);
  const object = (next) => {
    setObjection(next);
    setMessagesOpen(true);
    setTimeout(() => messagesRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" }), 0);
  };
  const objectDay = (date) =>
    object({ aboutType: "DAY", aboutDate: date, label: { key: "workMessages.objectingDay", values: { date } } });
  const objectPayment = (p) =>
    object({ aboutType: "PAYMENT", aboutPaymentId: p.id, label: { key: "workMessages.objectingPayment", values: { date: p.date ?? "" } } });
  return (
    <section className={overview.card} aria-labelledby={`work-${item.projectId}-${worker.id}`}>
      <div className={overview.cardHeader}>
        <h3 id={`work-${item.projectId}-${worker.id}`} className={overview.cardTitle}>{item.projectName}</h3>
        {item.projectClosed && <span className={styles.badge}>{i18n.t("work.closed")}</span>}
      </div>
      <p className={styles.workTerms}>
        {item.ownerName ? `${i18n.t("work.owner", { name: item.ownerName })} · ` : ""}{terms(worker)}
        {worker.endDate ? ` · ${i18n.t("workers.ended")}` : ""}
      </p>

      <div className={overview.month}>
        <div className={overview.stat}>
          <span className={overview.muted}>{i18n.t("work.earned")}</span>
          <span className={overview.statValue}>{formatAmount(balance?.due ?? 0, worker.currency)}</span>
        </div>
        <div className={overview.stat}>
          <span className={overview.muted}>{i18n.t("work.received")}</span>
          <span className={overview.statValue}>{formatAmount(balance?.paid ?? 0, worker.currency)}</span>
        </div>
        <div className={overview.stat}>
          <span className={overview.muted}>{i18n.t(`work.state.${state}`)}</span>
          <span className={`${overview.statValue} ${stateClass[state]}`}>
            {formatAmount(Math.abs(balance?.balance ?? 0), worker.currency)}
          </span>
        </div>
      </div>
      {balance?.monthSoFar != null && (
        <p className={styles.workTerms}>{i18n.t("workers.monthSoFar")}: {formatAmount(balance.monthSoFar, worker.currency)}</p>
      )}

      {worker.payType !== "FIXED" && (
        <details className={styles.workDetails}>
          <summary>{i18n.t("work.myDays")}</summary>
          <WorkCalendar projectId={item.projectId} workerId={worker.id} onObjectDay={objectDay} />
        </details>
      )}

      {worker.payType === "MONTHLY" && (balance?.months ?? []).length > 0 && (
        <details className={styles.workDetails}>
          <summary>{i18n.t("work.months")}</summary>
          <ul className={styles.workList}>
            {balance.months.map((m) => (
              <li key={m.month} className={styles.workRow}>
                <span>
                  {m.month}
                  {m.deductedDays?.length ? (
                    <span className={`${styles.small} ${styles.smallBlock}`}>
                      {i18n.t("workers.deducted", {
                        count: m.deductedDays.length,
                        days: m.deductedDays.map((d) => Number(d.slice(8))).join(", "),
                      })}
                    </span>
                  ) : null}
                </span>
                <span>{formatAmount(m.wage, worker.currency)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {worker.payType === "FIXED" && (
        <details className={styles.workDetails} open>
          <summary>{i18n.t("workers.jobs")}</summary>
          <ul className={styles.workList}>
            {(worker.jobs ?? []).map((j) => (
              <li key={j.id} className={styles.workRow}>
                <span>
                  {j.description}
                  <span className={`${styles.small} ${styles.smallBlock}`}>
                    {j.doneDate ? `${i18n.t("workers.jobDone")} · ${j.doneDate}` : i18n.t("workers.jobNotDone")}
                  </span>
                </span>
                <span>{formatAmount(j.amount, worker.currency)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      <details className={styles.workDetails}>
        <summary>{i18n.t("work.payments", { count: item.payments.length })}</summary>
        {item.payments.length === 0 ? (
          <p className={overview.empty}>{i18n.t("work.noPayments")}</p>
        ) : (
          <ul className={styles.workList}>
            {item.payments.map((p, i) => (
              <li key={p.id ?? `${p.date}-${i}`} className={styles.workRow}>
                <span>
                  <span dir="ltr">{p.date}</span>
                  <button type="button" className={`${styles.linkButton} ${styles.smallBlock}`} onClick={() => objectPayment(p)}>
                    {i18n.t("workMessages.objectPayment")}
                  </button>
                </span>
                <span>
                  {formatAmount(p.amount, p.currency)}
                  {p.currency !== p.settledCurrency && (
                    <span className={`${styles.small} ${styles.smallBlock}`}>
                      {i18n.t("work.settled", { amount: formatAmount(p.settled, p.settledCurrency) })}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </details>
      <details ref={messagesRef} className={styles.workDetails} open={messagesOpen}
        onToggle={(e) => setMessagesOpen(e.currentTarget.open)}>
        <summary>
          {i18n.t("workMessages.title")}
          {item.unreadMessages > 0 && (
            <span className={styles.countBadge} aria-label={i18n.t("workMessages.unread", { count: item.unreadMessages })}>
              {item.unreadMessages}
            </span>
          )}
        </summary>
        {messagesOpen && (
          <WorkMessages projectId={item.projectId} workerId={worker.id} payments={item.payments}
            objection={objection} onCancelObjection={() => setObjection(null)} />
        )}
      </details>
    </section>
  );
};

// "My work": every project where the user is a worker. Read only: the owner records the days
// and the payments; the worker sees his own numbers and nothing of the owner's money.
const MyWorkPage = () => {
  const { work, isLoading, isError } = useMyWork();
  return (
    <div className={admin.page}>
      <h2 className={admin.title}>{i18n.t("work.title")}</h2>
      <p className={admin.muted} style={{ margin: 0 }}>{i18n.t("work.hint")}</p>
      {isLoading ? (
        <LoadingSpinner />
      ) : isError ? (
        <p className={admin.muted} role="alert">{i18n.t("work.error")}</p>
      ) : work.length === 0 ? (
        <p className={admin.muted}>{i18n.t("work.none")}</p>
      ) : (
        work.map((item) => <WorkCard key={`${item.projectId}-${item.worker.id}`} item={item} />)
      )}
    </div>
  );
};

export default MyWorkPage;