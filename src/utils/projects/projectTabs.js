// The tabs of the project page. The tab is in the address bar (?tab=workers);
// no tab means the transactions, the one used most.
export const PROJECT_TABS = ["transactions", "sales", "items", "partners", "workers", "about"];
export const DEFAULT_TAB = "transactions";

// the ids that tie a tab to its panel
export const tabId = (tab) => `project-tab-${tab}`;
export const panelId = (tab) => `project-panel-${tab}`;

// a notification about a worker's message opens /user/projects/<id>?messages=<workerId>: the workers tab
export const tabFromParams = (params) => {
  const tab = params.get("tab");
  if (PROJECT_TABS.includes(tab)) return tab;
  if (params.has("messages")) return "workers";
  return DEFAULT_TAB;
};

// what the workers tab shows on its badge: new messages and open objections of all workers
export const workersBadge = (inbox = []) =>
  inbox.reduce((n, i) => n + (i.unread ?? 0) + (i.openObjections ?? 0), 0);

// the next tab for the arrow keys (dir: 1 or -1), going round
export const nextTab = (tabs, current, dir) => {
  const i = tabs.indexOf(current);
  return tabs[(i + dir + tabs.length) % tabs.length];
};
