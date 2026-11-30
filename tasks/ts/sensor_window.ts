export interface Reading {
  at: number
  value: number
}

/** The average, or null when there are no values. */
export function average(values: number[]): number | null {
  if (values.length === 0) return null
  return ⟦values.reduce((sum, value) => sum + value, 0) / values.length⟧
}

/** Readings from `start` up to, but not including, `end`. */
export function between(readings: Reading[], start: number, end: number): Reading[] {
  return readings.filter((reading) => ⟦reading.at >= start && reading.at < end⟧)
}

/** The middle value. With an even count, the average of the two in the middle. */
export function median(values: number[]): number | null {
  if (values.length === 0) return null
  const sorted = ⟦[...values].sort((a, b) => a - b)⟧
  const middle = Math.floor(sorted.length / 2)
  ⟦if (sorted.length % 2 === 1) return sorted[middle]
  return (sorted[middle - 1] + sorted[middle]) / 2⟧
}

/** Times at which the value rose from below the limit to at or above it. */
export function risesAbove(readings: Reading[], limit: number): number[] {
  const times: number[] = []
  for (let i = 1; i < readings.length; i++) {
    ⟦if (readings[i - 1].value < limit && readings[i].value >= limit) {
      times.push(readings[i].at)
    }⟧
  }
  return times
}
//@TEST
import assert from "node:assert/strict"
import { average, between, median, risesAbove } from "./solution.ts"
assert.equal(average([1, 2, 6]), 3); assert.equal(average([]), null)
const r = [5, 10, 8, 12, 12].map((value, at) => ({ at, value }))
assert.deepEqual(between(r, 1, 3), [r[1], r[2]]); assert.deepEqual(between(r, 9, 10), [])
const v = [10, 9, 1]; assert.equal(median(v), 9); assert.deepEqual(v, [10, 9, 1]); assert.equal(median([1, 2, 3, 10]), 2.5); assert.equal(median([]), null); assert.equal(median([4]), 4)
assert.deepEqual(risesAbove(r, 10), [1, 3]); assert.deepEqual(risesAbove(r, 5), []); assert.deepEqual(risesAbove([], 1), [])
