// node src/run.mjs <out dir> [--models a,b] [--reps 3] [--limit N] [--phase quality|speed|all]   Resumable: finished rows are skipped.
import fs from "node:fs"; import path from "node:path"; import { parseArgs } from "node:util"; import { randomUUID, createHash } from "node:crypto"
import { ROOT, T, init, loadTasks, prepare } from "./tasks.mjs"; import { grade } from "./sandbox.mjs"; import { api, stream, patient, unloadAll, sleep } from "./ollama.mjs"
const { values: o, positionals: [dir] } = parseArgs({ allowPositionals: true, options: { models: { type: "string" }, reps: { type: "string", default: "3" }, limit: { type: "string" }, phase: { type: "string", default: "all" } } })
if (!dir) throw new Error("give an output folder")
// "name#raw" is the same model, but Ollama is told not to wrap twinny's finished prompt. twinny 4.3.25 doesn't do this.
const tag = (m) => m.split("#")[0], request = (m, p) => (m.endsWith("#raw") ? { ...p.body, raw: true } : p.body)
fs.mkdirSync(dir, { recursive: true }); await init()
const models = o.models ? o.models.split(",") : JSON.parse(fs.readFileSync(path.join(ROOT, "models.json"), "utf8")), reps = +o.reps
const limited = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, "tasks/twinny-limited.json"), "utf8")))
const file = (n) => path.join(dir, n), read = (n) => (fs.existsSync(file(n)) ? fs.readFileSync(file(n), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [])
const add = (n, row) => fs.appendFileSync(file(n), JSON.stringify(row) + "\n")
// Same shuffle every time, different for each repeat, so a resumed run keeps its order.
const shuffled = (a, seed) => a.map((x) => [createHash("sha1").update(seed + x.id).digest("hex"), x]).sort((p, q) => (p[0] < q[0] ? -1 : 1)).map((p) => p[1])
const all = loadTasks(), tasks = o.limit ? shuffled(all, "limit").slice(0, +o.limit) : all

// Refuse to mix results from different models, tasks or code in one folder.
const tags = (await api("/api/tags")).models, info = {}
for (const m of models) {
  const t = tags.find((x) => x.name === tag(m)); if (!t) throw new Error("not installed: " + m)
  const show = await api("/api/show", { model: tag(m) })
  info[m] = { digest: t.digest, bytes: t.size, quant: t.details.quantization_level, params: t.details.parameter_size, template: show.template, parameters: show.parameters ?? "", fimFormat: T.resolveFimFormat(tag(m), "automatic"), rawVariant: m.endsWith("#raw") }
}
const hash = createHash("sha256")
for (const f of ["build/twinny.cjs", "SANDBOX_IMAGE", "tasks/twinny-limited.json", "src/tasks.mjs", "src/sandbox.mjs", "src/ollama.mjs", "src/run.mjs"]) hash.update(fs.readFileSync(path.join(ROOT, f)))
for (const t of all) hash.update(t.id + t.before + t.solution + t.after + t.test)
const meta = { ollama: (await api("/api/version")).version, twinny: fs.readFileSync(path.join(ROOT, "vendor/TWINNY_COMMIT"), "utf8").trim(), sandbox: fs.readFileSync(path.join(ROOT, "SANDBOX_IMAGE"), "utf8").trim(), harness: hash.digest("hex"), reps, tasks: tasks.length, models: info }
if (fs.existsSync(file("meta.json"))) {
  const { startedAt, ...old } = JSON.parse(fs.readFileSync(file("meta.json"), "utf8"))
  if (JSON.stringify(old) !== JSON.stringify(meta)) throw new Error("this folder was made with different code, models or settings; use a new one")
} else fs.writeFileSync(file("meta.json"), JSON.stringify({ ...meta, startedAt: new Date().toISOString() }, null, 1))

async function load(model, phase, rep) {
  await unloadAll()
  const warm = await api("/api/generate", { model: tag(model), prompt: "x = 1\n", stream: false, keep_alive: "5m", options: { num_predict: 1 } })
  const ps = (await api("/api/ps")).models
  if (ps.length !== 1 || ps[0].name !== tag(model)) throw new Error("another model is loaded: " + ps.map((p) => p.name))
  add("loads.jsonl", { model, phase, rep, loadMs: warm.load_duration / 1e6, size: ps[0].size, sizeVram: ps[0].size_vram, context: ps[0].context_length, at: new Date().toISOString() })
}
const rotate = (a, n) => a.slice(n % a.length).concat(a.slice(0, n % a.length))

if (o.phase !== "speed") {
  const done = new Set(read("quality.jsonl").map((r) => `${r.model}|${r.task}|${r.rep}`))
  for (let rep = 0; rep < reps; rep++) for (const model of rotate(models, rep * 3)) {
    const todo = shuffled(tasks, "q" + rep).filter((t) => !done.has(`${model}|${t.id}|${rep}`)); if (!todo.length) continue
    await patient(() => load(model, "quality", rep)); let passed = 0
    for (const t of todo) {
      const p = prepare(t, tag(model)), body = request(model, p); let cs
      const r = await patient(() => { cs = p.newStream(); return stream(body, (x) => cs.push(x).done, T.FIM_STREAM_TIMEOUT_MS) })
      const streamed = cs.finish(), shown = p.format(streamed)
      const a = await grade(t, streamed), b = shown === streamed ? a : await grade(t, shown)
      if (b.pass) passed++
      add("quality.jsonl", { model, task: t.id, module: t.module, ext: t.ext, rep, limited: limited.has(t.id), multiline: p.multiline, passShown: b.pass, whyShown: b.why, passStreamed: a.pass, shown, streamed, raw: r.raw, endedBy: cs.stoppedBy, timedOut: r.timedOut, loopCut: r.loopCut, firstMs: r.firstMs, usableMs: r.totalMs, doneReason: r.stats?.done_reason ?? null })
      await sleep(50)
    }
    console.log(new Date().toISOString(), "quality rep", rep, model, `${passed}/${todo.length} usable`)
  }
}
if (o.phase !== "quality") {
  // Speed only: never stopped early, so Ollama reports its own timings. The first line is unique, so nothing after it can be reused; then the same prompt again.
  const done = new Set(read("speed.jsonl").map((r) => `${r.model}|${r.task}|${r.rep}`)), picked = shuffled(all, "speed").slice(0, o.limit ? Math.min(3, +o.limit) : 20)
  for (let rep = 0; rep < reps; rep++) for (const model of rotate(models, rep * 3)) {
    const todo = shuffled(picked, "s" + rep).filter((t) => !done.has(`${model}|${t.id}|${rep}`)); if (!todo.length) continue
    await patient(() => load(model, "speed", rep))
    for (const t of todo) {
      const id = randomUUID(), unique = { ...t, before: `${t.ext === "py" ? "#" : "//"} ${id}\n` + t.before }
      const p = prepare(unique, tag(model)), sent = request(model, p), body = { ...sent, options: { ...sent.options, num_predict: 128 } }, res = {}
      await patient(async () => { for (const kind of ["fresh", "repeat"]) { const r = await stream(body, () => false, 60000); if (r.loopCut || r.timedOut) { res[kind] = { noTimings: r.loopCut ? "loop" : "timeout", firstMs: r.firstMs }; continue }; const s = r.stats
        res[kind] = { firstMs: r.firstMs, promptTokens: s.prompt_eval_count ?? null, promptMs: (s.prompt_eval_duration ?? 0) / 1e6, genTokens: s.eval_count, genMs: s.eval_duration / 1e6, loadMs: s.load_duration / 1e6, done: s.done_reason } } })
      add("speed.jsonl", { model, task: t.id, rep, ...res })
    }
    console.log(new Date().toISOString(), "speed rep", rep, model, todo.length)
  }
}
await unloadAll(); console.log("DONE")
