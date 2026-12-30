import { describe, expect, it } from "vitest";
import { parseDirectStream } from "@/studio/server/reelplexi-stream";
describe("Reelplexi direct-stream response", () => {
  it("returns format and field only when owner diagnostics are requested", () => {
    const answer = {data:{stream_url:"https://media.example/demo.mkv?token=test",format:"mkv"}};
    expect(parseDirectStream(answer,"sk_live_test",true)).toMatchObject({diagnostic:{linkField:"stream_url",format:"MKV / Matroska"}});
    expect(parseDirectStream(answer,"sk_live_test")).not.toHaveProperty("diagnostic");
  });
  const key = "sk_live_test_private";
  it("reads a signed native stream and detects HLS from the manifest path", () => {
    const url = "https://media.example/playlist.m3u8?token=example";
    expect(parseDirectStream({data:{stream_url:url}},key)).toEqual({url,hls:true});
  });
  it("accepts an official top-level stream when unrelated data is also present", () => {
    const url = "https://media.example/test.mp4?token=example";
    expect(parseDirectStream({data:{title:"Test"},stream_url:url},key)).toEqual({url,hls:false});
  });
  it("does not substitute download links, embedded players or missing video links", () => {
    expect(parseDirectStream({data:{download_url:"https://media.example/test.mp4",embed_url:"https://media.example/embed/1"}},key)).toHaveProperty("error");
  });
  it("refuses insecure or secret-bearing links", () => {
    for (const url of ["http://media.example/test.mp4", "https://media.example/test.mp4?key=anything", "https://media.example/test.mp4?token="+key, "https://secret@media.example/test.mp4"]) {
      expect(parseDirectStream({stream_url:url},key)).toHaveProperty("error");
    }
  });
});
