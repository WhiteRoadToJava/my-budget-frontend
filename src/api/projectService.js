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
// receipts: add the photos of his rows at the end (a bigger file)
export const downloadPartnerStatementPdf = async (projectId, partnerId, lang, receipts = false) =>
  (await api.get(`/user/projects/${projectId}/partners/${partnerId}/statement.pdf`, {
    params: { lang, receipts },
    responseType: "blob",
  })).data;

// receipts: add the photos of the project's rows at the end (a bigger file)
export const downloadProjectReportPdf = async (projectId, lang, receipts = false) =>
  (await api.get(`/user/projects/${projectId}/report.pdf`, { params: { lang, receipts }, responseType: "blob" })).data;
// ---------- phase 2: clients, items and sale lines ----------

// the whole clients list: [{ id?, name, phone?, notes? }]; one with sales or payments cannot be removed (409)
export const updateClients = async (id, clients) =>
  (await api.put(`/user/projects/${id}/clients`, clients)).data;

// the app opened WhatsApp with a reminder for this client; the server remembers when
export const markClientReminded = async (id, clientId) =>
  (await api.post(`/user/projects/${id}/clients/${clientId}/reminded`)).data;

// the whole items list: [{ id?, name, unit, unitLabel?, currency, price? }]; one with sales cannot be removed (409)
export const updateItems = async (id, items) =>
  (await api.put(`/user/projects/${id}/items`, items)).data;

// sale lines, newest first: [{ id, clientId, itemId, description, date, quantity, unitPrice, amount, currency, note }]
export const getSales = async (id) => (await api.get(`/user/projects/${id}/sales`)).data;

export const createSale = async (id, sale) => (await api.post(`/user/projects/${id}/sales`, sale)).data;

export const updateSale = async (id, saleId, sale) =>
  (await api.put(`/user/projects/${id}/sales/${saleId}`, sale)).data;

export const deleteSale = async (id, saleId) => {
  await api.delete(`/user/projects/${id}/sales/${saleId}`);
};

// ---------- phase 4: PDFs ----------

// one client's statement in a project, as a PDF Blob in the user's language
export const downloadClientStatementPdf = async (projectId, clientId, lang) =>
  (await api.get(`/user/projects/${projectId}/clients/${clientId}/statement.pdf`, {
    params: { lang }, responseType: "blob",
  })).data;


// ---------- settlements between partners ----------

// newest first
export const getSettlements = async (id) => (await api.get(`/user/projects/${id}/settlements`)).data;

export const createSettlement = async (id, settlement) =>
  (await api.post(`/user/projects/${id}/settlements`, settlement)).data;

export const deleteSettlement = async (id, settlementId) => {
  await api.delete(`/user/projects/${id}/settlements/${settlementId}`);
};



// ---------- workers (phase 5A) ----------

// the whole workers list; a worker with days or payments cannot be removed (409)
export const updateWorkers = async (id, workers) =>
  (await api.put(`/user/projects/${id}/workers`, workers)).data;

// one worker's days; month "2026-12" = only that month
export const getAttendance = async (id, workerId, month) =>
  (await api.get(`/user/projects/${id}/attendance`, { params: { workerId, month } })).data;

// one day: { workerId, date, status: PRESENT | ABSENT | LEAVE, paid }
export const saveAttendance = async (id, day) => (await api.put(`/user/projects/${id}/attendance`, day)).data;

export const deleteAttendance = async (id, attendanceId) => {
  await api.delete(`/user/projects/${id}/attendance/${attendanceId}`);
};

// ---------- worker accounts (phase 5B) ----------

// a new invitation link for the worker: { token, expiresAt }; an older link stops working
export const inviteWorker = async (id, workerId) =>
  (await api.post(`/user/projects/${id}/workers/${workerId}/invite`)).data;

// the worker no longer sees his work in the app (his days and payments stay)
export const unlinkWorker = async (id, workerId) => {
  await api.delete(`/user/projects/${id}/workers/${workerId}/link`);
};

// ---------- worker messages (phase 5B part B) ----------

// the thread with one worker (his messages become read)
export const getWorkerMessages = async (id, workerId) =>
  (await api.get(`/user/projects/${id}/workers/${workerId}/messages`)).data;

export const sendWorkerMessage = async (id, workerId, text) =>
  (await api.post(`/user/projects/${id}/workers/${workerId}/messages`, { text })).data;

// an objection is resolved, with an optional answer; returns the thread
export const resolveObjection = async (id, workerId, messageId, text) =>
  (await api.put(`/user/projects/${id}/workers/${workerId}/messages/${messageId}/resolve`, { text: text || null })).data;

// [{ workerId, unread, openObjections }] for the workers that have something new
export const getMessagesInbox = async (id) => (await api.get(`/user/projects/${id}/messages/inbox`)).data;