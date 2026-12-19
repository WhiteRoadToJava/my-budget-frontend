import React, { useState } from "react";
import Button from "../btns/Button";
import PartnersFormModal from "./PartnersFormModal";
import PartnerStatement from "./PartnerStatement";
import SettlementsBlock from "./SettlementsBlock";
import { LongListMore, LongListSearch } from "../elements/LongList";
import { useLongList } from "../../hooks/useLongList";
import { formatAmount } from "../../utils/currencies/amountFormat";
import { expectedShares } from "../../utils/projects/sales";
import overview from "../../styles/components/overview/overview.module.scss";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// The partners of a project: each one's share, capital, part of the profit, what he got and
// what is still due to him, per currency. Pressing a partner opens his statement.
// More than 5 partners: a search box, the first 5 and "show all".
const byName = (p) => p.name;

const PartnersSection = ({ project, accounts, transactions, onMovements }) => {
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(null);
  const partners = project.partners ?? [];
  const list = useLongList(partners, byName);

  return (
    <section className={overview.card} aria-labelledby="project-partners">
      <div className={overview.cardHeader}>
        <h3 id="project-partners" className={overview.cardTitle}>{i18n.t("partners.title")}</h3>
        <Button variant="edit-outlined" text={i18n.t(partners.length ? "partners.edit" : "partners.addFirst")}
          onClick={() => setEditing(true)} />
      </div>

      {partners.length === 0 ? (
        <p className={overview.muted}>{i18n.t("partners.none")}</p>
      ) : (
        <>
          <LongListSearch state={list} label={i18n.t("longList.searchPartners")} />
          <div className={styles.tableWrap}>
            <table className={styles.partnersTable}>
              <thead>
                <tr>
                  <th scope="col">{i18n.t("partners.partnerColumn")}</th>
                  <th scope="col">{i18n.t("partners.capital")}</th>
                  <th scope="col">{i18n.t("partners.profitShare")}</th>
                  <th scope="col">{i18n.t("partners.received")}</th>
                  <th scope="col">{i18n.t("partners.due")}</th>
                </tr>
              </thead>
              <tbody>
                {list.shown.flatMap((p) => {
                  const amounts = p.amounts.length ? p.amounts : [null];
                  return amounts.map((a, i) => (
                    <tr key={`${p.id}-${a?.currency ?? "none"}`}>
                      {i === 0 && (
                        <th scope="row" rowSpan={amounts.length}>
                          <button type="button" className={styles.linkButton} onClick={() => setOpen(p)}>
                            {p.name}
                          </button>
                          <span className={overview.muted}> {p.share}%</span>
                          {onMovements && (
                            <button type="button" className={`${styles.linkButton} ${styles.smallBlock}`}
                              onClick={() => onMovements("partner", p.id)}>
                              {i18n.t("projectRows.movements")}
                            </button>
                          )}
                        </th>
                      )}
                      {a ? (
                        <>
                          <td>{formatAmount(a.capital, a.currency)}</td>
                          <td className={a.profitShare < 0 ? overview.negative : ""}>{formatAmount(a.profitShare, a.currency)}</td>
                          <td>{formatAmount(a.received, a.currency)}</td>
                          <td className={a.due < 0 ? overview.negative : overview.in}>{formatAmount(a.due, a.currency)}</td>
                        </>
                      ) : (
                        <td colSpan={4} className={overview.muted}>{i18n.t("partners.noMovements")}</td>
                      )}
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          </div>
          <LongListMore state={list} />
          {(project.sales ?? []).length > 0 && (
            <p className={overview.muted}>
              {i18n.t("partners.expectedTitle")}{" "}
              {partners.map((p) => `${p.name}: ${expectedShares(p, project.sales)
                .map((e) => formatAmount(e.amount, e.currency)).join(" + ")}`).join(" · ")}
            </p>
          )}
          <p className={overview.muted}>{i18n.t("partners.rules")}</p>
          <SettlementsBlock project={project} accounts={accounts} />
        </>
      )}

      {editing && <PartnersFormModal project={project} accounts={accounts} onClose={() => setEditing(false)} />}
      {open && (
        <PartnerStatement partner={open} projectId={project.id} projectName={project.name} transactions={transactions}
          partners={partners} onClose={() => setOpen(null)} />
      )}
    </section>
  );
};

export default PartnersSection;
