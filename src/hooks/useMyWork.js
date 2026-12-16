import { useQuery } from "@tanstack/react-query";
import { getMyWork } from "../api/workService";

// The projects where the user is a worker; the menu shows "My work" when there is one.
export const useMyWork = () => {
  const query = useQuery({ queryKey: ["work"], queryFn: getMyWork, staleTime: 5 * 60 * 1000 });
  const work = query.data ?? [];
  return { ...query, work, hasWork: work.length > 0 };
};