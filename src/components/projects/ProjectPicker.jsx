import React from "react";
import DropDown from "../elements/DropDown";
import { useProjects } from "../../hooks/useProjects";
import { isClosed, pickerProjects } from "../../utils/projects/projects";
import i18n from "../../configuration/i18n";

// The "Project" field of the income, expense and transfer forms. Shown only when the
// projects feature is on and there is a project to choose; the form keeps the row's
// project in its data either way, so editing never drops the link.
const ProjectPicker = ({ value = "", onChange, }) => {
  const { projects, enabled } = useProjects();
  if (!enabled) return null;
  const options = pickerProjects(projects, value);
  if (options.length === 0) return null;

  const labelOf = (id) => {
    if (!id) return i18n.t("projects.none");
    const project = projects.find((p) => p.id === id);
    if (!project) return "";
    return isClosed(project) ? `${project.name} · ${i18n.t("projects.closed")}` : project.name;
  };

  return (
    <DropDown
      label={i18n.t("projects.field")}
      name="projectId"
      list={["", ...options.map((p) => p.id)]}
      value={labelOf(value)}
      placeholder={i18n.t("projects.none")}
      renderItem={labelOf}
      onChange={(e) => onChange(e.target.value)}
    />
  );
};

export default ProjectPicker;
