import { describe, expect, it } from "vitest";
import { buildPlaybackReport, sourceDetails } from "@/studio/playback-report";
describe("safe owner playback report",()=>{
 it("distinguishes provider proxy and HLS, omits signed URL and secret query",()=>{
  const token="some-secret-signature";
  const url="https://api.reelplexi.com/v1/stream/proxy?token="+token;
  const result=buildPlaybackReport({app:"Fresh TV",mode:"Direct",url,diagnostic:{recordId:"123",providerOrigin:"https://fresh.example",linkField:"stream_url",format:"HLS",providerStatus:"accepted"},result:"Failed",mediaCode:4,mediaHint:"DEMUXER_ERROR_COULD_NOT_OPEN "+url});
  expect(result).toContain("Reelplexi signed proxy");
  expect(result).toContain("Record: 123");
  expect(result).not.toContain(token);
  expect(result).not.toContain("/v1/stream/proxy");
  expect(sourceDetails("https://cdn.example/demo.m3u8?token="+token,false).player).toBe("HLS");
 });
});
