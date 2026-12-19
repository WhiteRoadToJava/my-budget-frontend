// Pure helpers for editing one row of a list that the server saves whole.

// the rows to start with: all of them, plus an empty one at the end when adding
export const startRows = (allRows = [], editId, makeEmpty) => (editId ? allRows : [...allRows, makeEmpty()]);

// the row being edited: the one with editId, else the last (the new one)
export const rowIndex = (rows = [], editId) => {
  const found = editId ? rows.findIndex((r) => r.id === editId) : -1;
  return found < 0 ? rows.length - 1 : found;
};

export const changeRow = (rows, index, field, value) =>
  rows.map((r, i) => (i === index ? { ...r, [field]: value } : r));

export const withoutRow = (rows, index) => rows.filter((_, i) => i !== index);
