// Helpers for the "last rate" hints in the forms and the rate history.

const round = (value, places) => {
  const f = 10 ** places;
  return Math.round(value * f) / f;
};

// The amount in the other currency at a rate, rounded to cents; null when it cannot be worked out.
export const convert = (amount, rate) => {
  const a = Number(amount);
  const r = Number(rate);
  if (!(a > 0) || !(r > 0)) return null;
  return round(a * r, 2);
};

// Each day with its change from the day before, newest first, for the history table:
// [{ day, rate, change }] where change is a fraction (0.05 = +5%) or null for the first day.
export const withChanges = (days = []) =>
  days
    .map((d, i) => ({
      ...d,
      change: i === 0 || !(days[i - 1].rate > 0) ? null : d.rate / days[i - 1].rate - 1,
    }))
    .reverse();

// "+4.2%" / "−1.0%" / "0%" in the user's language
export const formatChange = (change, language = "en") => {
  if (change == null) return "";
  if (Math.abs(change) < 0.0005) return ltr("0%");
  const text = new Intl.NumberFormat(language, { style: "percent", maximumFractionDigits: 1, minimumFractionDigits: 1 })
    .format(Math.abs(change));
  return ltr(`${change > 0 ? "+" : "−"}${text}`);
};

// lowest, highest and last rate of the history, or null when it is empty
export const summary = (days = []) => {
  if (days.length === 0) return null;
  const rates = days.map((d) => d.rate);
  return { low: Math.min(...rates), high: Math.max(...rates), last: rates[rates.length - 1] };
};

// Keeps "1 USD = 13,000 SYP" and "+4.0%" in reading order inside Arabic text
// (left-to-right isolate), so the numbers and codes do not swap places.
export const ltr = (text) => `\u2066${text}\u2069`;
export const equation = (from, rate, to) => ltr(`1 ${from} = ${rate} ${to}`);
