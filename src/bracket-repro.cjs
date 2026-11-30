// Minimal check of twinny's CompletionFormatter alone: is a needed closing bracket removed?
const T = require("../build/twinny.cjs"), { Position } = require("./vscode-shim.cjs")
const fmt = (before, after, completion) => {
  const text = before + after, pos = new Position(0, before.length)
  const document = { languageId: "typescript", lineCount: 1, lineAt: () => ({ text, range: { end: new Position(0, text.length) } }), getText: (r) => text.slice(r.start.character, r.end.character) }
  return new T.CompletionFormatter({ document, selection: { active: pos } }, pos).format(completion)
}
for (const [b, a, c, want] of [["foo(", ")", "bar(x)", "bar(x)"], ["foo(", ")", "x)", "x"], ["foo(", ")", "x", "x"], ["a[", "]", "b[0]", "b[0]"]]) {
  const got = fmt(b, a, c); console.log(got === want ? "ok " : "BUG", JSON.stringify(b + "|" + a), "completion", JSON.stringify(c), "->", JSON.stringify(got), "want", JSON.stringify(want))
}
