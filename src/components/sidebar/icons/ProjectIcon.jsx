// A briefcase, for the projects page.
// The menu passes `fill` (its active or normal color); the lines are drawn in it.
// The menu's CSS fills icon paths; this icon stays lines only.
const LINE = { fill: "none" };
const ProjectIcon = ({ fill = "currentColor", ...props }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke={fill} strokeWidth="1.9"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path style={LINE} d="M3.5 8.5h17v10.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5Z" />
    <path style={LINE} d="M8.5 8.5V6a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 6v2.5" />
    <path style={LINE} d="M3.5 13h17" />
    <path style={LINE} d="M11 13h2v2h-2Z" />
  </svg>
);
export default ProjectIcon;
