import { describe, expect, it } from "vitest";
import { canRunBookFlight } from "../../lib/bookshop/book-flight";

const normal = { reducedMotion: false, saveData: false, effectiveType: "4g", deviceMemory: 4 };
describe("Original book animation safeguards", () => {
  it("shows the original animation on capable devices", () => expect(canRunBookFlight(normal)).toBe(true));
  it("does not download the scene when data saver is enabled", () => expect(canRunBookFlight({ ...normal, saveData: true })).toBe(false));
  it("keeps the shelf on 2G and slow-2G", () => {
    for (const effectiveType of ["2g", "slow-2g"]) expect(canRunBookFlight({ ...normal, effectiveType })).toBe(false);
  });
  it("keeps the shelf below 2GB memory", () => expect(canRunBookFlight({ ...normal, deviceMemory: 1 })).toBe(false));
  it("supports 2GB devices and browsers without memory detection", () => {
    expect(canRunBookFlight({ ...normal, deviceMemory: 2 })).toBe(true);
    expect(canRunBookFlight({ ...normal, deviceMemory: null })).toBe(true);
  });
  it("respects reduced motion", () => expect(canRunBookFlight({ ...normal, reducedMotion: true })).toBe(false));
});