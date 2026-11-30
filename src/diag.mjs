// Not scored: compares prompt formats on the models that looked wrong in precheck.mjs.
const R = new URL("./", import.meta.url).href
const { init, loadTasks, prepare } = await import(R + "tasks.mjs"); const { api, unloadAll } = await import(R + "ollama.mjs")
await init(); const all = loadTasks(), picks = ["py/stock_ledger/3", "ts/basket/3", "py/shift_rota/1"].map((id) => all.find((t) => t.id === id))
const J = (s) => JSON.stringify(s)
const forms = {
  "starcoder2:7b": (p, s) => `<fim_prefix>${p}<fim_suffix>${s}<fim_middle>`,
  "codegemma:7b-code": (p, s) => `<|fim_prefix|>${p}<|fim_suffix|>${s}<|fim_middle|>`,
  "deepseek-coder:6.7b-base": (p, s) => `<｜fim▁begin｜>${p}<｜fim▁hole｜>${s}<｜fim▁end｜>`,
}
for (const [model, form] of Object.entries(forms)) {
  const sh = await api("/api/show", { model, verbose: true }), mi = sh.model_info
  console.log("\n##", model, "| pre-tokenizer:", mi["tokenizer.ggml.pre"] ?? "MISSING", "| type:", mi["tokenizer.ggml.model"], "| add_bos:", mi["tokenizer.ggml.add_bos_token"], "| caps:", sh.capabilities)
  await unloadAll()
  for (const t of picks) {
    const p = prepare(t, model), opt = { ...p.body.options, num_predict: 80 }
    const go = async (label, x) => { try { const r = await api("/api/generate", { model, stream: false, keep_alive: "2m", options: opt, ...x }); console.log("  ", label.padEnd(22), `${r.prompt_eval_count} tok ->`, J(r.response.slice(0, 130))) } catch (e) { console.log("  ", label, "ERR", e.message) } }
    console.log(t.id, "| wants", J(t.solution.slice(0, 80)), "\n   twinny prompt starts", J(p.body.prompt.slice(0, 90)), "ends", J(p.body.prompt.slice(-60)))
    const { prefix, suffix } = p.prefixSuffix
    await go("twinny", { prompt: p.body.prompt })
    await go("twinny, raw", { prompt: p.body.prompt, raw: true })
    await go("plain FIM, raw", { prompt: form(prefix, suffix), raw: true })
    await go("Ollama suffix field", { prompt: prefix, suffix })
  }
}
// No twinny involved: if these are junk, the installed model or Ollama is at fault.
console.log("\n## codegemma:7b-code without twinny, temperature 0")
for (const prompt of ["def add(a, b):\n    return", "<|fim_prefix|>def add(a, b):\n    return <|fim_suffix|>\n\nprint(add(1, 2))\n<|fim_middle|>"]) {
  const r = await api("/api/generate", { model: "codegemma:7b-code", prompt, raw: true, stream: false, options: { temperature: 0, num_predict: 24 } })
  console.log("  ", J(prompt), "->", J(r.response))
}
await unloadAll(); console.log("unloaded")
