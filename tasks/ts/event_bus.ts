type Handler = (payload: unknown) => void

/** Sends named events to their handlers in the order they were added. */
export class EventBus {
  private handlers = new Map<string, Handler[]>()

  /** Adds a handler and returns a function that removes that one again. */
  on(name: string, handler: Handler): () => void {
    const entry: Handler = (payload) => handler(payload)
    this.handlers.set(name, ⟦[...(this.handlers.get(name) ?? []), entry]⟧)
    return () => {
      const current = this.handlers.get(name) ?? []
      this.handlers.set(name, ⟦current.filter((item) => item !== entry)⟧)
    }
  }

  /** Like `on`, but the handler runs at most once. */
  once(name: string, handler: Handler): () => void {
    const off = this.on(name, (payload) => {
      ⟦off()
      handler(payload)⟧
    })
    return off
  }

  /**
   * Calls every handler, even when some throw. Returns the errors thrown.
   * Handlers added while this runs are not called until next time.
   */
  emit(name: string, payload: unknown): unknown[] {
    const errors: unknown[] = []
    for (const handler of this.handlers.get(name) ?? []) {
      ⟦try {
        handler(payload)
      } catch (error) {
        errors.push(error)
      }⟧
    }
    return errors
  }
}
//@TEST
import assert from "node:assert/strict"
import { EventBus } from "./solution.ts"
const bus = new EventBus(); const seen: unknown[] = []
const h = (p: unknown) => { seen.push(p) }
const off = bus.on("x", h); bus.on("x", h); assert.deepEqual(bus.emit("x", 1), []); assert.deepEqual(seen, [1, 1])
off(); off(); seen.length = 0; bus.emit("x", 2); bus.emit("other", 3); assert.deepEqual(seen, [2])
const b2 = new EventBus(); const got: string[] = []
b2.once("e", () => { got.push("once"); b2.emit("e", 0) }); const boom = new Error("boom")
b2.on("e", () => { throw boom }); b2.on("e", () => { got.push("last") })
assert.deepEqual(b2.emit("e", 0), [boom]); assert.deepEqual(got, ["once", "last", "last"])
const b3 = new EventBus(); let n = 0; b3.on("e", () => { n++; b3.on("e", () => { n += 10 }) }); b3.emit("e", 0); assert.equal(n, 1)
const b4 = new EventBus(); let k = 0; b4.once("e", () => { k++ })(); b4.emit("e", 0); assert.equal(k, 0)
