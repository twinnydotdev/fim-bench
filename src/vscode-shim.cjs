// Just enough of the vscode API to load twinny's completion code outside the editor.
class Position { constructor(line, character) { this.line = line; this.character = character } }
class Range {
  constructor(a, b, c, d) {
    if (typeof a === "number") { this.start = new Position(a, b); this.end = new Position(c, d) } else { this.start = a; this.end = b }
  }
}
const stub = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => "" : stub()), apply: () => stub(), construct: () => ({}) })
const real = { Position, Range }
module.exports = new Proxy(real, { get: (t, k) => (k in t ? t[k] : k === "__esModule" ? false : stub()) })
