/** A value with undo and redo. Only the newest `limit` older values are kept. */
export class History<T> {
  private past: T[] = []
  private future: T[] = []
  private present: T
  private readonly limit: number

  constructor(initial: T, limit: number) {
    this.present = initial
    this.limit = limit
  }

  get value(): T {
    return this.present
  }

  get canUndo(): boolean {
    return ⟦this.past.length > 0⟧
  }

  /** Sets a new value. Setting the same value again does nothing. */
  set(next: T): void {
    if (Object.is(next, this.present)) return
    this.past.push(this.present)
    if (this.past.length > this.limit) ⟦this.past.shift()⟧
    this.present = next
    ⟦this.future = []⟧
  }

  /** Goes back one value. Returns false when there is nothing to undo. */
  undo(): boolean {
    if (!this.canUndo) return false
    ⟦this.future.push(this.present)
    this.present = this.past.pop() as T⟧
    return true
  }

  /** Goes forward one value. Returns false when there is nothing to redo. */
  redo(): boolean {
    if (this.future.length === 0) return false
    ⟦this.past.push(this.present)
    this.present = this.future.pop() as T⟧
    return true
  }
}
//@TEST
import assert from "node:assert/strict"
import { History } from "./solution.ts"
const h = new History(0, 2)
assert.equal(h.canUndo, false); assert.equal(h.undo(), false); assert.equal(h.redo(), false)
h.set(1); h.set(1); h.set(2); assert.equal(h.canUndo, true)
assert.equal(h.undo(), true); assert.equal(h.value, 1); assert.equal(h.undo(), true); assert.equal(h.value, 0); assert.equal(h.undo(), false)
assert.equal(h.redo(), true); assert.equal(h.value, 1); assert.equal(h.redo(), true); assert.equal(h.value, 2); assert.equal(h.redo(), false)
h.undo(); h.set(9); assert.equal(h.redo(), false); assert.equal(h.value, 9)
h.set(10); h.set(11); h.undo(); h.undo(); assert.equal(h.value, 9); assert.equal(h.undo(), false)
