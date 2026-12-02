import { describe, expect, it } from "vitest";
import { getRouter } from "@/router";

describe("SSR movie query transfer", () => {
  it("restores the initial movie data without repeating the fetch", async () => {
    const server = getRouter();
    const data = { title: "Dr. Dolittle 2", year: "2001", id: -123 };
    server.options.context?.queryClient.setQueryData(["home", 8], data);
    const state = await server.options.dehydrate?.();
    if (!state) throw new Error("Expected serialized query cache");
    const client = getRouter();
    await client.options.hydrate?.(state);
    expect(client.options.context?.queryClient.getQueryData(["home", 8])).toEqual(data);
    expect(getRouter().options.context?.queryClient.getQueryData(["home", 8])).toBeUndefined();
  });
});