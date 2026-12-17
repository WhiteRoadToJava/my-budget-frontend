import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Modal from "../modals/Modal";
import Button from "../btns/Button";
import { deleteAttendance, getAttendance, saveAttendance } from "../../api/projectService";
import { useWeekStart } from "../../hooks/usePreferences";
import { formatAmount } from "../../utils/currencies/amountFormat";
import { STATUSES, monthGrid, shiftMonth } from "../../utils/projects/workers";
import { todayString } from "../../utils/transactions/transactionDate.js";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

const weekdayName = (index) =>
  new Date(Date.UTC(2024, 0, 7 + index)).toLocaleDateString(i18n.language, { weekday: "short", timeZone: "UTC" });

const monthTitle = (key) =>
  new Date(`${key}-15T12:00:00`).toLocaleDateString(i18n.language, { month: "long", year: "numeric" });

// One worker's days, a month at a time. Clicking a day: present / absent / leave, and whether
// the day counts toward the wage ("paid day": present is, absent and leave are not, by default).
const AttendanceModal = ({ project, worker, balance, closed, onClose }) => {
  const queryClient = useQueryClient();
  const weekStartsOn = useWeekStart();
  const today = todayString();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [picked, setPicked] = useState(null); // "2026-12-04"
  const [error, setError] = useState("");

  const key = ["attendance", project.id, worker.id, month];
  const daysQuery = useQuery({ queryKey: key, queryFn: () => getAttendance(project.id, worker.id, month) });
  const byDate = Object.fromEntries((daysQuery.data ?? []).map((d) => [d.date, d]));
  const done = () => {
    queryClient.invalidateQueries({ queryKey: ["attendance", project.id, worker.id] });
    queryClient.invalidateQueries({ queryKey: ["projects"] });
    setPicked(null);
  };
  const save = useMutation({
    mutationFn: (day) => saveAttendance(project.id, { workerId: worker.id, ...day }),
    onSuccess: done,
    onError: (err) => setError(err?.response?.data?.message || i18n.t("workers.errorDay")),
  });
  const remove = useMutation({
    mutationFn: (id) => deleteAttendance(project.id, id),
    onSuccess: done,
    onError: () => setError(i18n.t("workers.errorDay")),
  });

  const outside = (date) =>
    date > today || (worker.startDate && date < worker.startDate) || (worker.endDate && date > worker.endDate);
  const thisMonth = (balance?.months ?? []).find((m) => m.month === month);
  const current = picked ? byDate[picked] : null;

  return (
    <Modal isOpen onClose={onClose}>
      <div className={formStyles.formContainer}>
        <h2 className={formStyles.title}>{i18n.t("workers.daysOf", { name: worker.name })}</h2>
        <div className={styles.calendarHeader}>
          <button type="button" className={styles.linkButton} onClick={() => setMonth(shiftMonth(month, -1))}
            aria-label={i18n.t("workers.previousMonth")}>‹</button>
          <strong>{monthTitle(month)}</strong>
          <button type="button" className={styles.linkButton} onClick={() => setMonth(shiftMonth(month, 1))}
            disabled={month >= today.slice(0, 7)} aria-label={i18n.t("workers.nextMonth")}>›</button>
        </div>

        <table className={styles.calendar}>
          <thead>
            <tr>{Array.from({ length: 7 }, (_, i) => <th key={i} scope="col">{weekdayName((weekStartsOn + i) % 7)}</th>)}</tr>
          </thead>
          <tbody>
            {monthGrid(month, weekStartsOn).map((week, w) => (
              <tr key={w}>
                {week.map((date, d) => {
                  if (!date) return <td key={d} />;
                  const row = byDate[date];
                  const label = row ? i18n.t(`workers.status.${row.status}`) : "";
                  return (
                    <td key={d}>
                      <button type="button" disabled={closed || outside(date)}
                        className={`${styles.day} ${row ? styles[`day${row.status}`] : ""} ${row && !row.paid ? styles.dayUnpaid : ""} ${picked === date ? styles.dayPicked : ""}`}
                        aria-label={`${date} ${label}${row && !row.paid ? ` · ${i18n.t("workers.unpaid")}` : ""}`}
                        aria-pressed={picked === date}
                        onClick={() => { setError(""); setPicked(date); }}>
                        {Number(date.slice(8))}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className={formStyles.hint}>{i18n.t("workers.legend")}</p>

        {picked && (
          <div className={styles.dayForm} role="group" aria-label={picked}>
            <strong dir="ltr">{picked}</strong>
            <div className={styles.actions}>
              {STATUSES.map((status) => (
                <Button key={status} type="button" variant={current?.status === status ? "primary" : "secondary"}
                  text={i18n.t(`workers.status.${status}`)} disabled={save.isPending}
                  onClick={() => save.mutate({ date: picked, status })} />
              ))}
            </div>
            {current && (
              <div className={styles.actions}>
                <label className={formStyles.checkbox}>
                  <input type="checkbox" checked={current.paid} disabled={save.isPending}
                    onChange={(e) => save.mutate({ date: picked, status: current.status, paid: e.target.checked })} />
                  {i18n.t("workers.paidDay")}
                </label>
                <button type="button" className={styles.linkButton} disabled={remove.isPending}
                  onClick={() => remove.mutate(current.id)}>{i18n.t("workers.clearDay")}</button>
              </div>
            )}
          </div>
        )}
        {error && <p className={formStyles.errorMessage} role="alert">{error}</p>}

        {worker.payType === "MONTHLY" && (
          <p className={formStyles.hint}>
            {thisMonth
              ? i18n.t("workers.monthWage", { amount: formatAmount(thisMonth.wage, worker.currency) })
              : month === today.slice(0, 7) && balance?.monthSoFar != null
                ? `${i18n.t("workers.monthSoFar")}: ${formatAmount(balance.monthSoFar, worker.currency)}`
                : ""}
            {thisMonth?.deductedDays?.length
              ? ` · ${i18n.t("workers.deducted", { count: thisMonth.deductedDays.length, days: thisMonth.deductedDays.map((d) => Number(d.slice(8))).join(", ") })}`
              : ""}
          </p>
        )}
        <div className={formStyles.buttonContainer}>
          <Button type="button" text={i18n.t("buttons.close")} onClick={onClose} />
        </div>
      </div>
    </Modal>
  );
};

export default AttendanceModal;