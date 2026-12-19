import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getMyWorkAttendance } from "../../api/workService.js";
import { useWeekStart } from "../../hooks/usePreferences.js";
import { monthGrid, shiftMonth } from "../../utils/projects/workers.js";
import { todayString } from "../../utils/transactions/transactionDate.js";
import styles from "../../styles/pages/projects/projects.module.scss";
import formStyles from "../../styles/components/debts/debtForm.module.scss";
import i18n from "../../configuration/i18n.js";

const weekdayName = (index) =>
  new Date(Date.UTC(2024, 0, 7 + index)).toLocaleDateString(i18n.language, { weekday: "short", timeZone: "UTC" });

const monthTitle = (key) =>
  new Date(`${key}-15T12:00:00`).toLocaleDateString(i18n.language, { month: "long", year: "numeric" });

// onObjectDay(date): the worker taps a past day to object to it (the message box opens).
const WorkCalendar = ({ projectId, workerId, onObjectDay }) => {
  const weekStartsOn = useWeekStart();
  const today = todayString();
  const [month, setMonth] = useState(today.slice(0, 7));
  const days = useQuery({
    queryKey: ["workAttendance", projectId, workerId, month],
    queryFn: () => getMyWorkAttendance(projectId, workerId, month),
  });
  const byDate = Object.fromEntries((days.data ?? []).map((d) => [d.date, d]));
  const counts = (days.data ?? []).reduce((acc, d) => ({ ...acc, [d.status]: (acc[d.status] ?? 0) + 1 }), {});

  return (
    <div>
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
                const label = row
                  ? `${i18n.t(`workers.status.${row.status}`)}${row.paid ? "" : ` · ${i18n.t("workers.unpaid")}`}`
                  : i18n.t("work.noRecord");
                return (
                  <td key={d}>
                    {onObjectDay && date <= today ? (
                      <button type="button" title={label}
                        aria-label={`${date}: ${label}. ${i18n.t("workMessages.objectDay")}`}
                        className={`${styles.day} ${row ? styles[`day${row.status}`] : ""} ${row && !row.paid ? styles.dayUnpaid : ""}`}
                        onClick={() => onObjectDay(date)}>
                        {Number(date.slice(8))}
                      </button>
                    ) : (
                      <span title={label} aria-label={`${date}: ${label}`}
                        className={`${styles.day} ${styles.dayStatic} ${row ? styles[`day${row.status}`] : ""} ${row && !row.paid ? styles.dayUnpaid : ""}`}>
                        {Number(date.slice(8))}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className={formStyles.hint}>
        {i18n.t("work.monthCounts", { present: counts.PRESENT ?? 0, absent: counts.ABSENT ?? 0, leave: counts.LEAVE ?? 0 })}
      </p>
      <p className={formStyles.hint}>{i18n.t("workers.legend")}</p>
      {onObjectDay && <p className={formStyles.hint}>{i18n.t("workMessages.objectDayHint")}</p>}
    </div>
  );
};

export default WorkCalendar;