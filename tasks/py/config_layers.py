def merge(base, extra):
    """A new dict with extra laid over base.

    Nested dicts are merged, anything else is replaced, and None removes a key.
    Neither input is changed.
    """
    result = dict(base)
    for key, value in extra.items():
        if value is None:
            ⟦result.pop(key, None)⟧
        elif isinstance(value, dict) and isinstance(result.get(key), dict):
            ⟦result[key] = merge(result[key], value)⟧
        else:
            result[key] = value
    return result


def lookup(config, path, default=None):
    """Read a nested value by a dotted path such as 'server.port'."""
    current = config
    for name in path.split("."):
        ⟦if not isinstance(current, dict) or name not in current:
            return default
        current = current[name]⟧
    return current


def flatten(config, prefix=""):
    """Turn nested dicts into one dict with dotted keys. Empty dicts vanish."""
    flat = {}
    for key, value in config.items():
        path = ⟦f"{prefix}.{key}" if prefix else key⟧
        if isinstance(value, dict):
            flat.update(flatten(value, path))
        else:
            flat[path] = value
    return flat
#@TEST
from solution import *
a = {"s": {"port": 1, "host": "h"}, "x": 1}
assert merge(a, {"s": {"port": 2}, "y": 3}) == {"s": {"port": 2, "host": "h"}, "x": 1, "y": 3}
assert merge(a, {"x": None, "nope": None, "s": {"host": None}}) == {"s": {"port": 1}}
assert merge(a, {"s": 5})["s"] == 5 and a == {"s": {"port": 1, "host": "h"}, "x": 1}
assert lookup(a, "s.port") == 1 and lookup(a, "s.nope", 9) == 9 and lookup(a, "x.y") is None and lookup(a, "x") == 1
assert lookup({"k": {"z": 0}}, "k.z", 4) == 0
assert flatten({"a": {"b": {"c": 1}, "e": {}}, "d": 2}) == {"a.b.c": 1, "d": 2}
