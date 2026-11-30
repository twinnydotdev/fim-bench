export const URL_ = process.env.OLLAMA || "http://127.0.0.1:11434"
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
export async function api(p, body, ms = 180000) {
  const r = await fetch(URL_ + p, { signal: AbortSignal.timeout(ms), ...(body ? { method: "POST", body: JSON.stringify(body) } : {}) })
  if (!r.ok) throw new Error(`${p} HTTP ${r.status} ${(await r.text()).slice(0, 200)}`); return r.json()
}
/** Streams a request. onText returns true to stop early, which drops the connection as twinny does. */
export async function stream(body, onText, limitMs) {
  const ctl = new AbortController(), t0 = performance.now(), out = { firstMs: null, totalMs: null, stats: null, raw: "", timedOut: false, stopped: false, loopCut: false }, loop = { last: null, run: 0 }
  const timer = setTimeout(() => { out.timedOut = true; ctl.abort() }, limitMs)
  try {
    const r = await fetch(URL_ + "/api/generate", { method: "POST", body: JSON.stringify(body), signal: ctl.signal })
    if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 200)}`), { fatal: r.status < 500 })
    let buf = ""; const dec = new TextDecoder()
    read: for await (const chunk of r.body) {
      buf += dec.decode(chunk, { stream: true }); const lines = buf.split("\n"); buf = lines.pop()
      for (const line of lines) {
        if (!line) continue
        const j = JSON.parse(line); if (j.error) throw new Error("ollama: " + j.error)
        if (j.response) { const x = j.response.trim(); loop.run = x === loop.last ? loop.run + 1 : 1; loop.last = x; out.firstMs ??= performance.now() - t0; out.raw += j.response; if (onText(j.response)) { out.stopped = true; break read } }
        if (j.done) out.stats = j
      }
    }
    // A model stuck on one token gets cut off with no "done" message. That is its answer, so don't retry it (a retry would be a
    // second chance). Anything else with no "done" message is a dropped connection. 30 matches the cut-offs in diagnostics/cutoffs.txt.
    if (!out.stopped && !out.stats) { if (loop.run >= 30) out.loopCut = true; else throw new Error("stream cut off") }
  } catch (e) { if (!out.timedOut) throw e } finally { clearTimeout(timer); out.totalMs = performance.now() - t0; ctl.abort() }
  return out
}
/** Retries when the tunnel drops; waits up to an hour for it to come back. */
export async function patient(fn) {
  for (let tries = 0; ; tries++) try { return await fn() } catch (e) {
    if (e.fatal || tries >= 3) throw e
    console.log("request failed, waiting for Ollama:", e.message); let up = false
    for (let i = 0; i < 360 && !up; i++) { await sleep(10000); up = await api("/api/version", null, 8000).then(() => true, () => false) }
    if (!up) throw e
  }
}
export async function unloadAll() {
  for (const m of (await api("/api/ps")).models) await api("/api/generate", { model: m.name, keep_alive: 0 })
  for (let i = 0; i < 60; i++) { if (!(await api("/api/ps")).models.length) return; await sleep(500) }
  throw new Error("a model would not unload")
}
