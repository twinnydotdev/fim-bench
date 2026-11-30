export type Status = "todo" | "doing" | "done"

export interface Task {
  id: string
  status: Status
  blockedBy: string[]
}

/** A task is ready when it is still to do and everything blocking it is done. */
export function isReady(task: Task, all: Task[]): boolean {
  const done = new Set(all.filter((other) => other.status === "done").map((other) => other.id))
  return task.status === "todo" && ⟦task.blockedBy.every((id) => done.has(id))⟧
}

/** Groups task ids by status. Every status is present, even when empty. */
export function columns(tasks: Task[]): Record<Status, string[]> {
  const board: Record<Status, string[]> = { todo: [], doing: [], done: [] }
  for (const task of tasks) {
    ⟦board[task.status].push(task.id)⟧
  }
  return board
}

/** Moves one task to a new status without changing the input. Unknown ids throw. */
export function move(tasks: Task[], id: string, status: Status): Task[] {
  if (!tasks.some((task) => task.id === id)) ⟦throw new Error(`unknown task ${id}`)⟧
  return tasks.map((task) => ⟦(task.id === id ? { ...task, status } : task)⟧)
}

/** Ids of every task held up by `id`, directly or through other tasks, sorted. */
export function heldUpBy(tasks: Task[], id: string): string[] {
  const found = new Set<string>()
  const queue = [id]
  while (queue.length > 0) {
    const current = queue.pop() as string
    for (const task of tasks) {
      ⟦if (task.blockedBy.includes(current) && !found.has(task.id)) {
        found.add(task.id)
        queue.push(task.id)
      }⟧
    }
  }
  return [...found].sort()
}
//@TEST
import assert from "node:assert/strict"
import { isReady, columns, move, heldUpBy } from "./solution.ts"
import type { Task } from "./solution.ts"
const t: Task[] = [{ id: "a", status: "done", blockedBy: [] }, { id: "b", status: "todo", blockedBy: ["a"] }, { id: "c", status: "todo", blockedBy: ["a", "b"] }, { id: "d", status: "doing", blockedBy: [] }]
assert.deepEqual(t.map((x) => isReady(x, t)), [false, true, false, false])
assert.deepEqual(columns(t), { todo: ["b", "c"], doing: ["d"], done: ["a"] }); assert.deepEqual(columns([]), { todo: [], doing: [], done: [] })
const m = move(t, "b", "done"); assert.equal(m[1].status, "done"); assert.equal(t[1].status, "todo"); assert.deepEqual(m[0], t[0]); assert.equal(isReady(m[2], m), true); assert.throws(() => move(t, "zz", "done"))
assert.deepEqual(heldUpBy(t, "a"), ["b", "c"]); assert.deepEqual(heldUpBy(t, "c"), []); assert.deepEqual(heldUpBy([{ id: "x", status: "todo", blockedBy: ["y"] }, { id: "y", status: "todo", blockedBy: ["x"] }], "x"), ["x", "y"])
