export interface RetryOptions {
  attempts: number
  baseMs: number
  maxMs: number
}

/** The wait before retry number `retry` (from 0): doubles each time, up to maxMs. */
export function delayFor(retry: number, options: RetryOptions): number {
  return Math.min(⟦options.baseMs * 2 ** retry, options.maxMs⟧)
}

/** Every wait in order. There is one fewer wait than there are attempts. */
export function schedule(options: RetryOptions): number[] {
  return Array.from({ length: ⟦Math.max(0, options.attempts - 1)⟧ }, (_, retry) =>
    delayFor(retry, options)
  )
}

/** True for the HTTP statuses worth retrying: 408, 429 and every 5xx. */
export function isRetryable(status: number): boolean {
  return ⟦status === 408 || status === 429 || (status >= 500 && status <= 599)⟧
}

/**
 * Runs the task until it works or the attempts run out, then throws the last
 * error. `sleep` is awaited between attempts, never after the last one.
 */
export async function withRetry<T>(
  task: (attempt: number) => Promise<T>,
  options: RetryOptions,
  sleep: (ms: number) => Promise<void>
): Promise<T> {
  let lastError: unknown
  for (let attempt = 0; attempt < options.attempts; attempt++) {
    try {
      return await task(attempt)
    } catch (error) {
      ⟦lastError = error
      if (attempt < options.attempts - 1) await sleep(delayFor(attempt, options))⟧
    }
  }
  throw lastError
}
//@TEST
import assert from "node:assert/strict"
import { delayFor, schedule, isRetryable, withRetry } from "./solution.ts"
const o = { attempts: 4, baseMs: 100, maxMs: 300 }
assert.equal(delayFor(0, o), 100); assert.equal(delayFor(1, o), 200); assert.equal(delayFor(5, o), 300)
assert.deepEqual(schedule(o), [100, 200, 300]); assert.deepEqual(schedule({ ...o, attempts: 1 }), []); assert.deepEqual(schedule({ ...o, attempts: 0 }), [])
assert.deepEqual([408, 429, 500, 503, 599, 200, 404, 600, 499].map(isRetryable), [true, true, true, true, true, false, false, false, false])
const waits: number[] = []; const sleep = async (ms: number) => { waits.push(ms) }
assert.equal(await withRetry(async (n) => { if (n < 2) throw new Error("no"); return n }, o, sleep), 2); assert.deepEqual(waits, [100, 200])
waits.length = 0; await assert.rejects(withRetry(async (n) => { throw new Error("e" + n) }, o, sleep), /e3/); assert.deepEqual(waits, [100, 200, 300])
