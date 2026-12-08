import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { usePreferences } from "../../hooks/usePreferences";
import { INSTALLED_KEY, isStandalone } from "../../utils/pwa/install";
import {
  GUIDE_SEEN_KEY, doneCount, hiddenKey, quickStartSteps, readFlag, setFlag, showQuickStart,
} from "../../utils/guide/quickStart";
import overview from "../../styles/components/overview/overview.module.scss";
import styles from "../../styles/pages/guide/guide.module.scss";
import i18n from "../../configuration/i18n";

// "Get started": the first steps for a new user, at the top of the overview.
// Each step ticks itself from the user's data; the card goes when all are done or it is hidden.
const QuickStartCard = ({ accounts, transactions }) => {
  const { currentUser } = useAuth();
  const { preferences, isLoaded } = usePreferences();
  const key = hiddenKey(currentUser?.username);
  const [hidden, setHidden] = useState(() => readFlag(key));

  // until the preferences arrive, "base currency" would look undone for a moment
  if (!isLoaded) return null;

  const steps = quickStartSteps({
    accounts,
    transactions,
    baseCurrency: preferences.baseCurrency,
    installed: isStandalone() || readFlag(INSTALLED_KEY),
    guideSeen: readFlag(GUIDE_SEEN_KEY),
  });
  if (!showQuickStart(steps, hidden)) return null;

  const hide = () => {
    setFlag(key);
    setHidden(true);
  };

  return (
    <section className={`${overview.card} ${styles.quickStart}`} aria-labelledby="quick-start">
      <div className={overview.cardHeader}>
        <h3 id="quick-start" className={overview.cardTitle}>{i18n.t("quickStart.title")}</h3>
        <span className={overview.empty}>
          {i18n.t("quickStart.progress", { done: doneCount(steps), total: steps.length })}
        </span>
      </div>
      <div className={styles.progress} role="progressbar" aria-valuemin={0} aria-valuemax={steps.length}
        aria-valuenow={doneCount(steps)} aria-label={i18n.t("quickStart.title")}>
        <span style={{ width: `${(doneCount(steps) / steps.length) * 100}%` }} />
      </div>
      <ol className={styles.quickSteps}>
        {steps.map((step) => (
          <li key={step.id} data-done={step.done}>
            <span className={styles.check} aria-hidden="true">{step.done ? "✓" : ""}</span>
            <span className={styles.quickText}>
              {i18n.t(`quickStart.steps.${step.id}`)}
              {step.done && <span className={styles.srOnly}> ({i18n.t("quickStart.done")})</span>}
            </span>
            {!step.done && (
              <Link className={overview.link} to={step.link}>{i18n.t(`quickStart.go.${step.id}`)}</Link>
            )}
          </li>
        ))}
      </ol>
      <button type="button" className={styles.hideQuickStart} onClick={hide}>
        {i18n.t("quickStart.hide")}
      </button>
    </section>
  );
};

export default QuickStartCard;
