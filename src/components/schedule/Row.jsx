import React from "react";
import i18n from "../../configuration/i18n";
import styles from "../../styles/components/schedule/row.module.scss";
import { format } from "date-fns";
import { formatAmount } from "../../utils/currencies/amountFormat";
import { intervalKey } from "../../utils/schedules/scheduleForm";
import { dateFnsLocale, toCalendarDay } from "../../utils/dates";
import { onEnterOrSpace } from "../../utils/accessibility";
import { scheduleTypeKey } from "../../utils/debts/scheduleTypes";
const Row = ({ schedule, onClick }) => {
  const day = toCalendarDay(schedule.executionDate);
  const interval = intervalKey(schedule.scheduleInterval);
  return (
    <div
      className={styles.rowContainer}
      data-type={schedule.transactionType}
      data-active={schedule.isActive === false ? "false" : "true"}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={onEnterOrSpace(onClick)}
      
    >
      <p>{formatAmount(schedule.amountSend, schedule.sourceCurrency ?? schedule.sourceAccount?.currency)}</p>
      <p>{schedule.name}
        {schedule.isActive === false && (
          <span className={styles.pausedBadge}>{i18n.t("scheduleInfo.paused")}</span>
        )}
      </p>
      <p>{interval ? i18n.t(interval) : schedule.scheduleInterval}</p>
      {/* the day itself, not moved by the time zone */}
      <p>{day ? format(day, "d MMM yyyy", { locale: dateFnsLocale(i18n.language) }) : ""}</p>
      <p className={styles.transactionType} data-type={schedule.transactionType}>
        {i18n.t(scheduleTypeKey(schedule.transactionType))}
      </p>
    </div>
  );
}; 

export default Row;
