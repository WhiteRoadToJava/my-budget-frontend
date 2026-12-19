import React, { useRef } from "react";
import { nextTab, panelId, tabId } from "../../utils/projects/projectTabs";
import styles from "../../styles/pages/projects/projects.module.scss";
import i18n from "../../configuration/i18n";

// A row of tabs (it scrolls sideways on a phone). badges: { workers: 3 } shows a count on a tab.
// The arrow keys move between tabs, Home and End go to the first and the last.
const ProjectTabs = ({ tabs, current, onChange, badges = {} }) => {
  const listRef = useRef(null);
  const go = (tab) => {
    onChange(tab);
    setTimeout(() => listRef.current?.querySelector(`#${tabId(tab)}`)?.focus(), 0);
  };
  const onKey = (e) => {
    const rtl = document.documentElement.dir === "rtl";
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const forward = (e.key === "ArrowLeft") === rtl;
      go(nextTab(tabs, current, forward ? 1 : -1));
    } else if (e.key === "Home") {
      e.preventDefault();
      go(tabs[0]);
    } else if (e.key === "End") {
      e.preventDefault();
      go(tabs[tabs.length - 1]);
    }
  };
  return (
    <div className={styles.tabs} role="tablist" aria-label={i18n.t("projectTabs.label")} ref={listRef} onKeyDown={onKey}>
      {tabs.map((tab) => (
        <button key={tab} id={tabId(tab)} type="button" role="tab" className={styles.tab}
          aria-selected={current === tab} aria-controls={panelId(tab)} tabIndex={current === tab ? 0 : -1}
          onClick={() => onChange(tab)}>
          {i18n.t(`projectTabs.${tab}`)}
          {(badges[tab] ?? 0) > 0 && (
            <span className={styles.countBadge} aria-label={i18n.t("projectTabs.badge", { count: badges[tab] })}>
              {badges[tab]}
            </span>
          )}
        </button>
      ))}
    </div>
  );
};

export default ProjectTabs;
