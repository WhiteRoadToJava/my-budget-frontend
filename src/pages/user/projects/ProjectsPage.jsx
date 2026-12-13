import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useProjects } from "../../../hooks/useProjects";
import { useProjectsEnabled } from "../../../hooks/usePreferences";
import ProjectFormModal from "../../../components/projects/ProjectFormModal";
import ProjectTotals from "../../../components/projects/ProjectTotals";
import Button from "../../../components/btns/Button";
import { isClosed, sortProjects } from "../../../utils/projects/projects";
import overview from "../../../styles/components/overview/overview.module.scss";
import styles from "../../../styles/pages/projects/projects.module.scss";
import i18n from "../../../configuration/i18n";
import GuideHint from "../../../components/guide/GuideHint";

// All projects as cards: kind, open or closed, and the money per currency.
const ProjectsPage = () => {
  const enabled = useProjectsEnabled();
  const { projects, isLoading, isError } = useProjects({ force: true });
  const [creating, setCreating] = useState(false);

  return (
    <div className={overview.page}>
      <div className={styles.header}>
        <h2 className={overview.title}>{i18n.t("projects.title")}</h2>
        <div className={styles.actions}>
          <Link className={overview.link} to="/user/projects/partners">{i18n.t("partners.pageTitle")}</Link>
          <Button text={i18n.t("projects.new")} onClick={() => setCreating(true)} />
        </div>      </div>
      <p className={overview.muted}>{i18n.t("projects.hint")}</p>
      {!enabled && (
        <p className={overview.muted}>
          {i18n.t("projects.turnedOff")} <Link className={overview.link} to="/user/settings">{i18n.t("menu.settings")}</Link>
        </p>
      )}

      {isLoading ? (
        <p className={overview.empty}>{i18n.t("messages.loading")}</p>
      ) : isError ? (
        <p className={overview.empty}>{i18n.t("projects.errorLoad")}</p>
      ) : projects.length === 0 ? (
        <>
          <p className={overview.empty}>{i18n.t("projects.empty")}</p>
          <GuideHint section="projects" />
        </>
      ) : (
        <div className={styles.cards}>
          {sortProjects(projects).map((project) => (
            <Link key={project.id} to={`/user/projects/${project.id}`} className={styles.cardLink}>
              <section className={overview.card} aria-label={project.name}>
                <div className={overview.cardHeader}>
                  <h3 className={overview.cardTitle}>{project.name}</h3>
                  <span className={`${styles.badge} ${isClosed(project) ? styles.closed : ""}`}>
                    {isClosed(project) ? i18n.t("projects.closed") : i18n.t(`projects.kinds.${project.kind ?? "MIXED"}`)}
                  </span>
                </div>
                <ProjectTotals totals={project.totals} compact />
                <span className={overview.muted}>
                  {i18n.t("projects.transactionsCount", { count: project.transactions })}
                </span>
              </section>
            </Link>
          ))}
        </div>
      )}

      {creating && <ProjectFormModal onClose={() => setCreating(false)} />}
    </div>
  );
};

export default ProjectsPage;
