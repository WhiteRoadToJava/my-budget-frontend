import React from "react";
import { format } from "date-fns";
import styles from "../../styles/components/accounts/transactionRow.module.scss";
import { formatNumber } from "../../utils/formating";
import transferIcon from "../../assiets/categories/icons/currency.svg";
import { categoryName, typeLabelKey } from "../../utils/transactionTypes";
import { useCategories } from "../../hooks/useCategories";
import CategoryIcon from "../categories/CategoryIcon";
import { isIncoming, isReversal, isTransferFee, otherAccountName, signedAmount } from "../../utils/transactions/transactionList";
import { dateFnsLocale } from "../../utils/dates";
import { onEnterOrSpace } from "../../utils/accessibility";
import { transactionCurrency } from "../../utils/accounts/pockets";
import i18n from "../../configuration/i18n";
// imports
import { hasImage } from "../../utils/images/images";
import { openReceipt } from "../../utils/images/openReceipt";

// showReceipt: a 📎 that opens the receipt photo, on rows that have one (the project page).
const Row = ({ transaction, onClick, showAccount = false, showReceipt = false }) => {
  const { find } = useCategories();
  const category = find(transaction.category, transaction.type);
  const incoming = isIncoming(transaction);
  const other = otherAccountName(transaction);
  const isFee = isTransferFee(transaction);
  const isTransfer = transaction.type === "in-transfer" || transaction.type === "out-transfer" || isFee;
  const typeKey = typeLabelKey(transaction.type);
  const reversal = isReversal(transaction);
  // the sign of what the row does to the account: a reversal is the other way round
  const moneyIn = signedAmount(transaction) >= 0;

  const what = isFee
    ? i18n.t("transactionsPage.transferFee", {
      from: transaction.sourceAccount?.name ?? i18n.t("account.accountdeleted"),
      to: transaction.destinationAccount?.name ?? i18n.t("account.accountdeleted"),
    })
    : isTransfer
      ? i18n.t(incoming ? "transactionsPage.fromAccount" : "transactionsPage.toAccount", {
        name: other || i18n.t("account.accountdeleted"),
      })
      : categoryName(category) || (typeKey ? i18n.t(typeKey) : transaction.type);
  const title = reversal ? i18n.t("cancel.reversalOf", { what }) : what;

  const accountName = showAccount ? transaction.sourceAccount?.name : null;
  const currency = transactionCurrency(transaction);
  const date = new Date(transaction.createdAt);
  const validDate = !Number.isNaN(date.getTime());
  // a row waiting in the outbox has no details on the server yet: not opened
  const open = transaction.pending ? undefined : onClick;

  return (
    <div
      className={styles.row}
      data-type={transaction.type}
      data-cancelled={transaction.cancelled ? "true" : undefined}
      data-reversal={reversal ? "true" : undefined}
      data-pending={transaction.pending ? "true" : undefined}
      onClick={open}
      role={open ? "button" : undefined}
      tabIndex={open ? 0 : undefined}
      onKeyDown={open ? onEnterOrSpace(open) : undefined}
    >
      <span className={styles.icon} aria-hidden="true">
        {isTransfer ? <img src={transferIcon} alt="" /> : <CategoryIcon category={category} fallback={transferIcon} />}
      </span>

      <span className={styles.main}>
        <span className={styles.title}>
          {title}
          {transaction.cancelled && !reversal && (
            <span className={styles.cancelledBadge}>{i18n.t("cancel.cancelled")}</span>
          )}
          {transaction.pending && (
            <span className={styles.cancelledBadge}>{i18n.t("pwa.pendingBadge")}</span>
          )}
          {showReceipt && !reversal && hasImage(transaction.image) && (
            <button
              type="button"
              className={styles.receipt}
              title={i18n.t("transactionDetails.openImage")}
              aria-label={i18n.t("transactionDetails.openImage")}
              onClick={(e) => {
                e.stopPropagation(); // the photo, not the details
                openReceipt(transaction.image.url);
              }}
              onKeyDown={(e) => e.stopPropagation()}
            >
              📎
            </button>
          )}
        </span>
        <span className={styles.meta}>
          {accountName && <span>{accountName}</span>}
          {typeKey && !isTransfer && transaction.type.startsWith("debt") && (
            <span>{i18n.t(typeKey)}</span>
          )}
          {transaction.description && <span className={styles.description}>{transaction.description}</span>}
        </span>
      </span>

      <span className={styles.side}>
        <span className={styles.amount} data-direction={moneyIn ? "in" : "out"}>
          {moneyIn ? "+" : "−"}
          {formatNumber(Math.abs(Number(transaction.amount ?? 0)))}
          {currency && <span className={styles.currency}>{currency}</span>}
        </span>
        {validDate && (
          <span className={styles.date}>
            {format(date, "d MMM", { locale: dateFnsLocale(i18n.language) })}
          </span>
        )}
      </span>
    </div>
  );
};

export default Row;
