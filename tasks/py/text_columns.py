def wrap(text, width):
    """Split text into lines of at most `width` characters, breaking at spaces.

    A word longer than `width` gets a line of its own.
    """
    lines = []
    line = ""
    for word in text.split():
        candidate = ⟦f"{line} {word}" if line else word⟧
        if len(candidate) <= width or not line:
            line = candidate
        else:
            ⟦lines.append(line)
            line = word⟧
    if line:
        lines.append(line)
    return lines


def column_widths(rows):
    """The widest cell in each column. Every row has the same number of cells."""
    return [⟦max(len(str(cell)) for cell in column)⟧ for column in zip(*rows)]


def render(rows):
    """Line up the cells with two spaces between columns and no trailing spaces."""
    widths = column_widths(rows)
    output = []
    for row in rows:
        ⟦cells = [str(cell).ljust(width) for cell, width in zip(row, widths)]
        output.append("  ".join(cells).rstrip())⟧
    return "\n".join(output)
#@TEST
from solution import *
assert wrap("the quick brown fox", 10) == ["the quick", "brown fox"] and wrap("", 5) == []
assert wrap("a extraordinary b", 5) == ["a", "extraordinary", "b"] and wrap("ab cd", 5) == ["ab cd"] and wrap("extraordinary", 3) == ["extraordinary"]
assert column_widths([["a", 100], ["bbb", 2]]) == [3, 3] and column_widths([["", "xy"]]) == [0, 2]
assert render([["id", "name"], [1, "Jo"], [200, ""]]) == "id   name\n1    Jo\n200"
