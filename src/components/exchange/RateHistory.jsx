import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getRateHistory } from "../../api/exchangeRateService";
import { formatRate } from "../../utils/transactions/exchangeRate";
import { equation, formatChange, summary, withChanges } from "../../utils/exchange/rateHints";
import styles from "../../styles/pages/exchangeRates.module.scss";
import i18n from "../../configuration/i18n";

const day = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString(i18n.language, { day: "numeric", month: "short" });

// The rate of one pair on each day it was used, over the last 90 days: a line and a table.
const RateHistory = ({ from, to }) => {
  const { data: days = [], isLoading, isError } = useQuery({
    queryKey: ["rateHistory", from, to],
    queryFn: () => getRateHistory(from, to, 90),
  });

  if (isLoading) return <p className={styles.muted}>{i18n.t("exchangeRates.loading")}</p>;
  if (isError) return <p className={styles.error}>{i18n.t("exchangeRates.historyError")}</p>;
  if (days.length === 0) return <p className={styles.muted}>{i18n.t("exchangeRates.noHistory")}</p>;

  const totals = summary(days);
  return (
    <div className={styles.history}>
      <p className={styles.muted}>
        {i18n.t("exchangeRates.historyRange")}: {i18n.t("exchangeRates.lowest")}{" "}
        <bdi dir="ltr">1 {from} = {formatRate(totals.low)} {to}</bdi> · {i18n.t("exchangeRates.highest")}{" "}
        <bdi dir="ltr">1 {from} = {formatRate(totals.high)} {to}</bdi>
      </p>
      {days.length > 1 && (
        <div className={styles.chart} dir="ltr">
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={days} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
              <XAxis dataKey="day" tickFormatter={day} tick={{ fontSize: 11 }} minTickGap={24} />
              <YAxis domain={["auto", "auto"]} tickFormatter={(v) => formatRate(v)} tick={{ fontSize: 11 }} width={64} />
              <Tooltip formatter={(v) => [`1 ${from} = ${formatRate(v)} ${to}`, ""]} labelFormatter={day} />
              <Line type="linear" isAnimationActive={false} dataKey="rate" stroke="currentColor" strokeWidth={2} dot={days.length < 30} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <table className={styles.table}>
        <thead>
          <tr>
            <th>{i18n.t("exchangeRates.day")}</th>
            <th>{i18n.t("exchangeRates.rate")}</th>
            <th>{i18n.t("exchangeRates.change")}</th>
          </tr>
        </thead>
        <tbody>
          {withChanges(days).map((d) => (
            <tr key={d.day}>
              <td>{day(d.day)}</td>
              <td>{equation(from, formatRate(d.rate), to)}</td>
              <td className={d.change > 0 ? styles.up : d.change < 0 ? styles.down : styles.muted}>
                {formatChange(d.change, i18n.language)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default RateHistory;
