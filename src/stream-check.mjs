// Checks stream() against a fake Ollama: finished, stuck in a loop, dropped, and stopped early by us.
import http from "node:http"; import assert from "node:assert"
const line = (o) => JSON.stringify(o) + "\n", cases = {
  done: ["a", "b", null], loop: ["x", ...Array(31).fill("0")], short: ["x", ...Array(20).fill("0")], drop: ["a", "b"],
}
const srv = http.createServer((q, s) => { let b = ""; q.on("data", (d) => (b += d)).on("end", () => {
  for (const t of cases[JSON.parse(b).model]) s.write(t === null ? line({ response: "", done: true, done_reason: "stop" }) : line({ response: t, done: false })); s.end() }) })
await new Promise((r) => srv.listen(0, "127.0.0.1", r)); process.env.OLLAMA = `http://127.0.0.1:${srv.address().port}`
const { stream } = await import("./ollama.mjs"), go = (model, f = () => false) => stream({ model }, f, 5000)
const a = await go("done"); assert(a.stats && !a.loopCut && a.raw === "ab")
const b = await go("loop"); assert(b.loopCut && !b.stats && b.raw.length === 32)
await assert.rejects(go("short"), /cut off/); await assert.rejects(go("drop"), /cut off/)
const c = await go("drop", () => true); assert(c.stopped && !c.loopCut && c.raw === "a")
srv.close(); console.log("stream checks pass")
