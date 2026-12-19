import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

export const PROJECT_ROWS_ID = "project-rows";

// The project page's transactions filter lives in the address bar (?rows=worker&person=w1),
// so the "Movements" buttons in the partners, workers and clients tables can set it,
// and the browser's back button undoes it.
export const useProjectRowsFilter = () => {
  const [params, setParams] = useSearchParams();
  const kind = params.get("rows") ?? "all";
  const person = params.get("person") ?? "";

  // openTransactions: also go to the transactions tab (no "tab" in the address bar)
  const setFilter = useCallback(({ kind: nextKind = "all", person: nextPerson = "" }, openTransactions = false) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (openTransactions) next.delete("tab");
      if (nextKind === "all") next.delete("rows");
      else next.set("rows", nextKind);
      if (nextPerson) next.set("person", nextPerson);
      else next.delete("person");
      return next;
    }, { replace: true });
  }, [setParams]);

  const showMovements = useCallback((nextKind, nextPerson) => {
    setFilter({ kind: nextKind, person: nextPerson }, true);
    setTimeout(() => document.getElementById(PROJECT_ROWS_ID)?.scrollIntoView?.({ behavior: "smooth", block: "start" }), 0);
  }, [setFilter]);

  return { kind, person, setFilter, showMovements };
};