import React from "react";
import { Link } from "react-router-dom";
import InstallApp from "../pwa/InstallApp";
import admin from "../../styles/components/admin/admin.module.scss";
import styles from "../../styles/pages/guide/guide.module.scss";
import i18n from "../../configuration/i18n";
import { isAndroidApp } from "../../utils/pwa/androidApp";

// The words of one guide section: intro, numbered steps, tip, and its links.
// Used by the guide page and by the "?" in the top bar.
const GuideSection = ({ section, onNavigate, extraLinks = null }) => {
  const { id, link, help, install } = section;
  const steps = i18n.t(`guide.sections.${id}.steps`, { returnObjects: true });
  const tip = i18n.t(`guide.sections.${id}.tip`, { defaultValue: "" });
  return (
    <div className={styles.body}>
      <p>{i18n.t(`guide.sections.${id}.intro`)}</p>
      {Array.isArray(steps) && steps.length > 0 && (
        <ol className={styles.steps}>
          {steps.map((step, i) => <li key={i}>{step}</li>)}
        </ol>
      )}
      {tip && <p className={styles.tip}>{tip}</p>}
      {install && !isAndroidApp() && <InstallApp />}
      <div className={styles.links}>
        {link && <Link className={admin.quick} to={link} onClick={onNavigate}>{i18n.t("guide.openPage")}</Link>}
        {/* the longer public page (public/help), outside the app */}
        {help && !isAndroidApp() && (
          <a className={admin.quick} href={help} target="_blank" rel="noopener">{i18n.t("guide.readMore")}</a>
        )}
        {extraLinks}
      </div>
    </div>
  );
};

export default GuideSection;
