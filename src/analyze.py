"""python3 -I src/analyze.py results/full  ->  checks the run, prints tables and writes summary.json
Rules fixed before scoring: the main score uses gaps not in tasks/twinny-limited.json; all gaps are reported too.
95% ranges resample whole modules, because gaps in one module are related. Overlapping ranges are not ranked."""
import json, random, statistics as st, sys
from collections import Counter, defaultdict
from pathlib import Path
D = Path(sys.argv[1]); rd = lambda f: [json.loads(l) for l in (D / f).read_text().splitlines() if l]
meta = json.loads((D / "meta.json").read_text()); q, s, loads = rd("quality.jsonl"), rd("speed.jsonl"), rd("loads.jsonl")
M = list(meta["models"]); reps = meta["reps"]
def pct(x, p):
    x = sorted(x); k = (len(x) - 1) * p; i = int(k); return x[i] + (x[min(i + 1, len(x) - 1)] - x[i]) * (k - i)
# --- integrity
for name, rows, want in (("quality", q, len(M) * reps * meta["tasks"]), ("speed", s, len(M) * reps * 20)):
    c = Counter((r["model"], r["task"], r["rep"]) for r in rows)
    assert len(rows) == want and max(c.values()) == 1 and set(Counter(r["model"] for r in rows).values()) == {want // len(M)}, name
assert len({r["task"] for r in q if r["limited"]}) == 9
assert all(l["size"] == l["sizeVram"] for l in loads), "a model was not fully on the GPU"
print(f"integrity OK: {len(q)} quality, {len(s)} speed rows, {len(loads)} loads all 100% GPU, timeouts {sum(r['timedOut'] for r in q)}")
print("infrastructure grading errors:", Counter(r["whyShown"][:40] for r in q if "docker" in r["whyShown"].lower()))
# --- scores
modules = sorted({r["module"] for r in q}); rng = random.Random(20261130)
draws = [[rng.choice(modules) for _ in modules] for _ in range(10000)]
def score(field, keep):
    tot = {m: defaultdict(lambda: [0, 0]) for m in M}
    for r in q:
        if keep(r): t = tot[r["model"]][r["module"]]; t[0] += bool(r[field]); t[1] += 1
    rate = lambda m, mods: 100 * sum(tot[m][x][0] for x in mods) / sum(tot[m][x][1] for x in mods)
    boot = {m: [rate(m, d) for d in draws] for m in M}
    return {m: (rate(m, modules), pct(boot[m], .025), pct(boot[m], .975)) for m in M}, boot
main, boot = score("passShown", lambda r: not r["limited"])
allshown, _ = score("passShown", lambda r: True); allstream, _ = score("passStreamed", lambda r: True)
order = sorted(M, key=lambda m: -main[m][0]); out = {}
f = lambda t: f"{t[0]:5.1f} [{t[1]:4.1f}-{t[2]:4.1f}]"
print("\nmodel                      MAIN 93 gaps          all 102 shown        all 102 before cleanup")
for m in order: print(f"{m:26} {f(main[m])}   {f(allshown[m])}   {f(allstream[m])}")
print("\nclearly different under the pre-set rule (ranges don't overlap):")
for m in order: print(f"  {m:26} beats:", [x for x in order if main[m][1] > main[x][2]])
print("\nextra check, not the rule: paired difference in points, 95% range (neighbours)")
for a, b in zip(order, order[1:]):
    d = [x - y for x, y in zip(boot[a], boot[b])]; print(f"  {a} - {b}: {main[a][0]-main[b][0]:+.1f} [{pct(d,.025):+.1f} to {pct(d,.975):+.1f}]")
print("\nbreakdown, main 93 gaps (no ranges: smaller samples)")
for m in order:
    r = [x for x in q if x["model"] == m and not x["limited"]]; g = lambda k: f"{100*st.mean(x['passShown'] for x in r if k(x)):.0f}%"
    per = defaultdict(list); [per[x["task"]].append(x["passShown"]) for x in r]
    print(f"  {m:26} py {g(lambda x: x['ext']=='py')}  ts {g(lambda x: x['ext']=='ts')}  single {g(lambda x: not x['multiline'])}  multi {g(lambda x: x['multiline'])} | no suggestion {100*st.mean(not x['shown'].strip() for x in r):.0f}% | gaps whose result changed between rounds {sum(len(set(v))>1 for v in per.values())} | loops {sum(x['loopCut'] for x in r)}")
# --- speed
print("\nspeed: Ollama's own timings, 20 gaps x 3 rounds; waits are client-side and include the tunnel (twinny's debounce is not included)")
for m in order:
    r = [x for x in s if x["model"] == m]; ok = [x for x in r if not x["fresh"].get("noTimings")]; rep = [x for x in r if not x["repeat"].get("noTimings")]
    why = Counter(x[k]["noTimings"] for x in r for k in ("fresh", "repeat") if x[k].get("noTimings"))
    tps = [x["fresh"]["genTokens"] / x["fresh"]["genMs"] * 1000 for x in ok if x["fresh"]["genMs"] > 0 and x["fresh"]["genTokens"] >= 8]
    qq = [x for x in q if x["model"] == m]; first = [x["firstMs"] for x in qq if x["firstMs"] is not None]; use = [x["usableMs"] for x in qq]
    L = [l for l in loads if l["model"] == m]
    out[m] = dict(main93=main[m], all102=allshown[m], all102_before_cleanup=allstream[m], tokens_per_s=st.median(tps), tps_samples=len(tps), prompt_ms_fresh=st.median(x["fresh"]["promptMs"] for x in ok), prompt_ms_repeat=st.median(x["repeat"]["promptMs"] for x in rep),
      first_text_ms=[st.median(first), pct(first, .95)], done_ms=[st.median(use), pct(use, .95)], vram_gb=L[0]["sizeVram"] / 1e9, context=L[0]["context"], load_ms=st.median(l["loadMs"] for l in L), file_gb=meta["models"][m]["bytes"] / 1e9, quant=meta["models"][m]["quant"], missing_timings=dict(why))
    o = out[m]
    print(f"  {m:26} {o['tokens_per_s']:4.0f} tok/s (n={o['tps_samples']}) | prompt {o['prompt_ms_fresh']:3.0f} ms new, {o['prompt_ms_repeat']:2.0f} ms repeat | first text {o['first_text_ms'][0]:.0f} (p95 {o['first_text_ms'][1]:.0f}) ms | suggestion done {o['done_ms'][0]:.0f} (p95 {o['done_ms'][1]:.0f}) ms | VRAM {o['vram_gb']:.1f} GB @ {o['context']} | file {o['file_gb']:.1f} GB {o['quant']} | load {o['load_ms']:.0f} ms | missing {o['missing_timings']}")
(D / "summary.json").write_text(json.dumps(dict(meta={k: v for k, v in meta.items() if k != "models"}, models=out), indent=1))
