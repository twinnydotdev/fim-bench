export type Params = Record<string, string>

/** Splits a path into its parts, ignoring extra slashes. */
export function segments(path: string): string[] {
  return path.split("/").filter(⟦(part) => part.length > 0⟧)
}

/**
 * Matches a path against a pattern such as `/users/:id`. Returns the named
 * values, decoded, or null when the path does not match. A last part of `*`
 * matches everything left, including nothing.
 */
export function matchRoute(pattern: string, path: string): Params | null {
  const wanted = segments(pattern)
  const actual = segments(path)
  const params: Params = {}
  const open = wanted[wanted.length - 1] === "*"
  if (open) wanted.pop()
  if (open ? actual.length < wanted.length : ⟦actual.length !== wanted.length⟧) return null
  for (let i = 0; i < wanted.length; i++) {
    if (wanted[i].startsWith(":")) {
      ⟦params[wanted[i].slice(1)] = decodeURIComponent(actual[i])⟧
    } else if (wanted[i] !== actual[i]) {
      return null
    }
  }
  return params
}

/** Fills a pattern's named parts, encoding each value. Throws if one is missing. */
export function buildPath(pattern: string, params: Params): string {
  const parts = segments(pattern).map((part) => {
    if (!part.startsWith(":")) return part
    ⟦const value = params[part.slice(1)]
    if (value === undefined) throw new Error(`missing ${part}`)
    return encodeURIComponent(value)⟧
  })
  return "/" + parts.join("/")
}
//@TEST
import assert from "node:assert/strict"
import { segments, matchRoute, buildPath } from "./solution.ts"
assert.deepEqual(segments("//a/b/"), ["a", "b"]); assert.deepEqual(segments("/"), [])
assert.deepEqual(matchRoute("/users/:id", "/users/a%20b/"), { id: "a b" })
assert.equal(matchRoute("/users/:id", "/users"), null); assert.equal(matchRoute("/users", "/users/1"), null); assert.equal(matchRoute("/a", "/b"), null)
assert.deepEqual(matchRoute("/f/*", "/f"), {}); assert.deepEqual(matchRoute("/f/:x/*", "/f/1/2/3"), { x: "1" }); assert.equal(matchRoute("/f/:x/*", "/f"), null)
assert.equal(buildPath("/users/:id/edit", { id: "a/b" }), "/users/a%2Fb/edit"); assert.equal(buildPath("/x/:v", { v: "" }), "/x/")
assert.throws(() => buildPath("/u/:id", {}))
