export interface Note {
  id: number
  tags: string[]
}

/** Lower-cases and trims tags, dropping blanks and repeats but keeping the order. */
export function cleanTags(tags: string[]): string[] {
  const cleaned = tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean)
  return ⟦[...new Set(cleaned)]⟧
}

/** Maps each clean tag to the ids of the notes that have it. */
export function buildIndex(notes: Note[]): Map<string, number[]> {
  const index = new Map<string, number[]>()
  for (const note of notes) {
    for (const tag of cleanTags(note.tags)) {
      ⟦const ids = index.get(tag) ?? []
      ids.push(note.id)
      index.set(tag, ids)⟧
    }
  }
  return index
}

/** Ids of notes that have every tag asked for. Asking for no tags finds nothing. */
export function withAllTags(index: Map<string, number[]>, tags: string[]): number[] {
  const [first, ...rest] = cleanTags(tags).map((tag) => index.get(tag) ?? [])
  if (!first) return []
  return first.filter((id) => ⟦rest.every((ids) => ids.includes(id))⟧)
}

/** Tags with how often they are used, most used first, ties in name order. */
export function tagCounts(index: Map<string, number[]>): [string, number][] {
  return [...index]
    .map(([tag, ids]): [string, number] => [tag, ids.length])
    .sort((a, b) => ⟦b[1] - a[1] || a[0].localeCompare(b[0])⟧)
}
//@TEST
import assert from "node:assert/strict"
import { cleanTags, buildIndex, withAllTags, tagCounts } from "./solution.ts"
assert.deepEqual(cleanTags([" Home", "work", "home", " "]), ["home", "work"]); assert.deepEqual(cleanTags([]), [])
const ix = buildIndex([{ id: 1, tags: ["B", "a"] }, { id: 2, tags: ["a", "A"] }, { id: 3, tags: ["b", "c", "a"] }])
assert.deepEqual([...ix], [["b", [1, 3]], ["a", [1, 2, 3]], ["c", [3]]])
assert.deepEqual(withAllTags(ix, ["A", "b"]), [1, 3]); assert.deepEqual(withAllTags(ix, []), []); assert.deepEqual(withAllTags(ix, ["a", "zzz"]), []); assert.deepEqual(withAllTags(ix, ["c"]), [3])
assert.deepEqual(tagCounts(ix), [["a", 3], ["b", 2], ["c", 1]]); assert.deepEqual(tagCounts(new Map([["z", [1]], ["m", [2]]])), [["m", 1], ["z", 1]])
