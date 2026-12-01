import api from "./axios";

// The user's projects (a car to sell, an excavator, land...), each with its totals per currency:
// { id, name, kind, status, startDate, endDate, notes, budget, budgetCurrency, createdAt, closedAt,
//   totals: [{ currency, moneyIn, moneyOut, profit }], transactions }
export const getProjects = async () => (await api.get("/user/projects")).data;

export const getProject = async (id) => (await api.get(`/user/projects/${id}`)).data;

export const createProject = async (project) => (await api.post("/user/projects", project)).data;

export const updateProject = async (id, project) => (await api.put(`/user/projects/${id}`, project)).data;

export const closeProject = async (id) => (await api.patch(`/user/projects/${id}/close`)).data;

export const reopenProject = async (id) => (await api.patch(`/user/projects/${id}/reopen`)).data;

// only a project without transactions; otherwise 409
export const deleteProject = async (id) => {
  await api.delete(`/user/projects/${id}`);
};

// the whole partners list: [{ id?, name, accountId?, share }], shares adding up to 100
export const updatePartners = async (id, partners) =>
  (await api.put(`/user/projects/${id}/partners`, partners)).data;



// one partner's statement in a project as a PDF (made by the backend): a Blob to save or share
export const downloadPartnerStatementPdf = async (projectId, partnerId, lang) =>
  (await api.get(`/user/projects/${projectId}/partners/${partnerId}/statement.pdf`, {
    params: { lang },
    responseType: "blob",
  })).data;