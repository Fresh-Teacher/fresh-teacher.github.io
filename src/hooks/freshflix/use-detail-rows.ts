import { useQuery } from "@tanstack/react-query";
import { homeQuery } from "@/lib/freshflix/home-query";

/** Reuse browsing shelves without downloading the homepage on a cold detail visit. */
export function useDetailRows() {
  const { data } = useQuery({ ...homeQuery, enabled: false });
  return data?.rows ?? [];
}