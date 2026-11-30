from collections import deque


def neighbours(grid, row, col):
    """Open cells above, below, left and right of a cell. '#' is a wall."""
    for d_row, d_col in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        r, c = row + d_row, col + d_col
        if ⟦0 <= r < len(grid) and 0 <= c < len(grid[r]) and grid[r][c] != "#"⟧:
            yield r, c


def find(grid, symbol):
    """Position of the first cell holding the symbol, or None."""
    for r, line in enumerate(grid):
        ⟦c = line.find(symbol)
        if c != -1:
            return r, c⟧
    return None


def steps_between(grid, start, goal):
    """Fewest steps from start to goal, or -1 when there is no way through."""
    distance = {start: 0}
    queue = deque([start])
    while queue:
        cell = queue.popleft()
        if cell == goal:
            return ⟦distance[cell]⟧
        for step in neighbours(grid, *cell):
            ⟦if step not in distance:
                distance[step] = distance[cell] + 1
                queue.append(step)⟧
    return -1
#@TEST
from solution import *
g = ["S.#", "..#", "#.G"]
assert sorted(neighbours(g, 0, 0)) == [(0, 1), (1, 0)] and sorted(neighbours(g, 2, 2)) == [(2, 1)]
assert sorted(neighbours(g, 1, 1)) == [(0, 1), (1, 0), (2, 1)]
assert find(g, "G") == (2, 2) and find(g, "S") == (0, 0) and find(g, "X") is None and find(g, "#") == (0, 2)
assert steps_between(g, (0, 0), (2, 2)) == 4 and steps_between(g, (0, 0), (0, 0)) == 0
assert steps_between(["S#G"], (0, 0), (0, 2)) == -1
