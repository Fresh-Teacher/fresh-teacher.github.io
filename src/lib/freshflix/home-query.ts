import { queryOptions } from "@tanstack/react-query";
import { getHome, getHomeMore } from "./movie-api";

export const homeQuery = queryOptions({ queryKey: ["home", 10], queryFn: () => getHome(), staleTime: 600_000 });
export const homeMoreQuery = queryOptions({ queryKey: ["home-more", 10], queryFn: () => getHomeMore(), staleTime: 600_000 });
