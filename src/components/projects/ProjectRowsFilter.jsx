import React from "react";
import SearchInput from "../inputs/SearchInput";
import { isPersonKind, peopleOf, rowKinds } from "../../utils/projects/projectRows";
import styles from "../../styles/components/transactions/transactionFilters.module.scss";
import projectStyles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// chips for who or what the rows are about; a second row of chips picks one person;
// a search box over the description, category and account
const ProjectRowsFilter = ({ project, kind, person, onChange, query, onQueryChange }) => {
  const people = isPersonKind(kind) ? peopleOf(project, kind) : [];
  return (
    <div className={projectStyles.rowsFilter}>
      <div className={styles.filters}>
        <div className={styles.chips} role="group" aria-label={i18n.t("projectRows.label")}>
          {rowKinds(project).map((k) => (
            <button key={k} type="button" className={styles.chip} aria-pressed={kind === k}
              onClick={() => onChange({ kind: k, person: "" })}>
              {i18n.t(`projectRows.kinds.${k}`)}
            </button>
          ))}
        </div>
        <div className={styles.search}>
          <SearchInput value={query} onChange={(e) => onQueryChange(e.target.value)}
            placeholder={i18n.t("projectRows.search")} aria-label={i18n.t("projectRows.search")} />
        </div>
      </div>
      {people.length > 0 && (
        <div className={styles.chips} role="group" aria-label={i18n.t(`projectRows.kinds.${kind}`)}>
          <button type="button" className={styles.chip} aria-pressed={!person} onClick={() => onChange({ kind, person: "" })}>
            {i18n.t("projectRows.everyone")}
          </button>
          {people.map((p) => (
            <button key={p.id} type="button" className={styles.chip} aria-pressed={person === p.id}
              onClick={() => onChange({ kind, person: p.id })}>
              {p.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProjectRowsFilter;