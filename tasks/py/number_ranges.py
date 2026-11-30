def compress(numbers):
    """Describe whole numbers as ranges: [1, 2, 3, 7] becomes '1-3,7'.

    Order and duplicates in the input do not matter.
    """
    runs = []
    for number in ⟦sorted(set(numbers))⟧:
        if runs and number == runs[-1][1] + 1:
            ⟦runs[-1][1] = number⟧
        else:
            runs.append([number, number])
    return ",".join(
        str(first) if first == last else ⟦f"{first}-{last}"⟧
        for first, last in runs
    )


def expand(text):
    """The reverse of compress, for numbers that are zero or more."""
    numbers = []
    if not text:
        return numbers
    for part in text.split(","):
        ⟦first, _, last = part.partition("-")
        numbers.extend(range(int(first), int(last or first) + 1))⟧
    return numbers
#@TEST
from solution import *
assert compress([1, 2, 3, 7]) == "1-3,7" and compress([]) == "" and compress([5]) == "5"
assert compress([9, 3, 4, 3, 10]) == "3-4,9-10" and compress([1, 3, 5]) == "1,3,5"
assert expand("1-3,7") == [1, 2, 3, 7] and expand("") == [] and expand("4") == [4] and expand("0-1,8-9") == [0, 1, 8, 9]
