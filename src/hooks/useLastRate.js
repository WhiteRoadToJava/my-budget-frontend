import { useQuery } from "@tanstack/react-query";
import { getLatestRate } from "../api/exchangeRateService";

// The last rate the user used or saved for a pair (1 from = rate to), or null.
// Same cache as the transfer form, so a pair is asked for once a minute at most.
export const useLastRate = (from, to) => {
  const enabled = Boolean(from && to && from !== to);
  const { data } = useQuery({
    queryKey: ["exchangeRate", from, to],
    queryFn: () => getLatestRate(from, to),
    enabled,
    staleTime: 60_000,
  });
  return enabled ? data ?? null : null;
};
