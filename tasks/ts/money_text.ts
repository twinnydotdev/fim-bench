/** Groups digits in threes: 1234567 becomes "1,234,567". Takes a whole number from 0. */
export function groupDigits(value: number): string {
  const digits = String(value)
  let grouped = ""
  for (let i = 0; i < digits.length; i++) {
    if (i > 0 && ⟦(digits.length - i) % 3 === 0⟧) grouped += ","
    grouped += digits[i]
  }
  return grouped
}

/** Formats pence as pounds: -123456 becomes "-£1,234.56". */
export function formatPence(pence: number): string {
  const sign = pence < 0 ? "-" : ""
  const whole = Math.abs(pence)
  const pounds = Math.floor(whole / 100)
  const rest = ⟦String(whole % 100).padStart(2, "0")⟧
  return `${sign}£${groupDigits(pounds)}.${rest}`
}

/** Reads text such as "£1,234.5" as pence, or returns null when it is not money. */
export function parsePounds(text: string): number | null {
  const match = /^(-?)£?(\d[\d,]*)(?:\.(\d{1,2}))?$/.exec(text.trim())
  if (!match) return null
  const [, sign, pounds, pennies = ""] = match
  ⟦const pence = Number(pounds.replaceAll(",", "")) * 100 + Number(pennies.padEnd(2, "0"))
  return sign && pence ? -pence : pence⟧
}

/** The sum of the amounts that can be read, and how many could not be. */
export function addUp(amounts: string[]): { pence: number; skipped: number } {
  let pence = 0
  let skipped = 0
  for (const amount of amounts) {
    const parsed = parsePounds(amount)
    ⟦if (parsed === null) skipped++
    else pence += parsed⟧
  }
  return { pence, skipped }
}
//@TEST
import assert from "node:assert/strict"
import { groupDigits, formatPence, parsePounds, addUp } from "./solution.ts"
assert.deepEqual([0, 12, 999, 1000, 1234567, 100000].map(groupDigits), ["0", "12", "999", "1,000", "1,234,567", "100,000"])
assert.equal(formatPence(-123456), "-£1,234.56"); assert.equal(formatPence(5), "£0.05"); assert.equal(formatPence(0), "£0.00"); assert.equal(formatPence(100), "£1.00")
assert.equal(parsePounds("£1,234.5"), 123450); assert.equal(parsePounds("-2.05"), -205); assert.equal(parsePounds(" 7 "), 700); assert.equal(parsePounds("7.123"), null); assert.equal(parsePounds("x"), null); assert.equal(parsePounds("0"), 0)
assert.deepEqual(addUp(["1", "nope", "£2.50", ""]), { pence: 350, skipped: 2 }); assert.deepEqual(addUp([]), { pence: 0, skipped: 0 })
