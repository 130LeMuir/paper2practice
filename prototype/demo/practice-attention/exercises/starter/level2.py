"""L2 从零：只看 ../spec.md，从头实现这两个函数。

完成后在实践包根目录运行：
    python exercises/check.py starter --level 2

可以先别打开 src/attention.py 或 answers/。
"""

from __future__ import annotations

import numpy as np


def softmax_rows(scores: np.ndarray) -> np.ndarray:
    """输入二维分数矩阵，返回同形状的逐行 softmax 权重矩阵。"""
    raise NotImplementedError("L2：请实现 softmax_rows")


def scaled_dot_product_attention(q, k, v):
    """输入 Q (n_q, d_k)、K (n_k, d_k)、V (n_k, d_v)。

    返回 (output, weights)：
      output  (n_q, d_v) —— 对 V 的加权和
      weights (n_q, n_k) —— 每一行和为 1 的注意力权重

    遇到不合法的形状或 d_k = 0 时抛出 ValueError。
    """
    raise NotImplementedError("L2：请实现 scaled_dot_product_attention")
