import api from "./axios";

// "My work": the signed-in user as a worker in other people's projects (read only).
// [{ projectId, projectName, ownerName, projectClosed,
//    worker: { id, name, payType, currency, rate, workDaysPerMonth, startDate, endDate, jobs },
//    balance: { due, paid, balance, monthSoFar, months, paidDays },
//    payments: [{ date, amount, currency, settled, settledCurrency }] }]
export const getMyWork = async () => (await api.get("/user/work")).data;

// his days in one project; month "2026-12" = only that month
export const getMyWorkAttendance = async (projectId, workerId, month) =>
  (await api.get(`/user/work/${projectId}/${workerId}/attendance`, { params: { month } })).data;

// who invites, to which project, as whom: { ownerName, projectName, workerName }
export const getWorkerInvite = async (token) =>
  (await api.get(`/user/work/invites/${encodeURIComponent(token)}`)).data;

export const acceptWorkerInvite = async (token) =>
  (await api.post(`/user/work/invites/${encodeURIComponent(token)}/accept`)).data;

// his thread with the project (the owner's messages become read)
export const getMyMessages = async (projectId, workerId) =>
  (await api.get(`/user/work/${projectId}/${workerId}/messages`)).data;

// { text, kind: MESSAGE | OBJECTION, aboutType: DAY | PAYMENT, aboutDate, aboutPaymentId }
export const sendMyMessage = async (projectId, workerId, message) =>
  (await api.post(`/user/work/${projectId}/${workerId}/messages`, message)).data;