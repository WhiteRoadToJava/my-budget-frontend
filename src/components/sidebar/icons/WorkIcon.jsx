// A hard hat, for "My work" (the user as a worker in someone's project).
// The menu passes `fill` (its active or normal color); the lines are drawn in it.
// The menu's CSS fills icon paths; this icon stays lines only.
const LINE = { fill: "none" };
const WorkIcon = ({ fill = "currentColor", ...props }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke={fill} strokeWidth="1.9"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path style={LINE} d="M4 16a8 8 0 0 1 16 0" />
    <path style={LINE} d="M2.5 16h19v2.5h-19Z" />
    <path style={LINE} d="M10 8.3V5.5h4v2.8" />
    <path style={LINE} d="M8 9.2 9 16M16 9.2 15 16" />
  </svg>
);
export default WorkIcon;