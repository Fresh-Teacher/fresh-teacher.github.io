import { describe, expect, it } from "vitest";
import { fromLink, parseEpisodes, parsePaste, pattern } from "@/studio/paste";
const vjs = [
  { id: "1", name: "VJ Junior" },
  { id: "2", name: "VJ Ice P" },
];
describe("adding movies without code", () => {
  it("reads title and VJ from the links his website uses", () => {
    expect(
      fromLink(
        "https://mobifliks.info/downloadmp4.php?file=luganda/Oceans%20Eleven%20by%20Vj%20Junior%20-%20Mobifliks.com.mp4",
        vjs,
      ),
    ).toMatchObject({ title: "Oceans Eleven", vj: "VJ Junior" });
    expect(fromLink("https://x.com/The.Last.Test.2024.VJ.Ice.P.mp4", vjs)).toMatchObject({
      title: "The Last Test",
      vj: "VJ Ice P",
      year: 2024,
    });
    expect(
      fromLink("https://x.com/Big%20Fight%20Part%202%20by%20VJ%20Newman.mp4", vjs),
    ).toMatchObject({
      title: "Big Fight Part 2",
      vj: "VJ Newman",
    });
  });
  it("reads plain links, rows in any order, tables with a heading and his old code", () => {
    expect(
      parsePaste("https://x.com/A%20Film%20by%20VJ%20Junior.mp4\n\nhttps://x.com/B,b.mp4", vjs),
    ).toHaveLength(2);
    expect(
      parsePaste(
        "1917 | 2019 | VJ Junior | War, Action | https://x.com/a.mp4 | https://x.com/a.jpg",
        vjs,
      )[0],
    ).toMatchObject({
      title: "1917",
      year: 2019,
      vj: "VJ Junior",
      videoUrl: "https://x.com/a.mp4",
      posterUrl: "https://x.com/a.jpg",
    });
    expect(
      parsePaste(
        'Title,Year,VJ,Video link,Cover\n"One, Two",2020,VJ Ice P,https://x.com/1.mp4,https://x.com/1.png',
        vjs,
      )[0],
    ).toMatchObject({ title: "One, Two", year: 2020, vj: "VJ Ice P" });
    expect(
      parsePaste(
        '{"title":"Old","year":2001,"vj":"VJ Junior","href":"https://x.com/o.mp4","genreIds":[28],"thumbnail":"https://x.com/o.jpg"},',
        vjs,
      )[0],
    ).toMatchObject({ title: "Old", genre: "Action", videoUrl: "https://x.com/o.mp4" });
    expect(() => parsePaste('{"title":"Old"', vjs)).toThrow(/bracket/);
  });
  it("joins episode links into one series", () => {
    const [s, ...rest] = parsePaste(
      "https://x.com/My%20Show%20S01E01%20VJ%20Junior.mp4\nhttps://x.com/My%20Show%20S01E02%20VJ%20Junior.mp4",
      vjs,
    );
    expect(rest).toHaveLength(0);
    expect(s).toMatchObject({ title: "My Show", kind: "Series", vj: "VJ Junior" });
    expect(s!.episodes.map((e) => e.episode)).toEqual([1, 2]);
    expect(parseEpisodes("https://a | https://b\nhttps://c", 2, 5)[1]).toEqual({
      season: 2,
      episode: 6,
      url: "https://c",
      download: "",
    });
    expect(pattern("https://x/{n}.mp4", 1, 3).split("\n")).toHaveLength(3);
  });
});
