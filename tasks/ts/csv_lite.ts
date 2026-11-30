/** Splits one CSV line. Quoted cells may hold commas, and "" inside one is a quote. */
export function parseLine(line: string): string[] {
  const cells: string[] = []
  let cell = ""
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (quoted) {
      if (char !== '"') {
        ⟦cell += char⟧
      } else if (line[i + 1] === '"') {
        ⟦cell += '"'
        i++⟧
      } else {
        quoted = false
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === ",") {
      ⟦cells.push(cell)
      cell = ""⟧
    } else {
      cell += char
    }
  }
  cells.push(cell)
  return cells
}

/** Turns rows into objects keyed by the header row. Missing cells become "". */
export function toObjects(rows: string[][]): Record<string, string>[] {
  const [header, ...body] = rows
  if (!header) return []
  return body.map((row) =>
    Object.fromEntries(⟦header.map((name, i) => [name, row[i] ?? ""])⟧)
  )
}
//@TEST
import assert from "node:assert/strict"
import { parseLine, toObjects } from "./solution.ts"
assert.deepEqual(parseLine('a,"b,c",d'), ["a", "b,c", "d"]); assert.deepEqual(parseLine('"say ""hi""",'), ['say "hi"', ""]); assert.deepEqual(parseLine(""), [""]); assert.deepEqual(parseLine(",,"), ["", "", ""])
assert.deepEqual(toObjects([["id", "name"], ["1", "Jo"], ["2"]]), [{ id: "1", name: "Jo" }, { id: "2", name: "" }])
assert.deepEqual(toObjects([]), []); assert.deepEqual(toObjects([["id"]]), [])
