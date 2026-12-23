import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { searchGuide, sectionFromHash } from "../../utils/guide/guide";
import GuideSection from "../../components/guide/GuideSection";
import { GUIDE_SEEN_KEY, setFlag } from "../../utils/guide/quickStart";
import admin from "../../styles/components/admin/admin.module.scss";
import styles from "../../styles/pages/guide/guide.module.scss";
import i18n from "../../configuration/i18n";

// "How it works": a short guide to each part of the app, in the user's language.
// /user/guide#debts opens that section (for help buttons on other pages later).
const GuidePage = () => {
  const { hash } = useLocation();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(() => new Set([sectionFromHash(hash) ?? "start"]));
  const refs = useRef({});

  const sections = useMemo(() => searchGuide(query, (key, options) => i18n.t(key, options)), [query]);
  const searching = query.trim() !== "";

  // a link to another section of this page (#debts) opens it
  const [seenHash, setSeenHash] = useState(hash);
  if (hash !== seenHash) {
    setSeenHash(hash);
    const id = sectionFromHash(hash);
    if (id && !open.has(id)) setOpen(new Set(open).add(id));
  }

  // the quick start card ticks "read how it works"
  useEffect(() => setFlag(GUIDE_SEEN_KEY), []);

  // and brings it into view
  useEffect(() => {
    const id = sectionFromHash(hash);
    if (id) refs.current[id]?.scrollIntoView?.({ block: "start", behavior: "smooth" });
  }, [hash]);

  const toggle = (id, isOpen) =>
    setOpen((current) => {
      if (current.has(id) === isOpen) return current;
      const next = new Set(current);
      if (isOpen) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <div className={admin.page}>
      <h2 className={admin.title}>{i18n.t("guide.title")}</h2>
      <p className={admin.muted} style={{ margin: 0 }}>{i18n.t("guide.hint")}</p>

      <input
        type="search"
        className={styles.search}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={i18n.t("guide.searchPlaceholder")}
        aria-label={i18n.t("guide.search")}
      />

      <div className={styles.list}>
        {sections.length === 0 && (
          <p className={admin.muted} role="status">{i18n.t("guide.noMatch", { query: query.trim() })}</p>
        )}
        {sections.map(({ id, link, help, install }) => {
          return (
            <details
              key={id}
              id={id}
              ref={(el) => { refs.current[id] = el; }}
              className={styles.section}
              open={searching || open.has(id)}
              onToggle={(e) => !searching && toggle(id, e.currentTarget.open)}
            >
              <summary className={styles.summary}>{i18n.t(`guide.sections.${id}.title`)}</summary>
              <GuideSection section={{ id, link, help, install }} />
            </details>
          );
        })}
      </div>

      <section className={admin.card} aria-labelledby="guide-not-found">
        <h3 id="guide-not-found" className={admin.cardTitle}>{i18n.t("guide.notFoundTitle")}</h3>
        <p className={admin.muted} style={{ margin: 0 }}>{i18n.t("guide.notFoundText")}</p>
        <div className={admin.actions}>
          <Link className={admin.whatsapp} to="/user/support">{i18n.t("guide.askUs")}</Link>
        </div>
      </section>
    </div>
  );
};

export default GuidePage;
