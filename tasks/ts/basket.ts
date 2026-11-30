export interface Item {
  sku: string
  pence: number
  quantity: number
}

/** Adds an item, joining it with an existing line for the same sku. */
export function addItem(basket: Item[], item: Item): Item[] {
  const known = basket.some((line) => line.sku === item.sku)
  if (!known) return ⟦[...basket, item]⟧
  return basket.map((line) =>
    line.sku === item.sku ? ⟦{ ...line, quantity: line.quantity + item.quantity }⟧ : line
  )
}

/** The cost of everything in the basket, in pence. */
export function subtotal(basket: Item[]): number {
  return basket.reduce(⟦(sum, line) => sum + line.pence * line.quantity, 0⟧)
}

/** Every third unit of the same sku is free. */
export function threeForTwo(basket: Item[]): number {
  let saving = 0
  for (const line of basket) {
    ⟦saving += Math.floor(line.quantity / 3) * line.pence⟧
  }
  return saving
}

/** Delivery is 399p, or free from 4000p after savings. An empty basket costs nothing. */
export function total(basket: Item[]): number {
  if (basket.length === 0) return 0
  const goods = subtotal(basket) - threeForTwo(basket)
  return ⟦goods >= 4000 ? goods : goods + 399⟧
}
//@TEST
import assert from "node:assert/strict"
import { addItem, subtotal, threeForTwo, total } from "./solution.ts"
const mug = { sku: "mug", pence: 500, quantity: 2 }, hat = { sku: "hat", pence: 1000, quantity: 1 }
const one = [mug]
assert.deepEqual(addItem(one, hat), [mug, hat]); assert.deepEqual(addItem([mug, hat], { ...mug, quantity: 3 }), [{ ...mug, quantity: 5 }, hat])
assert.deepEqual(one, [{ sku: "mug", pence: 500, quantity: 2 }])
assert.equal(subtotal([mug, hat]), 2000); assert.equal(subtotal([]), 0)
assert.equal(threeForTwo([{ ...mug, quantity: 7 }, hat]), 1000); assert.equal(threeForTwo([mug]), 0)
assert.equal(total([]), 0); assert.equal(total([mug]), 1399); assert.equal(total([{ ...hat, pence: 4000 }]), 4000); assert.equal(total([{ ...hat, pence: 3999 }]), 4398)
