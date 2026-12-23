import { useState } from "react";
import { changeRow, rowIndex, startRows, withoutRow } from "../utils/lists/oneRow";

// Editing one row of a list that the server saves whole (workers, clients, items):
// all rows are kept, only the one being edited changes, and the whole list is sent.
// editId: the row to edit, or null to add a new one (made by makeEmpty).
export const useOneRow = (allRows, editId, makeEmpty) => {
  const [rows, setRows] = useState(() => startRows(allRows, editId, makeEmpty));
  const index = rowIndex(rows, editId);
  return {
    rows,
    row: rows[index],
    index,
    isNew: !editId,
    change: (field, value) => setRows((prev) => changeRow(prev, index, field, value)),
    // the list without this row, to delete it
    without: () => withoutRow(rows, index),
  };
};
