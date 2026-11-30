export type Row = boolean[]

/** Turns text such as "..X." into seats, where X is taken (true). */
export function parseRow(text: string): Row {
  return [...text].map(⟦(char) => char === "X"⟧)
}

/** Index of the first run of `size` free seats, or -1. */
export function findBlock(row: Row, size: number): number {
  let free = 0
  for (let i = 0; i < row.length; i++) {
    ⟦free = row[i] ? 0 : free + 1⟧
    if (free === size) return ⟦i - size + 1⟧
  }
  return -1
}

/** Books a block of seats in the first row that has room. Changes no input. */
export function book(
  rows: Row[],
  size: number
): { rows: Row[]; row: number; seat: number } | null {
  for (let r = 0; r < rows.length; r++) {
    const seat = findBlock(rows[r], size)
    if (seat === -1) continue
    const updated = rows.map((row, index) =>
      index === r ? row.map((taken, i) => ⟦taken || (i >= seat && i < seat + size)⟧) : row
    )
    return { rows: updated, row: r, seat }
  }
  return null
}

/** Share of seats taken, from 0 to 1. No seats counts as 0. */
export function occupancy(rows: Row[]): number {
  const seats = rows.flat()
  ⟦if (seats.length === 0) return 0
  return seats.filter(Boolean).length / seats.length⟧
}
//@TEST
import assert from "node:assert/strict"
import { parseRow, findBlock, book, occupancy } from "./solution.ts"
assert.deepEqual(parseRow(".X."), [false, true, false]); assert.deepEqual(parseRow(""), [])
assert.equal(findBlock(parseRow(".X..X..."), 2), 2); assert.equal(findBlock(parseRow(".X..X..."), 3), 5); assert.equal(findBlock(parseRow("X.X"), 2), -1); assert.equal(findBlock(parseRow("..."), 1), 0)
const rows = [parseRow("X.X"), parseRow("X..")]
assert.deepEqual(book(rows, 2), { rows: [parseRow("X.X"), parseRow("XXX")], row: 1, seat: 1 }); assert.deepEqual(rows[1], parseRow("X..")); assert.equal(book(rows, 3), null)
assert.equal(occupancy(rows), 0.5); assert.equal(occupancy([]), 0); assert.equal(occupancy([[]]), 0)
