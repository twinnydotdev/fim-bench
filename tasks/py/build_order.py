from collections import deque


class Cycle(Exception):
    pass


def build_order(needs):
    """Order the targets so each comes after everything it needs.

    `needs` maps a target to the targets it needs. Targets that only appear as
    a need are included. When several are ready, the one that became ready first
    goes first. Targets ready at the start go in name order, and so do those made
    ready by the same target.
    """
    targets = set(needs)
    for wanted in needs.values():
        ⟦targets.update(wanted)⟧
    waiting = {target: len(set(needs.get(target, ()))) for target in targets}
    used_by = {target: [] for target in targets}
    for target in sorted(needs):
        for need in set(needs[target]):
            ⟦used_by[need].append(target)⟧
    ready = deque(sorted(t for t in targets if ⟦waiting[t] == 0⟧))
    order = []
    while ready:
        target = ready.popleft()
        order.append(target)
        for user in used_by[target]:
            ⟦waiting[user] -= 1
            if waiting[user] == 0:
                ready.append(user)⟧
    if len(order) != len(targets):
        raise Cycle("targets need each other")
    return order
#@TEST
from solution import *
assert build_order({"app": ["lib", "css"], "lib": ["core"]}) == ["core", "css", "lib", "app"]
assert build_order({}) == [] and build_order({"b": [], "a": []}) == ["a", "b"]
assert build_order({"x": ["y", "y"]}) == ["y", "x"]
for bad in [{"a": ["b"], "b": ["a"]}, {"a": ["a"]}]:
    try: build_order(bad)
    except Cycle: pass
    else: raise AssertionError(bad)
