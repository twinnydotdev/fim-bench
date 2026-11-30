def ranking(scores):
    """Rank players by score, best first, as (place, name, score).

    Equal scores share a place and the next place is skipped (1, 2, 2, 4).
    Tied players are listed by name.
    """
    ordered = sorted(scores.items(), key=lambda item: ⟦(-item[1], item[0])⟧)
    table = []
    for index, (name, score) in enumerate(ordered):
        if table and table[-1][2] == score:
            place = ⟦table[-1][0]⟧
        else:
            place = index + 1
        table.append((place, name, score))
    return table


def longest_streak(answers):
    """Length of the longest run of correct (True) answers."""
    best = current = 0
    for correct in answers:
        ⟦current = current + 1 if correct else 0
        best = max(best, current)⟧
    return best


def drop_lowest(marks, count):
    """Remove the `count` lowest marks, keeping the rest in their original order.

    When equal marks compete to be dropped, the earlier one goes first.
    """
    by_mark = sorted(range(len(marks)), key=lambda i: (marks[i], i))
    dropped = ⟦set(by_mark[:count])⟧
    return [mark for i, mark in enumerate(marks) if i not in dropped]
#@TEST
from solution import *
assert ranking({"cy": 5, "al": 9, "bo": 5, "di": 1}) == [(1, "al", 9), (2, "bo", 5), (2, "cy", 5), (4, "di", 1)]
assert ranking({}) == [] and ranking({"b": 1, "a": 1, "c": 1}) == [(1, "a", 1), (1, "b", 1), (1, "c", 1)]
assert longest_streak([True, True, False, True]) == 2 and longest_streak([]) == 0 and longest_streak([False, True, True, True]) == 3
assert drop_lowest([7, 3, 9, 3], 1) == [7, 9, 3] and drop_lowest([1, 2], 0) == [1, 2] and drop_lowest([4, 1, 3, 2], 2) == [4, 3]
