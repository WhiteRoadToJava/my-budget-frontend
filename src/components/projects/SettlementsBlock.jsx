import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Button from "../btns/Button";
import DeleteConfimation from "../modals/DeleteConfirmation";
import SettlementFormModal from "./SettlementFormModal";
import CreateTransfer from "../transfers/CreateTransfer";
import { deleteSettlement, getSettlements } from "../../api/projectService";
import { formatAmount } from "../../utils/currencies/amountFormat";
import { isSettled, suggestSettlements, transferDraftFor, unassignedByCurrency } from "../../utils/projects/settlements";
import overview from "../../styles/components/overview/overview.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

const day = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString(i18n.language,
  { day: "numeric", month: "short", year: "numeric" });

// Under the partners table: "Settle up" (who pays whom so nothing is left due), the
// settlements already recorded, and the button to record one.
const SettlementsBlock = ({ project, accounts = [] }) => {
  const queryClient = useQueryClient();
  const partners = project.partners ?? [];
  const closed = project.status === "CLOSED";
  const [form, setForm] = useState(null); // null, or the starting fields of the form
  const [transfer, setTransfer] = useState(null); // the transfer draft to open after saving
  const [toDelete, setToDelete] = useState(null);
  const query = useQuery({ queryKey: ["settlements", project.id], queryFn: () => getSettlements(project.id) });
  const settlements = query.data ?? [];

  const remove = useMutation({
    mutationFn: (id) => deleteSettlement(project.id, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["settlements", project.id] });
      setToDelete(null);
    },
  });

  if (partners.length < 2) return null;
  const nameOf = (id) => partners.find((p) => p.id === id)?.name ?? i18n.t("transactionDetails.partnerDeleted");
  const suggestions = suggestSettlements(partners);
  const unassigned = unassignedByCurrency(partners);

  const saved = (settlement, withTransfer) => {
    setForm(null);
    if (withTransfer) {
      setTransfer(transferDraftFor(settlement, partners, i18n.t("settlements.transferDescription", {
        from: nameOf(settlement.fromPartnerId), to: nameOf(settlement.toPartnerId), project: project.name,
      })));
    }
  };

  return (
    <div className={styles.settlements}>
      <div className={overview.cardHeader}>
        <h4 className={styles.statementTitle}>{i18n.t("settlements.settleUp")}</h4>
        {!closed && (
          <Button variant="edit-outlined" text={i18n.t("settlements.add")} onClick={() => setForm({})} />
        )}
      </div>

      {isSettled(partners) ? (
        <p className={overview.in}>{i18n.t("settlements.allSettled")}</p>
      ) : suggestions.length === 0 ? (
        <p className={overview.muted}>{i18n.t("settlements.nothingToSuggest")}</p>
      ) : (
        <ul className={styles.statement}>
          {suggestions.map((s) => (
            <li key={`${s.currency}-${s.fromPartnerId}-${s.toPartnerId}`} className={`${styles.statementRow} ${styles.suggestionRow}`}>
              <span>
                {i18n.t("settlements.suggestion", { from: nameOf(s.fromPartnerId), to: nameOf(s.toPartnerId) })}
              </span>
              <strong>{formatAmount(s.amount, s.currency)}</strong>
              {!closed && (
                <button type="button" className={styles.linkButton} onClick={() => setForm(s)}>
                  {i18n.t("settlements.record")}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {unassigned.map((u) => (
        <p key={u.currency} className={overview.muted}>
          {i18n.t("settlements.unassigned", { amount: formatAmount(Math.abs(u.amount), u.currency) })}
        </p>
      ))}

      {settlements.length > 0 && (
        <>
          <h4 className={styles.statementTitle}>{i18n.t("settlements.recorded")}</h4>
          <ul className={styles.statement}>
            {settlements.map((s) => (
              <li key={s.id} className={`${styles.statementRow} ${styles.settlementRow}`}>
                <span className={overview.muted}>{day(s.date)}</span>
                <span>
                  {i18n.t("settlements.paidTo", { from: nameOf(s.fromPartnerId), to: nameOf(s.toPartnerId) })}
                  {s.note ? <span className={overview.muted}> · {s.note}</span> : null}
                </span>
                <strong>{formatAmount(s.amount, s.currency)}</strong>
                {!closed && (
                  <button type="button" className={styles.linkButton} onClick={() => setToDelete(s)}>
                    {i18n.t("settlements.delete")}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {form && (
        <SettlementFormModal project={project} start={form} onClose={() => setForm(null)} onSaved={saved} />
      )}
      {transfer && (
        <CreateTransfer isOpen isClose={() => setTransfer(null)} accounts={{ accounts }} initialData={transfer} />
      )}
      {toDelete && (
        <DeleteConfimation
          isOpen
          onClose={() => setToDelete(null)}
          onDelete={() => remove.mutate(toDelete.id)}
        />
      )}
    </div>
  );
};

export default SettlementsBlock;
