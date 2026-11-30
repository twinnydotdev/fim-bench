# Checks made before scoring (2026-11-30, Ollama 0.33.2, twinny 4.3.25)

None of these outputs count towards a score. Decisions were made before the full run.

- `codegemma:7b-code`: **excluded, not scored 0%.** In these checks it returned a blank or a newline with every fill-in prompt
  built from our tasks, including Ollama's own `suffix` field, and nonsense for raw prompts with no twinny involved. So the fault
  is in the installed copy or how this Ollama runs it. We did not find out which, and it says nothing about CodeGemma in general.
- `starcoder2:7b`: **twinny bug.** twinny sends a finished fill-in prompt, but only sets `raw: true` for chat-style
  prompts (`fim-dialects.ts`). This model's Ollama template then adds `<file_sep>` before it and `<|end_of_text|>` after it
  (9 extra tokens). Scored as shipped, plus a labelled `#raw` row. It ran past the gap in most raw tests, so raw may not fix it.
- `deepseek-coder:6.7b-base`: scored as installed. It adds odd double spaces, with or without raw. Its model file has no
  pre-tokenizer field, and neither does StarCoder2's. That may be the cause, but it is not proven.

Scores describe the Ollama download + Ollama 0.33.2 + twinny 4.3.25 together, not the models in general.

`prompt-formats.txt` is a fresh run of `node src/diag.mjs`. Temperature is 0.2 in the prompt comparisons, so wording can change between runs.

## Cut-off streams (`cutoffs.txt`)

`starcoder2:7b` sometimes got stuck repeating one token. In both cut-offs recorded here, the stream ended after 31 identical tokens
with no `done` message. This looks like Ollama's protection against loops; we did not read its source or its log. Granite 8B had
no cut-offs in the same test, so the connection does not look like the cause. The runner keeps that output as the model's
answer and does not retry it (`loopCut: true`). It still retries any other stream that ends early. `node src/stream-check.mjs` tests this.
