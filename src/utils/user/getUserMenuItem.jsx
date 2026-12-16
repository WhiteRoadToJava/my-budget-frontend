import Calendar from "../../components/icons/calendar/Calendar.jsx";
import Home from "../../components/icons/interface/Home";
import FileCode from "../../components/icons/file_code/FolderCode";
import SettingsIcon from "../../components/sidebar/icons/SettingsIcon";
import Database from "../../components/icons/file_code/Database";
import i18n from "../../configuration/i18n.js";
import SupportIcon from "../../components/sidebar/icons/SupportIcon";
import GuideIcon from "../../components/sidebar/icons/GuideIcon";
import ProjectIcon from "../../components/sidebar/icons/ProjectIcon";
import WorkIcon from "../../components/sidebar/icons/WorkIcon";

// The user's menu: the six daily pages on top, settings, the guide and support at the bottom.
// `also`: other pages that light up the same item (the calendar is a view of the
// transactions; categories, rates and subscription are opened from the settings).
// A function, so the labels follow the current language.
// projects: the projects feature is on (settings), so its page gets a menu item.
// work: the user is a worker in someone's project, so "My work" gets a menu item.
export const getUserMenuItems = ({ projects = false, work = false } = {}) => [
    { label: i18n.t("menu.overview"), icon: <Home />, link: "/user/" },
  {
    label: i18n.t("menu.transactions"),
    icon: <FileCode />,
    link: "/user/transactions",
    also: ["/user/calendar"],
  },
  { label: i18n.t("menu.accounts"), icon: <FileCode />, link: "/user/accounts" },
  { label: i18n.t("menu.debts"), icon: <Database />, link: "/user/debts" },
  { label: i18n.t("menu.schedule"), icon: <Calendar />, link: "/user/schedule" },
  { label: i18n.t("menu.reports"), icon: <FileCode />, link: "/user/accounts/search" },
  ...(projects
    ? [{ label: i18n.t("menu.projects"), icon: <ProjectIcon />, link: "/user/projects", prefix: "/user/projects/" }]
    : []),
      ...(work
    ? [{ label: i18n.t("menu.work"), icon: <WorkIcon />, link: "/user/work", prefix: "/user/work/" }]
    : []),
  {
    label: i18n.t("menu.settings"),
    icon: <SettingsIcon />,
    link: "/user/settings",
    also: ["/user/categories", "/user/exchange-rates", "/user/subscription"],
    place: "bottom",
  },
  { label: i18n.t("menu.guide"), icon: <GuideIcon />, link: "/user/guide", place: "bottom" },
  { label: i18n.t("menu.support"), icon: <SupportIcon />, link: "/user/support", place: "bottom" },
];