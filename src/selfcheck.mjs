// Before any model runs: each real answer must pass, each empty one must fail, and twinny's own cleanup must keep real answers intact.
import fs from "node:fs"; import path from "node:path"
import { ROOT, init, loadTasks, prepare } from "./tasks.mjs"; import { grade, pool } from "./sandbox.mjs"
await init(); const tasks = loadTasks(); let bad = 0
const rows = await pool(tasks, 6, async (t) => {
  const p = prepare(t, "qwen2.5-coder:7b-base")
  const st = p.newStream(); for (const ch of t.solution) if (st.push(ch).done) break
  const cleaned = p.format(st.finish())
  const [real, empty, viaTwinny] = await Promise.all([grade(t, t.solution), grade(t, " "), grade(t, cleaned)])
  return { t, p, real, empty, viaTwinny, cleaned, stopped: st.stoppedBy }
})
for (const r of rows) {
  if (!r.real.pass) { bad++; console.log("REAL ANSWER FAILS", r.t.id, r.real.why) }
  if (r.empty.pass) { bad++; console.log("EMPTY ANSWER PASSES", r.t.id) }
  if (!r.viaTwinny.pass) { console.log("TWINNY CANNOT SHOW REAL ANSWER", r.t.id, r.stopped, r.p.multiline ? "multi" : "single", "node=" + r.p.nodeType, JSON.stringify(r.cleaned.slice(0, 110)), "|", r.viaTwinny.why) }
}
const limited = rows.filter((r) => !r.viaTwinny.pass).map((r) => r.t.id)
fs.writeFileSync(path.join(ROOT, "tasks/twinny-limited.json"), JSON.stringify(limited, null, 1) + "\n")
const n = (f) => rows.filter(f).length
console.log(`${rows.length} gaps in ${new Set(rows.map((r) => r.t.module)).size} modules | py ${n((r) => r.t.ext === "py")} ts ${n((r) => r.t.ext === "ts")} | single-line ${n((r) => !r.p.multiline)} multi-line ${n((r) => r.p.multiline)} | twinny-limited ${limited.length} | problems ${bad}`)
process.exit(bad ? 1 : 0)
