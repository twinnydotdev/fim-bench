export type Link = number | "gap"

/** How many pages are needed. There is always at least one. */
export function pageCount(items: number, perPage: number): number {
  return Math.max(⟦1, Math.ceil(items / perPage)⟧)
}

/** Keeps a page number between 1 and the last page. */
export function clampPage(page: number, pages: number): number {
  return ⟦Math.min(Math.max(page, 1), pages)⟧
}

/** The items on a page, counting pages from 1. */
export function pageItems<T>(items: T[], page: number, perPage: number): T[] {
  const start = ⟦(page - 1) * perPage⟧
  return items.slice(start, start + perPage)
}

/**
 * Links to show: the first page, the last page, and pages within `reach` of
 * the current one. "gap" stands wherever pages are left out between two links.
 */
export function pageLinks(page: number, pages: number, reach: number): Link[] {
  const links: Link[] = []
  let previous = 0
  for (let n = 1; n <= pages; n++) {
    const shown = n === 1 || n === pages || ⟦Math.abs(n - page) <= reach⟧
    if (!shown) continue
    ⟦if (n - previous > 1) links.push("gap")
    links.push(n)
    previous = n⟧
  }
  return links
}
//@TEST
import assert from "node:assert/strict"
import { pageCount, clampPage, pageItems, pageLinks } from "./solution.ts"
assert.equal(pageCount(0, 10), 1); assert.equal(pageCount(10, 10), 1); assert.equal(pageCount(11, 10), 2)
assert.equal(clampPage(0, 5), 1); assert.equal(clampPage(9, 5), 5); assert.equal(clampPage(3, 5), 3)
assert.deepEqual(pageItems([1, 2, 3, 4, 5], 2, 2), [3, 4]); assert.deepEqual(pageItems([1, 2, 3], 2, 2), [3]); assert.deepEqual(pageItems([1], 1, 5), [1])
assert.deepEqual(pageLinks(5, 9, 1), [1, "gap", 4, 5, 6, "gap", 9]); assert.deepEqual(pageLinks(1, 1, 2), [1]); assert.deepEqual(pageLinks(2, 4, 1), [1, 2, 3, 4]); assert.deepEqual(pageLinks(1, 5, 0), [1, "gap", 5])
