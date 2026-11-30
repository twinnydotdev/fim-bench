import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFile } from "node:child_process"; import { randomUUID } from "node:crypto"
import { ROOT } from "./tasks.mjs"
const IMAGE = fs.readFileSync(path.join(ROOT, "SANDBOX_IMAGE"), "utf8").trim()
const run = (cmd, args, timeout) => new Promise((res) => execFile(cmd, args, { timeout, maxBuffer: 1 << 20 }, (err, stdout, stderr) => res({ err, stdout, stderr })))
/** Runs one filled-in module against its tests in a fresh, locked-down container. */
export async function grade(task, fill) {
  if (!fill) return { pass: false, why: "no suggestion" }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fim-")), name = "fim-" + randomUUID(), token = randomUUID()
  try {
    fs.chmodSync(dir, 0o755)
    fs.writeFileSync(path.join(dir, `solution.${task.ext}`), task.before + fill + task.after)
    fs.writeFileSync(path.join(dir, `test.${task.ext}`), task.test + (task.ext === "py" ? `\nprint("${token}")\n` : `\nconsole.log("${token}")\n`))
    const cmd = task.ext === "py" ? ["python3", "-B", "test.py"] : ["node", "--experimental-strip-types", "--no-warnings", "test.ts"]
    const r = await run("docker", ["run", "--rm", "--name", name, "--network=none", "--read-only", "--user=65534:65534", "--cap-drop=ALL", "--security-opt=no-new-privileges",
      "--memory=256m", "--memory-swap=256m", "--pids-limit=64", "--cpus=1", "--tmpfs=/tmp:size=16m,noexec", "--log-driver=none", "-v", `${dir}:/work:ro`, "-w", "/work", IMAGE, "timeout", "-s", "KILL", "10", ...cmd], 30000)
    const code = r.err ? (r.err.code ?? "killed") : 0
    if (code === 125 || code === "ENOENT" || /Cannot connect to the Docker daemon/.test(r.stderr)) throw new Error("sandbox failed: " + r.stderr.slice(0, 300))
    const pass = code === 0 && r.stdout.trimEnd().endsWith(token) // exiting early with 0 is not a pass
    return { pass, why: pass ? "" : code === 137 || code === "killed" ? "timeout or memory" : (r.stderr.trim().split("\n").filter((l) => /Error|assert/i.test(l)).at(-1) || `exit ${code}`).slice(0, 160) }
  } finally { if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true }); await run("docker", ["rm", "-f", name], 10000) }
}
export async function pool(items, n, fn) { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k) } })); return out }
