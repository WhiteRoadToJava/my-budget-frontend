import api from "./axios";

// rows: [{ type, accountId, currency, amount, category, description, date }]
export const checkImport = async (fileName, rows) =>
  (await api.post("/user/import/check", { fileName, rows })).data;

// all or nothing: 400 { code: "IMPORT_INVALID", errors: [{ row, code }] }, 429 { code: "IMPORT_LIMIT" }
export const importRows = async (fileName, rows) =>
  (await api.post("/user/import", { fileName, rows })).data;

export const getImports = async () => (await api.get("/user/import")).data;

export const undoImport = async (id) => (await api.delete(`/user/import/${id}`)).data;
