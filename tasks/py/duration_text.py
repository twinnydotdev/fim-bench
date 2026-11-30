import re

UNITS = {"d": 86400, "h": 3600, "m": 60, "s": 1}


def parse_duration(text):
    """Turn text such as '1h 30m' into seconds. Raises ValueError on bad input."""
    parts = re.findall(r"(\d+)\s*([dhms])", text.lower())
    leftover = re.sub(r"\d+\s*[dhms]|\s+", "", text.lower())
    if not parts or leftover:
        ⟦raise ValueError(f"bad duration: {text!r}")⟧
    return sum(⟦int(amount) * UNITS[unit] for amount, unit in parts⟧)


def format_duration(seconds):
    """Turn seconds into text such as '1h 30m'. Zero units are left out; 0 is '0s'."""
    if seconds == 0:
        return "0s"
    pieces = []
    for unit, size in UNITS.items():
        ⟦count, seconds = divmod(seconds, size)
        if count:
            pieces.append(f"{count}{unit}")⟧
    return " ".join(pieces)


def round_up(seconds, step):
    """Round seconds up to the next multiple of step."""
    return ⟦-(-seconds // step) * step⟧
#@TEST
from solution import *
assert parse_duration("1h 30m") == 5400 and parse_duration("2D") == 172800 and parse_duration("5 s") == 5
assert parse_duration("1m1m") == 120
for bad in ["", "soon", "1h later", "10"]:
    try: parse_duration(bad)
    except ValueError: pass
    else: raise AssertionError(bad)
assert format_duration(5400) == "1h 30m" and format_duration(0) == "0s" and format_duration(90061) == "1d 1h 1m 1s"
assert format_duration(86400) == "1d" and format_duration(59) == "59s"
assert round_up(61, 60) == 120 and round_up(60, 60) == 60 and round_up(0, 5) == 0 and round_up(1, 5) == 5
