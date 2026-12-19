import React from "react";
import SearchInput from "../inputs/SearchInput";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// the search box above a long list (nothing for a short one); state comes from useLongList
export const LongListSearch = ({ state, label }) => {
  if (!state.long) return null;
  return (
    <div className={styles.listSearch}>
      <SearchInput value={state.query} onChange={(e) => state.setQuery(e.target.value)}
        placeholder={label} aria-label={label} />
    </div>
  );
};

// under a long list: "no match", "show all (N)" or "show less"
export const LongListMore = ({ state }) => {
  if (!state.long) return null;
  if (state.searching && state.found === 0) {
    return <p className={styles.listMore}>{i18n.t("longList.noMatch")}</p>;
  }
  if (state.searching) return null;
  return (
    <div className={styles.listMore}>
      <button type="button" className={styles.linkButton} aria-expanded={state.expanded}
        onClick={() => state.setExpanded(!state.expanded)}>
        {state.expanded ? i18n.t("longList.showLess") : i18n.t("longList.showAll", { count: state.found })}
      </button>
    </div>
  );
};
