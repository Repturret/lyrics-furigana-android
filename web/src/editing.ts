import {
  type ExceptionStore,
  type ReadingException,
  sameSpot,
  type Song,
  type Spot,
  withEntry,
  withoutEntry,
} from "../../lyrics-furigana/src/engine/exceptions.ts";
import { isKanjiish } from "../../lyrics-furigana/src/engine/kana.ts";

/** What saving a reading for a pressed word does, apart from the screen it is done on. */

/** The playing song as exceptions know it: its URI, under its name and first artist. */
export function songOf(
  track: { title: string; artist: string; uri: string | null },
  store: ExceptionStore
): Song {
  const artist = track.artist.split(", ")[0];
  const title = artist ? `${track.title} - ${artist}` : track.title;
  if (track.uri) return { id: track.uri, title };
  const known = store.reading.find((entry) => entry.songId && entry.songTitle === title);
  return { id: known?.songId ?? `title:${title}`, title };
}

/** The readings saved for one word on its own: for a place, for a song and for everywhere. */
export type Saved = {
  part?: ReadingException;
  song?: ReadingException;
  everywhere?: ReadingException;
};

export function savedFor(
  store: ExceptionStore,
  surface: string,
  song?: Song,
  spot?: Spot
): Saved {
  const word = store.reading.filter((entry) => entry.match === surface);
  const whole = word.filter(
    (entry) => !entry.spot && entry.start === 0 && entry.end === surface.length
  );
  return {
    part:
      song &&
      spot &&
      word.find((entry) => entry.songId === song.id && entry.spot && sameSpot(entry.spot, spot)),
    song: song && whole.find((entry) => entry.songId === song.id),
    everywhere: whole.find((entry) => !entry.songId),
  };
}

export function savedWord(
  store: ExceptionStore,
  entry: ReadingException,
  found: Saved
): ExceptionStore {
  // Saved more widely than before: the narrower reading would otherwise still hide it here.
  let next = store;
  if (!entry.spot && found.part) next = withoutEntry(next, found.part.id);
  if (!entry.songId && found.song) next = withoutEntry(next, found.song.id);
  return withEntry(next, entry);
}

/**
 * The word at `at` for a kanji that has no reading: the unread kanji standing together there.
 * `read` is what does have one. A reading saved for a word on its own gives way to a kanji next to
 * it, so `context` holds the word together with such neighbours.
 */
export function bareWord(
  text: string,
  read: { surface: string; start: number }[],
  at: number
): { surface: string; start: number; context: string } | undefined {
  const kanji = (i: number) => i >= 0 && i < text.length && isKanjiish(text[i]);
  const bare = (i: number) =>
    kanji(i) && !read.some((word) => i >= word.start && i < word.start + word.surface.length);
  if (!bare(at)) return undefined;
  let start = at;
  let end = at + 1;
  while (bare(start - 1)) start--;
  while (bare(end)) end++;
  let from = start;
  let to = end;
  while (kanji(from - 1)) from--;
  while (kanji(to)) to++;
  return {
    surface: text.slice(start, end),
    start,
    context: to - from > end - start ? text.slice(from, to) : "",
  };
}

export type Box = { left: number; top: number; right: number; bottom: number };

const distance = (box: Box, x: number, y: number): number =>
  Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));

/** Which word was meant: each is its boxes (the reading and the kanji under it). -1 for none. */
export function nearest(words: Box[][], x: number, y: number): number {
  let best = -1;
  let closest = Infinity;
  words.forEach((boxes, index) => {
    const far = Math.min(...boxes.map((box) => distance(box, x, y)));
    if (far < closest) {
      closest = far;
      best = index;
    }
  });
  return best;
}
