// Partners (investors) of a project: pure helpers for the partners form, the fields in the
// transaction forms and a partner's statement.

export const PARTNER_ROLES = ["CAPITAL", "DISTRIBUTION"];

export const emptyPartner = () => ({ id: "", name: "", accountId: "", share: "" });

// the form rows from the project's partners (the server sends them with their balances)
export const partnerRowsOf = (project) =>
  (project?.partners ?? []).map((p) => ({ id: p.id, name: p.name, accountId: p.accountId ?? "", share: String(p.share) }));

export const sharesTotal = (rows = []) =>
  Math.round(rows.reduce((sum, r) => sum + (Number(r.share) || 0), 0) * 100) / 100;

// "" when the list can be saved, else an i18n key (the server checks the same)
export const validatePartners = (rows = []) => {
  if (rows.length > 20) return "partners.validation.tooMany";
  for (const row of rows) {
    if (!String(row.name ?? "").trim()) return "partners.validation.nameRequired";
    const share = Number(row.share);
    if (!(share > 0 && share <= 100)) return "partners.validation.shareRange";
  }
  if (rows.length > 0 && Math.abs(sharesTotal(rows) - 100) > 0.01) return "partners.validation.total";
  return "";
};

export const toPartnerRequests = (rows = []) =>
  rows.map((r) => ({
    id: r.id || null,
    name: String(r.name).trim(),
    accountId: r.accountId || null,
    share: Number(r.share),
  }));

// shares split evenly, the rest of the rounding on the last one (3 partners: 33.33, 33.33, 33.34)
export const evenShares = (count) => {
  if (count <= 0) return [];
  const each = Math.floor((100 / count) * 100) / 100;
  const shares = Array(count).fill(each);
  shares[count - 1] = Math.round((100 - each * (count - 1)) * 100) / 100;
  return shares;
};

// a transfer linked to a partner: from his account he puts money in, to his account he is paid
export const roleForTransfer = (partner, sourceAccountId, destinationAccountId) => {
  if (!partner?.accountId) return "";
  if (partner.accountId === sourceAccountId) return "CAPITAL";
  if (partner.accountId === destinationAccountId) return "DISTRIBUTION";
  return "";
};

// what a row means for the partner: "capital" (he put it in or paid it), "received",
// or for a settlement "settlementPaid" / "settlementReceived"
export const partnerRowKind = (row) => {
  if (row.kind) return row.kind; // a settlement row says it itself
  if (row.partnerRole === "CAPITAL") return "capital";
  if (row.partnerRole === "DISTRIBUTION") return "received";
  return row.type === "expense" ? "capital" : "received";
};

// the row of a transfer that is the partner's side: what he sent (capital) or got (distribution);
// the other rows of the same transfer (the other account, fees) are not his
export const isPartnerSide = (t) => {
  if (t.partnerRole === "CAPITAL") return t.type === "out-transfer";
  if (t.partnerRole === "DISTRIBUTION") return t.type === "in-transfer";
  return t.type === "incomse" || t.type === "expense";
};

// What a project row is for its partners, for the transaction details:
// { kind, name } when the row is a partner's side (kind: took, paid, capital, distribution),
// or null when it belongs to no partner (the other side of his transfer and its fees too).
export const rowPartner = (row, project) => {
  if (!row?.partnerId || !isPartnerSide(row)) return null;
  const name = project?.partners?.find((p) => p.id === row.partnerId)?.name ?? null;
  const kind =
    row.partnerRole === "CAPITAL" ? "capital"
      : row.partnerRole === "DISTRIBUTION" ? "distribution"
        : row.type === "expense" ? "paid" : "took";
  return { kind, name };
};

// a partner's rows in one project, oldest first (for his statement); cancelled rows and
// their reversals are left out, like in his numbers
export const partnerStatementRows = (transactions = [], projectId, partnerId) =>
  transactions
    .filter((t) => t.projectId === projectId && t.partnerId === partnerId)
    .filter((t) => !t.cancelled && !t.reversal && isPartnerSide(t))
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));





// The partner's statement as text for WhatsApp: his numbers per currency, then his lines.
// money(amount, currency) formats an amount; t is i18n.t
export const partnerStatementText = ({ projectName, partner, rows, money, day, t }) => {
  const lines = [
    `${t("partners.statementTitle")}: ${partner.name}`,
    `${t("partners.project")}: ${projectName}`,
    t("partners.shareOf", { share: partner.share }),
  ];
  for (const a of partner.amounts) {
    lines.push(
      "",
      `— ${a.currency} —`,
      `${t("partners.capital")}: ${money(a.capital, a.currency)}`,
      `${t("partners.profitShare")}: ${money(a.profitShare, a.currency)}`,
      `${t("partners.received")}: ${money(a.received, a.currency)}`,
      `${t(a.due < 0 ? "partners.overpaid" : "partners.due")}: ${money(Math.abs(a.due), a.currency)}`,
    );
  }
  if (rows.length > 0) {
    lines.push("", t("partners.movements") + ":");
    for (const row of rows) {
      const note = row.description ? ` · ${row.description}` : "";
      lines.push(`${day(row.createdAt)}  ${t(`partners.kinds.${partnerRowKind(row)}`)}  ${money(row.amount, row.currency)}${note}`);
    }
  }
  return lines.join("\n");
};



// The same person in several projects: grouped by the account linked to him, else by his
// name (spaces and letter case ignored). Each person: his projects and his totals per currency.
export const partnersAcrossProjects = (projects = []) => {
  const people = new Map();
  for (const project of projects) {
    for (const partner of project.partners ?? []) {
      const key = partner.accountId
        ? `account:${partner.accountId}`
        : `name:${String(partner.name).trim().toLowerCase().replace(/\s+/g, " ")}`;
      if (!people.has(key)) {
        people.set(key, { key, name: partner.name, accountId: partner.accountId ?? null, projects: [], totals: [] });
      }
      const person = people.get(key);
      person.projects.push({
        projectId: project.id,
        projectName: project.name,
        closed: project.status === "CLOSED",
        share: partner.share,
        amounts: partner.amounts ?? [],
      });
      for (const a of partner.amounts ?? []) {
        let total = person.totals.find((t) => t.currency === a.currency);
        if (!total) {
          total = { currency: a.currency, capital: 0, profitShare: 0, received: 0, due: 0 };
          person.totals.push(total);
        }
        for (const field of ["capital", "profitShare", "received", "due"]) {
          total[field] = Math.round((total[field] + a[field]) * 100) / 100;
        }
      }
    }
  }
  return [...people.values()].sort((a, b) => a.name.localeCompare(b.name));
};