// Not scored: two gaps per model, looking for leaked markers, wrong formats and templates that change twinny's prompt.
import fs from "node:fs"; import path from "node:path"
import { ROOT, T, init, loadTasks, prepare } from "./tasks.mjs"; import { api, stream, unloadAll } from "./ollama.mjs"
await init()
const all = loadTasks(), picks = ["py/stock_ledger/3", "ts/basket/3"].map((id) => all.find((t) => t.id === id))
const models = process.argv[2] ? process.argv[2].split(",") : JSON.parse(fs.readFileSync(path.join(ROOT, "models.json"), "utf8"))
for (const model of models) {
  const show = await api("/api/show", { model })
  await unloadAll(); await api("/api/generate", { model, prompt: "x = 1\n", stream: false, keep_alive: "2m", options: { num_predict: 1 } })
  const ps = (await api("/api/ps")).models[0]
  console.log(`\n## ${model} | format ${T.resolveFimFormat(model, "automatic")} | ${show.details.quantization_level} | VRAM ${(ps.size_vram / 1e9).toFixed(1)} of ${(ps.size / 1e9).toFixed(1)} GB, context ${ps.context_length}`)
  console.log("template:", JSON.stringify((show.template || "").slice(0, 230)), "| system:", JSON.stringify((show.system || "").slice(0, 80)), "| params:", (show.parameters || "").replace(/\s+/g, " ").slice(0, 160))
  for (const t of picks) {
    const p = prepare(t, model), cs = p.newStream(), full = { ...p.body, options: { ...p.body.options, num_predict: 160 } }
    const r = await stream(full, () => false, 60000); for (const ch of r.raw) if (cs.push(ch).done) break
    const shown = p.format(cs.finish()), leak = r.raw.match(/<\|?[a-z_]*(?:fim|file|repo|endoftext|im_start|im_end)[a-z_]*\|?>|<(?:PRE|SUF|MID|EOT)>|｜/i)
    // The same prompt sent raw must use the same number of tokens, or Ollama's template is changing it.
    const count = async (raw) => (await api("/api/generate", { ...full, raw, stream: false, prompt: `// ${raw} ${"z".repeat(3)}\n` + full.prompt, options: { ...full.options, num_predict: 1 } })).prompt_eval_count
    const [a, b] = p.body.raw ? ["raw", "raw"] : [await count(false), await count(true)]
    console.log(`${t.id} | prompt tokens templated ${a} raw ${b} | leak ${leak ? JSON.stringify(leak[0]) : "none"} | ${r.stats?.eval_count} tok, ${r.stats?.done_reason}, cut by "${cs.stoppedBy}"\n   raw:   ${JSON.stringify(r.raw.slice(0, 170))}\n   shown: ${JSON.stringify(shown.slice(0, 150))}`)
  }
}
await unloadAll(); console.log("\nunloaded")
