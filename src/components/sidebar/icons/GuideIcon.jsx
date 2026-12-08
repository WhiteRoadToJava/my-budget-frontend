// An open book, for the "How it works" guide.
// The menu passes `fill` (its active or normal color); the lines are drawn in it.
const LINE = { fill: "none" };
const GuideIcon = ({ fill = "currentColor", ...props }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={fill} strokeWidth="1.9"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
        <path style={LINE} d="M12 6.5C10.4 5.2 8 4.5 3.5 4.5v13c4.5 0 6.9.7 8.5 2 1.6-1.3 4-2 8.5-2v-13c-4.5 0-6.9.7-8.5 2Z" />
        <path style={LINE} d="M12 6.5v13" />
    </svg>
);
export default GuideIcon;
