// Projects: pure helpers for the pages, the forms and the report filter.

export const PROJECT_KINDS = ["DEAL", "SERVICE", "TRADING", "MIXED"];
export const KIND_OPTIONS = PROJECT_KINDS.map((kind) => ({ value: kind, label: `projects.kinds.${kind}` }));

// the report filter: personal money only (the default), everything, or one project's id
export const WITHOUT_PROJECTS = "none";
export const ALL_PROJECTS = "all";

export const isClosed = (project) => project?.status === "CLOSED";

// open projects first, then by newest; the server sends newest first
export const sortProjects = (projects = []) =>
  [...projects].sort((a, b) => Number(isClosed(a)) - Number(isClosed(b)));

// what the "Project" field offers: the open projects, and the row's own project even when
// it is closed since (so editing an old row keeps its link)
export const pickerProjects = (projects = [], currentId = "") =>
  projects.filter((project) => !isClosed(project) || project.id === currentId);

export const filterByProject = (transactions = [], filter = WITHOUT_PROJECTS) => {
  if (filter === ALL_PROJECTS) return transactions;
  if (!filter || filter === WITHOUT_PROJECTS) return transactions.filter((t) => !t.projectId);
  return transactions.filter((t) => t.projectId === filter);
};

export const projectRows = (transactions = [], projectId) =>
  transactions.filter((t) => projectId && t.projectId === projectId);

// ---------- the project form ----------

export const emptyProjectForm = (project) => ({
  name: project?.name ?? "",
  kind: project?.kind ?? "MIXED",
  startDate: project?.startDate ?? "",
  endDate: project?.endDate ?? "",
  notes: project?.notes ?? "",
  budget: project?.budget ?? "",
  budgetCurrency: project?.budgetCurrency ?? "",
});

// "" when the form can be sent, else an i18n key (the server checks the same)
export const validateProjectForm = (form) => {
  const name = String(form.name ?? "").trim();
  if (!name) return "projects.validation.nameRequired";
  if (name.length > 100) return "projects.validation.nameTooLong";
  if (form.startDate && form.endDate && form.endDate < form.startDate) return "projects.validation.endBeforeStart";
  const budget = form.budget === "" || form.budget == null ? null : Number(form.budget);
  if (budget !== null && !(budget >= 0)) return "projects.validation.budgetPositive";
  if (budget > 0 && !form.budgetCurrency) return "projects.validation.budgetCurrency";
  if (String(form.notes ?? "").length > 1000) return "projects.validation.notesTooLong";
  return "";
};

export const toProjectRequest = (form) => {
  const budget = form.budget === "" || form.budget == null ? null : Number(form.budget);
  const hasBudget = budget !== null && budget > 0;
  return {
    name: String(form.name).trim(),
    kind: form.kind || "MIXED",
    startDate: form.startDate || null,
    endDate: form.endDate || null,
    notes: String(form.notes ?? "").trim() || null,
    budget: hasBudget ? budget : null,
    budgetCurrency: hasBudget ? form.budgetCurrency : null,
  };
};

// how much of the budget is spent: what went out in the budget's currency
export const budgetUse = (project) => {
  if (!project?.budget || !project.budgetCurrency) return null;
  const total = (project.totals ?? []).find((t) => t.currency === project.budgetCurrency);
  const spent = total?.moneyOut ?? 0;
  return { spent, budget: project.budget, currency: project.budgetCurrency, ratio: spent / project.budget };
};
