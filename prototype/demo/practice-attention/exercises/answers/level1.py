"""L1 参考答案：补全逐行 softmax、缩放与调用。"""

from __future__ import annotations

import numpy as np


def softmax_rows(scores: np.ndarray) -> np.ndarray:
    scores = np.asarray(scores, dtype=np.float64)
    if scores.ndim != 2:
        raise ValueError("scores 必须是二维矩阵")
    if scores.shape[0] == 0 or scores.shape[1] == 0:
        raise ValueError("scores 不能是空矩阵")

    row_max = scores.max(axis=1, keepdims=True)
    if not np.all(np.isfinite(row_max)):
        raise ValueError("每一行至少需要一个有限分数才能做 softmax")

    shifted = scores - row_max
    exp = np.exp(shifted)
    return exp / exp.sum(axis=1, keepdims=True)


def scaled_dot_product_attention(q, k, v):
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
    scaled = scores / np.sqrt(q.shape[1])      # TODO 2
    weights = softmax_rows(scaled)              # TODO 3
    output = weights @ v
    return output, weights
