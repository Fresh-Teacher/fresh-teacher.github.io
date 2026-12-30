import { afterEach, describe, expect, it, vi } from "vitest";
import { probeStreamHeaders, probeVideoRange } from "@/studio/playback-report";
describe("owner stream header probe",()=>{
 afterEach(()=>vi.unstubAllGlobals());
 it("makes a HEAD request with no attached credentials or media body",async()=>{
  const fetchMock=vi.fn(async()=>new Response(null,{status:200,headers:{"content-type":"video/mp4","accept-ranges":"bytes"}}));
  vi.stubGlobal("fetch",fetchMock);
  expect(await probeStreamHeaders("https://media.example/demo?token=test")).toBe("HEAD HTTP 200; type: video/mp4; byte ranges: Supported");
  expect(fetchMock).toHaveBeenCalledWith(expect.any(String),expect.objectContaining({method:"HEAD",credentials:"omit",mode:"cors"}));
 });
 it("checks range GET without reading media data", async()=>{
  let cancelled=false;
  const f=vi.fn(async()=>new Response(new ReadableStream({cancel(){cancelled=true}}),{status:206,headers:{"content-type":"video/mp4","content-range":"bytes 0-0/12345","content-length":"1"}}));
  vi.stubGlobal("fetch",f);
  expect(await probeVideoRange("https://media.example/video?token=test")).toContain("GET bytes=0-0 HTTP 206; type: video/mp4; Content-Range: bytes 0-0/12345");
  expect(f).toHaveBeenCalledWith(expect.any(String),expect.objectContaining({method:"GET",headers:{Range:"bytes=0-0"},credentials:"omit"}));
  expect(cancelled).toBe(true);
 });
 it("does not confuse blocked CORS with a provider rejection",async()=>{
  vi.stubGlobal("fetch",vi.fn(async()=>{throw new TypeError("Failed to fetch")}));
  expect(await probeStreamHeaders("https://media.example/demo?token=test")).toBe("HEAD not observable (network or CORS restriction)");
 });
});
