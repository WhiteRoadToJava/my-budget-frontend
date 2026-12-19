import { useMemo, useState } from "react";
import { isLong, shortList } from "../utils/lists/longList";

// the state of one long list: its search text and whether all rows are shown
export const useLongList = (list = [], textOf) => {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const result = useMemo(() => shortList(list, { query, expanded, textOf }), [list, query, expanded, textOf]);
  return { ...result, long: isLong(list), query, setQuery, expanded, setExpanded };
};
