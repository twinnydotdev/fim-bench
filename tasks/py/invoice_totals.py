from decimal import ROUND_HALF_UP, Decimal

PENNY = Decimal("0.01")


def money(value):
    """Round to whole pennies, halves going up."""
    return Decimal(value).quantize(⟦PENNY, rounding=ROUND_HALF_UP⟧)


def line_total(line):
    """Price times quantity, less the line's percentage discount if it has one."""
    total = Decimal(line["price"]) * line["quantity"]
    discount = Decimal(line.get("discount", 0))
    return money(⟦total * (100 - discount) / 100⟧)


def tax_by_rate(lines):
    """Tax due for each tax rate. Lines are added up first, then rounded once."""
    net = {}
    for line in lines:
        ⟦net[line["tax"]] = net.get(line["tax"], Decimal(0)) + line_total(line)⟧
    return {rate: money(amount * rate / 100) for rate, amount in net.items()}


def split_evenly(total, people):
    """Share a total so the parts add up exactly. The first people pay spare pennies."""
    pennies = int(money(total) * 100)
    each, spare = divmod(pennies, people)
    return [
        ⟦money(Decimal(each + (1 if i < spare else 0)) / 100)⟧
        for i in range(people)
    ]
#@TEST
from solution import *
D = Decimal
assert money("1.005") == D("1.01") and money("2.344") == D("2.34") and str(money(3)) == "3.00" and money("0.125") == D("0.13")
assert line_total({"price": "9.99", "quantity": 3}) == D("29.97")
assert line_total({"price": "10.00", "quantity": 1, "discount": "12.5"}) == D("8.75")
L = [{"price": "0.13", "quantity": 1, "tax": 20}] * 2 + [{"price": "10", "quantity": 1, "tax": 5}]
assert tax_by_rate(L) == {20: D("0.05"), 5: D("0.50")} and tax_by_rate([]) == {}
assert split_evenly("10.00", 3) == [D("3.34"), D("3.33"), D("3.33")] and split_evenly("0.02", 3) == [D("0.01"), D("0.01"), D("0.00")]
