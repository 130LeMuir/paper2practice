"""L1 补全：只改标了 TODO 的地方，不要改函数签名。

完成后在实践包根目录运行：
    python exercises/check.py starter --level 1
"""

from __future__ import annotations

import numpy as np


def softmax_rows(scores: np.ndarray) -> np.ndarray:
    """对二维分数矩阵逐行做 softmax。"""
    scores = np.asarray(scores, dtype=np.float64)
    if scores.ndim != 2:
        raise ValueError("scores 必须是二维矩阵")
    if scores.shape[0] == 0 or scores.shape[1] == 0:
        raise ValueError("scores 不能是空矩阵")

    row_max = scores.max(axis=1, keepdims=True)
    if not np.all(np.isfinite(row_max)):
        raise ValueError("每一行至少需要一个有限分数才能做 softmax")

    # TODO 1（约 4 行）：用「减去每行最大值」的方式计算逐行 softmax。
    #   提示：shifted = scores - row_max；exp = np.exp(shifted)；
    #   然后除以每行的和（注意 axis 与 keepdims）。
    raise NotImplementedError("TODO 1：补全 softmax_rows")


def scaled_dot_product_attention(q, k, v):
    """单头、无掩码的缩放点积注意力。"""
    q = np.asarray(q, dtype=np.float64)
    k = np.asarray(k, dtype=np.float64)
    v = np.asarray(v, dtype=np.float64)

    if q.ndim != 2 or k.ndim != 2 or v.ndim != 2:
        raise ValueError("q、k、v 都必须是二维矩阵")
    if q.shape[1] == 0:
        raise ValueError("d_k 必须大于 0，否则 √d_k 无定义")
    if q.shape[1] != k.shape[1]:
        raise ValueError("q 与 k 的最后一维必须相同（d_k）")
    if k.shape[0] != v.shape[0]:
        raise ValueError("k 与 v 的行数必须相同（n_k）")
    if q.shape[0] == 0 or k.shape[0] == 0 or v.shape[1] == 0:
        raise ValueError("n_q、n_k 与 d_v 必须大于 0")

    scores = q @ k.T

    # TODO 2（1 行）：按式(1) 缩放 scores。scaled 的形状应与 scores 相同。
    scaled = None
    if scaled is None:
        raise NotImplementedError("TODO 2：按 √d_k 缩放 scores")

    # TODO 3（1 行）：对 scaled 逐行做 softmax，得到形状 (n_q, n_k) 的 weights。
    weights = None
    if weights is None:
        raise NotImplementedError("TODO 3：对 scaled 逐行做 softmax")

    output = weights @ v
    return output, weights
