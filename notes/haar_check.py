"""Haar LL-only demonstration, independent of the learned WTConv model. Python 3."""
from math import fsum, isclose

# Row-major pixels, then LL, LH, HL, HH in the order of Eq. (1).
SIGNS = ((1, 1, 1, 1), (1, -1, 1, -1), (1, 1, -1, -1), (1, -1, -1, 1))


def haar(values):
    # For this order the orthonormal transform is its own inverse.
    return tuple(sum(s * x for s, x in zip(row, values)) / 2 for row in SIGNS)


def response(shift, levels, size=64):
    """Unit impulse, Haar decomposition, LL box blur, inverse with details zero."""
    a = [[0.0] * size for _ in range(size)]
    a[size // 2][size // 2 + shift] = 1.0
    for _ in range(levels):
        a = [[haar((a[i][j], a[i][j+1], a[i+1][j], a[i+1][j+1]))[0]
              for j in range(0, len(a), 2)] for i in range(0, len(a), 2)]
    n = len(a)
    a = [[sum(a[(i+u) % n][(j+v) % n] for u in (-1, 0, 1) for v in (-1, 0, 1)) / 9
          for j in range(n)] for i in range(n)]
    for _ in range(levels):
        # Reconstructing (LL, 0, 0, 0) fills a 2x2 block with LL/2.
        a = [[v / 2 for v in row for _ in range(2)] for row in a for _ in range(2)]
    return a


def main():
    x = (2, 4, 6, 12)
    coeff = haar(x)
    assert haar(coeff) == x
    print("LL/LH/HL/HH", coeff, "reconstructed", haar(coeff))
    print("levels | support (pixels) | L1 error for shifts 1, 2, 4, 8")
    for levels in range(4):
        ref = response(0, levels)
        area = sum(v != 0 for row in ref for v in row)
        assert area == (3 * 2**levels)**2
        assert isclose(fsum(map(fsum, ref)), 1.0)
        errors = []
        for d in (1, 2, 4, 8):
            moved = response(d, levels)
            err = fsum(abs(x - y) for row, other in zip(ref, moved)
                       for x, y in zip(row[-d:] + row[:-d], other))
            if d % (2**levels) == 0:
                assert err == 0
            errors.append(round(err, 6))
        print(levels, area, errors)


if __name__ == "__main__":
    main()
