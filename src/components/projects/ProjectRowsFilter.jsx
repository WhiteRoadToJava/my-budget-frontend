import React from "react";
import SearchInput from "../inputs/SearchInput";
import SearchableDropDown from "../elements/SearchableDropDown";
import { MAX_PERSON_CHIPS, isPersonKind, peopleOf, personLabels, rowKinds } from "../../utils/projects/projectRows";
import styles from "../../styles/components/transactions/transactionFilters.module.scss";
import projectStyles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// chips for who or what the rows are about; a second row of chips picks one person
// (with more than MAX_PERSON_CHIPS people, a list with a search box instead);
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
      {people.length > MAX_PERSON_CHIPS && (
        <PersonPicker kind={kind} people={people} person={person} onChange={onChange} />
      )}
      {people.length > 0 && people.length <= MAX_PERSON_CHIPS && (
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

// many people: "Everyone" or one name, picked from a list that can be searched
const PersonPicker = ({ kind, people, person, onChange }) => {
  const everyone = i18n.t("projectRows.everyone");
  const labels = personLabels(people);
  const current = labels.find((l) => l.id === person)?.label ?? everyone;
  const choose = (e) => onChange({ kind, person: labels.find((l) => l.label === e.target.value)?.id ?? "" });
  return (
    <div className={projectStyles.personPicker}>
      <SearchableDropDown name={`rows-${kind}`} label={i18n.t(`projectRows.pick.${kind}`)}
        list={[everyone, ...labels.map((l) => l.label)]} value={current} onChange={choose}
        searchPlaceholder={i18n.t("projectRows.searchName")} />
    </div>
  );
};

export default ProjectRowsFilter;