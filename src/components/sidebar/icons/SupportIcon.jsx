// A speech bubble with a question mark, for the support page.
// The menu passes `fill` (its active or normal color); the lines are drawn in it.
// The menu's CSS fills icon paths when active; this icon stays lines only.
const LINE = { fill: "none" };
const SupportIcon = ({ fill = "currentColor", ...props }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={fill} strokeWidth="1.9"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
        <path style={LINE} d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.4L3.5 20.5l1.5-4.6a8.4 8.4 0 1 1 15.5-4.3Z" />
        <path style={LINE} d="M9.9 9.4a2.2 2.2 0 0 1 4.2.8c0 1.4-2.1 1.9-2.1 3.1" />
        <path style={LINE} d="M12 16.2h.01" />
    </svg>
);
export default SupportIcon;