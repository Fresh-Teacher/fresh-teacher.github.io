import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { ADSENSE_CLIENT, ADSENSE_SCRIPT, ADSENSE_SLOTS, queueAd } from "@/lib/freshflix/adsense";
import { findLugandaStreams } from "@/lib/freshflix/luganda-movies";
import { jsonLd, selectedStreamIndex, translatorNames, vjSlug } from "@/lib/freshflix/seo";

describe("Unified translator identity", () => {
  it("selects VJ Emmy from a shared Evil Dead Rise link", () => {
    const streams = findLugandaStreams("Evil Dead Rise", "2023");
    expect(streams[selectedStreamIndex(streams, "vj-emmy")]?.vj).toBe("VJ Emmy");
  });
  it("ignores an unavailable translator without picking a different cut", () => {
    expect(selectedStreamIndex(findLugandaStreams("Evil Dead Rise", "2023"), "vj-unknown")).toBe(-1);
  });
  it("lists multipart translators only once", () => {
    expect(translatorNames(findLugandaStreams("Guardians of the Galaxy Vol. 3", "2023"))).toEqual(["VJ Junior"]);
  });
  it("keeps individual parts shareable", () => {
    expect(vjSlug("VJ Junior · Part 2")).toBe("vj-junior-part-2");
  });
  it("escapes HTML in structured data", () => {
    expect(jsonLd({ name: "</script>" })).not.toContain("<");
  });
});

describe("Publisher configuration", () => {
  it("uses the supplied publisher ID", () => {
    expect(ADSENSE_CLIENT).toBe("ca-pub-8782637659456848");
    expect(ADSENSE_SCRIPT).toBe("https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8782637659456848");
  });
  it("uses the catalog slot", () => { expect(ADSENSE_SLOTS.catalog).toBe("6708057658"); });
  it("uses the content slot", () => { expect(ADSENSE_SLOTS.content).toBe("7993219163"); });
  it("publishes the exact authorized seller record", () => {
    expect(readFileSync("public/ads.txt", "utf8").trim()).toBe("google.com, pub-8782637659456848, DIRECT, f08c47fec0942fa0");
  });
  it("does not reinitialize an ad", () => {
    const element = document.createElement("ins");
    vi.spyOn(element, "getBoundingClientRect").mockReturnValue({ width: 360 } as DOMRect);
    const push = vi.fn();
    queueAd(element, push);
    queueAd(element, push);
    expect(push).toHaveBeenCalledTimes(1);
  });
});