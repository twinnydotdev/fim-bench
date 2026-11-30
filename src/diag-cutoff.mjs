// Not scored: does Ollama end streams without its final "done" message? Compares StarCoder2 with a model that looks healthy.
import { init, loadTasks, prepare } from "./tasks.mjs"; import { URL_, unloadAll } from "./ollama.mjs"
await init(); const tasks = loadTasks().filter((_, i) => i % 9 === 0)
for (const model of ["starcoder2:7b", "starcoder2:7b#raw", "granite-code:8b-base"]) {
  const name = model.split("#")[0], tally = {}, examples = []; await unloadAll()
  for (const t of tasks) {
    const p = prepare(t, name), body = { ...p.body, ...(model.endsWith("#raw") ? { raw: true } : {}) }
    let end, n = 0, last = "", text = ""
    try {
      const r = await fetch(URL_ + "/api/generate", { method: "POST", body: JSON.stringify(body), signal: AbortSignal.timeout(40000) })
      end = r.status === 200 ? "no done message" : "HTTP " + r.status
      let buf = ""; const dec = new TextDecoder()
      for await (const c of r.body) { buf += dec.decode(c, { stream: true }); const l = buf.split("\n"); buf = l.pop(); for (const x of l) if (x) { last = x; const j = JSON.parse(x); if (j.error) end = "error: " + j.error; if (j.response) { n++; text += j.response } if (j.done) end = "done:" + j.done_reason } }
      if (buf) last = "PARTIAL " + buf
    } catch (e) { end = `threw ${e.name}: ${e.cause?.code ?? e.message}` }
    tally[end] = (tally[end] ?? 0) + 1
    if (!end.startsWith("done") && examples.length < 3) examples.push({ task: t.id, chunks: n, end, last: last.slice(0, 160), tail: text.slice(-100) })
  }
  console.log(model, JSON.stringify(tally)); for (const e of examples) console.log("   ", JSON.stringify(e))
}
await unloadAll()
