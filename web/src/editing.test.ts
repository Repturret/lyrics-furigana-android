import { describe, expect, test } from "bun:test";
import {
  applyExceptions,
  buildReadingEntry,
  emptyStore,
  type ExceptionStore,
  spotOf,
  withEntry,
} from "../../lyrics-furigana/src/engine/exceptions.ts";
import { bareWord, nearest, savedFor, savedWord, songOf } from "./editing.ts";

const song = { id: "spotify:track:1", title: "歌 - 歌手" };
const spot = spotOf("君と君", 3, 2);
const entry = (reading: string, of?: typeof song, at?: typeof spot) =>
  buildReadingEntry("", "君", reading, of, at);
const store = (...entries: ReturnType<typeof entry>[]): ExceptionStore =>
  entries.reduce(withEntry, emptyStore());
const readings = (s: ExceptionStore) => s.reading.map((e) => e.reading);

test("a song is known by its URI, under its name and first artist", () => {
  const track = { title: "歌", artist: "歌手, 別人", uri: "spotify:track:1" };
  expect(songOf(track, emptyStore())).toEqual(song);
});

test("without a URI, a reading saved for the same song name lends its id", () => {
  const track = { title: "歌", artist: "歌手", uri: null };
  expect(songOf(track, store(entry("きみ", song))).id).toBe(song.id);
  expect(songOf(track, emptyStore()).id).toBe("title:歌 - 歌手");
});

test("finds what is saved for a word at each width", () => {
  const all = store(entry("くん"), entry("きみ", song), entry("あなた", song, spot));
  const found = savedFor(all, "君", song, spot);
  expect([found.part?.reading, found.song?.reading, found.everywhere?.reading]).toEqual([
    "あなた",
    "きみ",
    "くん",
  ]);
  // Another place, or another song, has only the wider ones.
  expect(savedFor(all, "君", song, spotOf("君と君", 3, 0)).part).toBeUndefined();
  expect(savedFor(all, "君", { id: "other", title: "" }, spot).song).toBeUndefined();
});

test("saving more widely than before drops the narrower reading that would hide it", () => {
  const before = store(entry("くん"), entry("きみ", song), entry("あなた", song, spot));
  const found = savedFor(before, "君", song, spot);
  expect(readings(savedWord(before, entry("ぼく"), found))).toEqual(["ぼく"]);
  expect(readings(savedWord(before, entry("ぼく", song), found))).toEqual(["くん", "ぼく"]);
  expect(readings(savedWord(before, entry("ぼく", song, spot), found))).toEqual([
    "くん",
    "きみ",
    "ぼく",
  ]);
});

test("a press picks the reading nearest to it", () => {
  const word = (left: number) => [
    { left, top: 0, right: left + 20, bottom: 10 },
    { left, top: 10, right: left + 20, bottom: 40 },
  ];
  expect(nearest([word(0), word(100)], 30, 20)).toBe(0);
  expect(nearest([word(0), word(100)], 80, 5)).toBe(1);
  expect(nearest([], 80, 5)).toBe(-1);
});

describe("picking a kanji that has no reading", () => {
  const takanaru = [{ surface: "高", start: 0 }];

  test("takes the kanji pressed", () => {
    expect(bareWord("また嗚と", [], 2)).toEqual({ surface: "嗚", start: 2, context: "" });
  });

  test("takes the bare kanji beside it too, and stops at ones that are read", () => {
    expect(bareWord("悲嗚の", [], 0)).toEqual({ surface: "悲嗚", start: 0, context: "" });
    expect(bareWord("高嗚る", takanaru, 1)?.surface).toBe("嗚");
  });

  test("is nothing on kana, or on a kanji that has a reading", () => {
    expect(bareWord("高嗚る", takanaru, 2)).toBeUndefined();
    expect(bareWord("高嗚る", takanaru, 0)).toBeUndefined();
  });

  test("saves a reading that holds, though another kanji touches it", () => {
    const word = bareWord("高嗚る", takanaru, 1);
    expect(word?.context).toBe("高嗚");
    const entry = buildReadingEntry(word.context, word.surface, "な");
    const runs = applyExceptions(
      "高嗚る",
      [{ start: 0, end: 1, reading: "たか" }],
      withEntry(emptyStore(), entry)
    );
    expect(runs.map((run) => run.reading)).toEqual(["たか", "な"]);
  });
});
