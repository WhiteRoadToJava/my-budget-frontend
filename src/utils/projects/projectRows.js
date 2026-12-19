// Pure helpers for the transactions list on the project page: who a row belongs to,
// which filter chips to show, and the filter itself.
import { filterTransactions } from "../transactions/transactionList";

export const ROW_KINDS = ["all", "partner", "worker", "client", "expense", "income"];

// how many rows are shown at first, and how many more each "show more" adds
export const PAGE_SIZE = 30;

const PERSON_FIELD = { partner: "partnerId", worker: "workerId", client: "clientId" };
const PEOPLE = {
  partner: (project) => project?.partners,
  worker: (project) => project?.workers,
  client: (project) => project?.clients,
};

export const isPersonKind = (kind) => Boolean(PERSON_FIELD[kind]);

export const peopleOf = (project, kind) => PEOPLE[kind]?.(project) ?? [];

// a person chip is shown only when the project has such people
export const rowKinds = (project) => ROW_KINDS.filter((k) => !isPersonKind(k) || peopleOf(project, k).length > 0);

// a filter from the address bar may name a kind or a person that is not (or no longer) in the project
export const normalizeRowsFilter = (project, { kind, person } = {}) => {
  const safeKind = rowKinds(project).includes(kind) ? kind : "all";
  const safePerson = isPersonKind(safeKind) && peopleOf(project, safeKind).some((p) => p.id === person) ? person : "";
  return { kind: safeKind, person: safePerson };
};

export const filterProjectRows = (rows = [], { kind = "all", person = "", query = "", categoryName } = {}) => {
  let list = rows;
  if (kind === "expense") list = list.filter((t) => t.type === "expense");
  else if (kind === "income") list = list.filter((t) => t.type === "incomse");
  else if (isPersonKind(kind)) {
    const field = PERSON_FIELD[kind];
    list = list.filter((t) => (person ? t[field] === person : Boolean(t[field])));
  }
  return filterTransactions(list, { query, categoryName });
};