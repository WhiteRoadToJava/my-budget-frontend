import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { DEFAULT_TAB, tabFromParams } from "../utils/projects/projectTabs";

// the open tab of the project page, kept in the address bar so reload and back keep it
export const useProjectTab = () => {
  const [params, setParams] = useSearchParams();
  const tab = tabFromParams(params);
  const setTab = useCallback((next) => {
    setParams((prev) => {
      const p = new URLSearchParams(prev);
      if (next === DEFAULT_TAB) p.delete("tab");
      else p.set("tab", next);
      return p;
    }, { replace: true });
  }, [setParams]);
  return { tab, setTab };
};
