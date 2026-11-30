from dataclasses import dataclass


@dataclass(frozen=True)
class Shift:
    person: str
    start: int
    end: int


def overlaps(a, b):
    """True when two shifts share any time. Touching ends do not overlap."""
    return ⟦a.start < b.end and b.start < a.end⟧


def clashes(shifts):
    """Pairs of overlapping shifts worked by the same person, in input order."""
    found = []
    for i, first in enumerate(shifts):
        for second in ⟦shifts[i + 1:]⟧:
            if first.person == second.person and overlaps(first, second):
                found.append((first, second))
    return found


def hours_by_person(shifts):
    """Total hours worked by each person."""
    totals = {}
    for shift in shifts:
        ⟦totals[shift.person] = totals.get(shift.person, 0) + shift.end - shift.start⟧
    return totals


def uncovered(shifts, opening, closing):
    """Gaps between opening and closing when nobody is on shift, as (start, end)."""
    gaps = []
    covered_to = opening
    for shift in sorted(shifts, key=lambda s: s.start):
        ⟦if shift.start > covered_to:
            gaps.append((covered_to, min(shift.start, closing)))
        covered_to = max(covered_to, shift.end)
        if covered_to >= closing:
            break⟧
    if covered_to < closing:
        gaps.append((covered_to, closing))
    return gaps
#@TEST
from solution import *
a, b, c = Shift("ana", 8, 12), Shift("ana", 11, 14), Shift("bo", 12, 16)
assert overlaps(a, b) and overlaps(b, a) and not overlaps(a, c) and not overlaps(c, a)
assert overlaps(Shift("x", 1, 9), Shift("y", 3, 4))
assert clashes([a, b, c]) == [(a, b)]
assert clashes([a, c]) == [] and clashes([a]) == []
assert hours_by_person([a, b, c]) == {"ana": 7, "bo": 4}
assert uncovered([a, c], 8, 18) == [(16, 18)]
assert uncovered([Shift("z", 10, 11), Shift("q", 13, 20)], 8, 18) == [(8, 10), (11, 13)]
assert uncovered([Shift("z", 8, 15), Shift("q", 9, 10)], 8, 18) == [(15, 18)]
assert uncovered([], 8, 9) == [(8, 9)] and uncovered([Shift("z", 0, 30)], 8, 9) == []
