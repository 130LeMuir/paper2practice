"""打印讲义 §6 的手算例子，并与讲义给出的四位小数结果对照。

运行（在实践包根目录）：
    python examples/worked_example.py
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from src.attention import scaled_dot_product_attention  # noqa: E402


def main() -> None:
    q = np.array([[1.0, 0.0], [0.0, 1.0]])
    k = np.array([[1.0, 0.0], [0.0, 1.0]])
    v = np.array([[1.0, 2.0], [3.0, 4.0]])

    out, weights = scaled_dot_product_attention(q, k, v)

    np.set_printoptions(precision=4, suppress=True)
    print("weights =")
    print(weights)
    print("output =")
    print(out)
    print("row sums =", weights.sum(axis=1))

    weights_from_article = np.array(
        [[0.6698, 0.3302], [0.3302, 0.6698]]
    )
    out_from_article = np.array(
        [[1.6605, 2.6605], [2.3395, 3.3395]]
    )
    np.testing.assert_allclose(weights, weights_from_article, atol=5e-5)
    np.testing.assert_allclose(out, out_from_article, atol=5e-5)
    print("hand-computed example: MATCH (4 decimal places)")


if __name__ == "__main__":
    main()
