from collections import OrderedDict


class ExpiringCache:
    """Keeps at most `size` values, each for `ttl` seconds.

    When full, the least recently used value is dropped. `clock` returns the
    time in seconds. A value is gone once its age reaches `ttl`.
    """

    def __init__(self, size, ttl, clock):
        self.size = size
        self.ttl = ttl
        self.clock = clock
        self.items = OrderedDict()

    def get(self, key, default=None):
        if key not in self.items:
            return default
        value, saved_at = self.items[key]
        if ⟦self.clock() - saved_at >= self.ttl⟧:
            del self.items[key]
            return default
        ⟦self.items.move_to_end(key)⟧
        return value

    def set(self, key, value):
        self.items[key] = ⟦(value, self.clock())⟧
        self.items.move_to_end(key)
        ⟦if len(self.items) > self.size:
            self.items.popitem(last=False)⟧
#@TEST
from solution import *
now = [0]
c = ExpiringCache(2, 10, lambda: now[0])
c.set("a", 1); c.set("b", 2); assert c.get("a") == 1
c.set("c", 3); assert c.get("b") is None and c.get("a") == 1 and c.get("c") == 3
now[0] = 9; assert c.get("a") == 1
c.set("a", 5); now[0] = 10
assert c.get("c", "gone") == "gone" and c.get("a") == 5 and "c" not in c.items
now[0] = 19; assert c.get("a") is None
c.set("x", None); assert c.get("x", 7) is None
