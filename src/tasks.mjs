import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"
const require = createRequire(import.meta.url)
export const ROOT = path.resolve(import.meta.dirname, "..")
export const T = require(path.join(ROOT, "build/twinny.cjs"))
const { Position } = require("./vscode-shim.cjs")
const Parser = require("web-tree-sitter")
const LANG = { py: { id: "python", mark: "#@TEST\n", wasm: "python" }, ts: { id: "typescript", mark: "//@TEST\n", wasm: "typescript" } }
const parsers = {}
export async function init() {
  await Parser.init()
  for (const [ext, l] of Object.entries(LANG)) {
    const f = ["tree-sitter-wasms/out"].map((d) => path.join(ROOT, "node_modules", d, `tree-sitter-${l.wasm}.wasm`)).find(fs.existsSync)
    parsers[ext] = new Parser(); parsers[ext].setLanguage(await Parser.Language.load(f))
  }
}
export function makeDoc(text, languageId) {
  const lines = text.split("\n"), starts = [0]
  for (const l of lines) starts.push(starts.at(-1) + l.length + 1)
  const off = (p) => (p.line >= lines.length ? text.length : Math.min(starts[p.line] + p.character, starts[p.line] + lines[p.line].length))
  return { languageId, lineCount: lines.length, getText: (r) => (r ? text.slice(off(r.start), off(r.end)) : text),
    lineAt: (x) => { const n = typeof x === "number" ? x : x.line; return { text: lines[n], range: { start: new Position(n, 0), end: new Position(n, lines[n].length) } } } }
}
/** Every gap in every module: one gap open, all the others filled with their solution. */
export function loadTasks() {
  const out = []
  for (const ext of ["py", "ts"]) for (const file of fs.readdirSync(path.join(ROOT, "tasks", ext)).sort()) {
    const [code, test] = fs.readFileSync(path.join(ROOT, "tasks", ext, file), "utf8").split(LANG[ext].mark)
    const parts = code.split(/⟦([\s\S]*?)⟧/) // text, solution, text, solution, ..., text
    for (let k = 1; k < parts.length; k += 2) {
      const before = parts.slice(0, k).join(""), solution = parts[k], after = parts.slice(k + 1).join("")
      out.push({ id: `${ext}/${path.basename(file, "." + ext)}/${(k + 1) / 2}`, module: `${ext}/${path.basename(file, "." + ext)}`, ext, file, languageId: LANG[ext].id, before, solution, after, test })
    }
  }
  return out
}
/** What twinny would do at this gap (CompletionProvider: getPrompt, complete, buildFimRequest). */
export function prepare(task, model) {
  const doc = makeDoc(task.before + task.after, task.languageId)
  const lines = task.before.split("\n"), position = new Position(lines.length - 1, lines.at(-1).length)
  const lineText = doc.lineAt(position.line).text, lineBefore = lineText.slice(0, position.character), lineAfter = lineText.slice(position.character)
  const node = T.getNodeAtPosition(parsers[task.ext].parse(doc.getText()), position)
  const multiline = T.getShouldUseMultiline({ document: doc, position, node, multilineEnabled: true })
  const prefixSuffix = T.getPrefixSuffix(100, doc, position)
  if (/[\w$]$/.test(lineBefore)) throw new Error("gap starts mid-word: " + task.id)
  const lang = T.supportedLanguages[task.languageId], s = lang.syntaxComments?.start || "", e = lang.syntaxComments?.end || ""
  const fileName = `src/${task.file}`
  const header = `${s} Language: ${lang.langName} (${task.languageId}) ${e}\n${s} Path: ${fileName} ${e}\n`
  const raw = T.getFimPrompt(model, "automatic", { contextFiles: [], prefixSuffix, header, language: task.languageId, fileName, repoName: "bench" })
  const messages = T.getFimChat(model, "automatic", raw, "")
  const prompt = messages ? T.renderChatML(messages) : raw
  const stop = T.getStopWords(model, "automatic")
  const body = T.createStreamRequestBodyFim(T.API_PROVIDERS.Ollama, prompt, { model, temperature: 0.2, numPredictFim: 512, keepAlive: "5m", stop, messages })
  const suffixFirstLine = prefixSuffix.suffix.split("\n").map((l) => l.trim()).find((l) => l.length) || ""
  const newStream = () => new T.CompletionStream({ stopWords: stop, multiline, maxLines: 40, textBeforeCursor: lineBefore, textAfterCursor: lineAfter, suffixFirstLine, unwrapFences: T.isChatFimFormat(model, "automatic"), wordFragment: "" })
  const format = (text) => (text ? new T.CompletionFormatter({ document: doc, selection: { active: position } }, position).format(text) : "")
  return { body, newStream, format, multiline, nodeType: node?.type ?? null, prefixSuffix, lineBefore, lineAfter }
}
