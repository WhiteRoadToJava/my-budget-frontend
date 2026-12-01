import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { useProjects } from "../../../hooks/useProjects";
import { partnersAcrossProjects } from "../../../utils/projects/partners";
import { formatAmount } from "../../../utils/currencies/amountFormat";
import overview from "../../../styles/components/overview/overview.module.scss";
import styles from "../../../styles/pages/projects/projects.module.scss";
import i18n from "../../../configuration/i18n";

// Every partner of every project, one card per person: what is still due to him in all his
// projects together, and each project with his share. The same person is found by the
// account linked to him, else by his name.
const PartnersPage = () => {
  const { projects, isLoading, isError } = useProjects({ force: true });
  const people = useMemo(() => partnersAcrossProjects(projects), [projects]);

  return (
    <div className={overview.page}>
      <Link className={overview.link} to="/user/projects">← {i18n.t("projects.back")}</Link>
      <h2 className={overview.title}>{i18n.t("partners.pageTitle")}</h2>
      <p className={overview.muted}>{i18n.t("partners.pageHint")}</p>

      {isLoading ? (
        <p className={overview.empty}>{i18n.t("messages.loading")}</p>
      ) : isError ? (
        <p className={overview.empty}>{i18n.t("projects.errorLoad")}</p>
      ) : people.length === 0 ? (
        <p className={overview.empty}>{i18n.t("partners.pageEmpty")}</p>
      ) : (
        <div className={styles.cards}>
          {people.map((person) => (
            <section key={person.key} className={overview.card} aria-label={person.name}>
              <h3 className={overview.cardTitle}>{person.name}</h3>

              {person.totals.length === 0 ? (
                <p className={overview.muted}>{i18n.t("partners.noMovements")}</p>
              ) : (
                person.totals.map((t) => (
                  <div key={t.currency} className={styles.totalCompact}>
                    <div className={styles.totalLine}>
                      <span className={overview.muted}>{i18n.t(t.due < 0 ? "partners.overpaid" : "partners.due")}</span>
                      <span className={`${styles.value} ${t.due < 0 ? overview.negative : overview.in}`}>
                        {formatAmount(Math.abs(t.due), t.currency)}
                      </span>
                    </div>
                    <span className={styles.small}>
                      {i18n.t("partners.capital")} {formatAmount(t.capital, t.currency)} · {i18n.t("partners.received")}{" "}
                      {formatAmount(t.received, t.currency)}
                    </span>
                  </div>
                ))
              )}

              <ul className={styles.personProjects}>
                {person.projects.map((p) => (
                  <li key={p.projectId}>
                    <Link className={overview.link} to={`/user/projects/${p.projectId}`}>{p.projectName}</Link>
                    <span className={overview.muted}>
                      {" "}{p.share}%{p.closed ? ` · ${i18n.t("projects.closed")}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

export default PartnersPage;