"""L3 参考答案：在 softmax 之前用 -inf 屏蔽不可见位置。"""

from __future__ import annotations

import numpy as np

from src.attention import softmax_rows


def masked_attention(q, k, v, allowed):
    q = np.asarray(q, dtype=np.float64)
    k = np.asarray(k, dtype=np.float64)
    v = np.asarray(v, dtype=np.float64)
    allowed = np.asarray(allowed, dtype=bool)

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
    if allowed.shape != (q.shape[0], k.shape[0]):
        raise ValueError("allowed 的形状必须是 (n_q, n_k)")
    if not np.all(allowed.any(axis=1)):
        raise ValueError("每一行至少要允许一个键，否则 softmax 无定义")

    scores = q @ k.T
    scaled = scores / np.sqrt(q.shape[1])
    masked_scores = np.where(allowed, scaled, -np.inf)   # 先设 -inf
    weights = softmax_rows(masked_scores)                # 再逐行 softmax
    output = weights @ v
    return output, weights
