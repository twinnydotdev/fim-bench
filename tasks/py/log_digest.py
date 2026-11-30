from collections import Counter

LEVELS = ["DEBUG", "INFO", "WARN", "ERROR"]


def parse_line(line):
    """Split 'LEVEL service: message' into a dict, or None when it does not fit."""
    head, colon, message = line.partition(":")
    words = head.split()
    if ⟦not colon or len(words) != 2 or words[0] not in LEVELS⟧:
        return None
    return {"level": words[0], "service": words[1], "message": message.strip()}


def at_least(entries, level):
    """Entries at the given level or a more serious one."""
    floor = LEVELS.index(level)
    return [entry for entry in entries if ⟦LEVELS.index(entry["level"]) >= floor⟧]


def noisiest(entries, limit):
    """The services with the most entries as (service, count), ties by name."""
    counts = Counter(entry["service"] for entry in entries)
    ranked = sorted(counts.items(), key=⟦lambda item: (-item[1], item[0])⟧)
    return ranked[:limit]


def collapse_repeats(entries):
    """Join neighbouring entries that are equal, as a list of (entry, count)."""
    groups = []
    for entry in entries:
        ⟦if groups and groups[-1][0] == entry:
            groups[-1] = (entry, groups[-1][1] + 1)
        else:
            groups.append((entry, 1))⟧
    return groups
#@TEST
from solution import *
p = parse_line
assert p("WARN api: slow: 3s ") == {"level": "WARN", "service": "api", "message": "slow: 3s"}
assert p("WARN api slow") is None and p("LOUD api: x") is None and p("INFO: x") is None and p("INFO a b: x") is None and p("") is None
e = [p("INFO api: a"), p("ERROR db: b"), p("WARN api: c"), p("DEBUG web: d")]
assert at_least(e, "WARN") == [e[1], e[2]] and at_least(e, "DEBUG") == e
assert noisiest(e, 2) == [("api", 2), ("db", 1)] and noisiest(e, 9)[-1] == ("web", 1) and noisiest([], 3) == []
assert collapse_repeats([e[0], e[0], e[1], e[0]]) == [(e[0], 2), (e[1], 1), (e[0], 1)] and collapse_repeats([]) == []
