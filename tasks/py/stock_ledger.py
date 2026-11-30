class OutOfStock(Exception):
    pass


class Ledger:
    """Stock levels, with reservations that hold stock until shipped or released."""

    def __init__(self):
        self.on_hand = {}
        self.reserved = {}

    def receive(self, sku, quantity):
        if quantity <= 0:
            raise ValueError("quantity must be positive")
        self.on_hand[sku] = ⟦self.on_hand.get(sku, 0) + quantity⟧

    def available(self, sku):
        """Stock on hand that has not been reserved."""
        return ⟦self.on_hand.get(sku, 0) - self.reserved.get(sku, 0)⟧

    def reserve(self, sku, quantity):
        """Hold stock, or raise OutOfStock when there is not enough available."""
        ⟦if quantity > self.available(sku):
            raise OutOfStock(sku)
        self.reserved[sku] = self.reserved.get(sku, 0) + quantity⟧

    def ship(self, sku, quantity):
        """Send out reserved stock: it leaves both the reservation and the shelf."""
        if quantity > self.reserved.get(sku, 0):
            raise ValueError("cannot ship more than is reserved")
        ⟦self.reserved[sku] -= quantity
        self.on_hand[sku] -= quantity⟧
#@TEST
from solution import *
l = Ledger(); l.receive("mug", 5); l.receive("mug", 2)
assert l.on_hand["mug"] == 7 and l.available("mug") == 7 and l.available("hat") == 0
l.reserve("mug", 3); l.reserve("mug", 1)
assert l.available("mug") == 3 and l.on_hand["mug"] == 7 and l.reserved["mug"] == 4
try: l.reserve("mug", 4)
except OutOfStock: pass
else: raise AssertionError
assert l.reserved["mug"] == 4
l.reserve("mug", 3); assert l.available("mug") == 0
l.ship("mug", 2)
assert l.on_hand["mug"] == 5 and l.reserved["mug"] == 5 and l.available("mug") == 0
