import React from "react";
import { useLastRate } from "../../hooks/useLastRate";
import { formatRate } from "../../utils/transactions/exchangeRate";
import { convert } from "../../utils/exchange/rateHints";
import { formatAmount } from "../../utils/currencies/amountFormat";
import styles from "../../styles/pages/exchangeRates.module.scss";
import i18n from "../../configuration/i18n";

const day = (iso) =>
  iso ? new Date(iso).toLocaleDateString(i18n.language, { day: "numeric", month: "short" }) : "";

// Under a field that needs a rate: "Last rate: 1 USD = 13,000 SYP (8 Dec)" and a "Use it" button.
// amount: when given, the button fills in amount × rate (in `to`) instead of the rate itself.
// onUse(value): the rate, or the converted amount.
const RateHint = ({ from, to, amount, onUse }) => {
  const last = useLastRate(from, to);
  if (!last) return null;
  const rate = Number(formatRate(last.rate));
  const converted = amount != null ? convert(amount, rate) : null;
  const value = amount != null ? converted : rate;

  return (
    <p className={styles.hint}>
      <span>
        {i18n.t("exchangeRates.lastRate")}: <bdi dir="ltr">1 {from} = {formatRate(rate)} {to}</bdi> ({day(last.updatedAt)})
        {converted != null && <> · <strong><bdi dir="ltr">{formatAmount(converted, to)}</bdi></strong></>}
      </span>
      {value != null && (
        <button type="button" className={styles.use} onClick={() => onUse(String(value))}>
          {i18n.t("exchangeRates.useIt")}
        </button>
      )}
    </p>
  );
};

export default RateHint;
