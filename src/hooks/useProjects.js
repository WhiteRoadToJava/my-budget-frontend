import { useQuery } from "@tanstack/react-query";
import { getProjects } from "../api/projectService";
import { useProjectsEnabled } from "./usePreferences";

// The user's projects, fetched only when the feature is on (or when forced, e.g. to show
// the project of a row after the feature was turned off).
export const useProjects = ({ force = false } = {}) => {
  const enabled = useProjectsEnabled();
  const query = useQuery({
    queryKey: ["projects"],
    queryFn: getProjects,
    enabled: enabled || force,
    // the numbers change with every linked transaction: fetched again when a page opens
    staleTime: 0,
  });
  return { projects: query.data ?? [], enabled, isLoading: query.isLoading, isError: query.isError };
};
