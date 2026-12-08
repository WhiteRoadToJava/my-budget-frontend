import React, { useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import Modal from "../modals/Modal";
import GuideSection from "./GuideSection";
import { GUIDE_SECTIONS, sectionForPath } from "../../utils/guide/guide";
import admin from "../../styles/components/admin/admin.module.scss";
import bell from "../../styles/components/notifications/notifications.module.scss";
import details from "../../styles/components/details/detailsSheet.module.scss";
import styles from "../../styles/pages/guide/guide.module.scss";
import i18n from "../../configuration/i18n";

// The "?" in the top bar: the guide section of the page you are on, without leaving it.
// Hidden on pages without a section (the guide itself, support).
const GuideHelpButton = () => {
  const { pathname } = useLocation();
  const [openFor, setOpenFor] = useState(null); // the section id shown, or null
  const id = sectionForPath(pathname);
  const section = GUIDE_SECTIONS.find((s) => s.id === id);
  if (!section) return null;

  const close = () => setOpenFor(null);
  const shown = openFor === id ? section : null; // a new page closes it
  const label = i18n.t("guide.help");

  return (
    <>
      <button type="button" className={bell.bellButton} onClick={() => setOpenFor(id)}
        aria-haspopup="dialog" aria-label={label} title={label}>
        <span aria-hidden="true" className={styles.helpMark}>?</span>
      </button>
      {/* outside the top bar, whose blur would hold the overlay inside it */}
      {createPortal(
      <Modal isOpen={!!shown} onClose={close} className={details.sheet}>
        {shown && (
          <div className={details.inner}>
            <header className={`${details.header} ${styles.helpHeader}`}>
              <div className={details.heading}>
                <p className={details.kicker}>{i18n.t("guide.kicker")}</p>
                <h2 className={details.title}>{i18n.t(`guide.sections.${shown.id}.title`)}</h2>
              </div>
            </header>
            <GuideSection
              section={{ ...shown, link: shown.link === pathname ? null : shown.link }}
              onNavigate={close}
              extraLinks={
                <Link className={admin.quick} to={`/user/guide#${shown.id}`} onClick={close}>
                  {i18n.t("guide.fullGuide")}
                </Link>
              }
            />
          </div>
        )}
      </Modal>,
        document.body,
      )}
    </>
  );
};

export default GuideHelpButton;
