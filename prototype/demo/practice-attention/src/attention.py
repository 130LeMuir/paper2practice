"""单头、无掩码的缩放点积注意力：教学用最小参考实现。

对应讲义：《缩放点积注意力：一次可手算的讲解》
账本 ID 见同目录 SOURCE_LEDGER.md（C1–C9）。
"""

from __future__ import annotations

import numpy as np

__all__ = ["softmax_rows", "scaled_dot_product_attention"]


def softmax_rows(scores: np.ndarray) -> np.ndarray:
    """对二维分数矩阵逐行做 softmax，返回同形状的权重矩阵。"""
    scores = np.asarray(scores, dtype=np.float64)
    if scores.ndim != 2:
        raise ValueError("scores 必须是二维矩阵")
    if scores.shape[0] == 0 or scores.shape[1] == 0:
        raise ValueError("scores 不能是空矩阵")

    row_max = scores.max(axis=1, keepdims=True)
    if not np.all(np.isfinite(row_max)):
        raise ValueError("每一行至少需要一个有限分数才能做 softmax")

    shifted = scores - row_max          # [C6] 减去行最大值，数学上等价且防溢出
    exp = np.exp(shifted)
    return exp / exp.sum(axis=1, keepdims=True)   # [C3] 逐行归一化


def scaled_dot_product_attention(
    q: np.ndarray, k: np.ndarray, v: np.ndarray
) -> tuple[np.ndarray, np.ndarray]:
    """计算单头缩放点积注意力。

    参数
    ----
    q : (n_q, d_k)  查询矩阵，每行一个查询向量
    k : (n_k, d_k)  键矩阵，每行一个键向量
    v : (n_k, d_v)  值矩阵，每行一个值向量

    返回
    ----
    (output, weights)
        output  : (n_q, d_v)  对值的加权和
        weights : (n_q, n_k)  每一行和为 1 的注意力权重
    """
    q = np.asarray(q, dtype=np.float64)   # [C5]
    k = np.asarray(k, dtype=np.float64)
    v = np.asarray(v, dtype=np.float64)

    if q.ndim != 2 or k.ndim != 2 or v.ndim != 2:
        raise ValueError("q、k、v 都必须是二维矩阵")
    if q.shape[1] == 0:
        raise ValueError("d_k 必须大于 0，否则 √d_k 无定义")   # [C7]
    if q.shape[1] != k.shape[1]:
        raise ValueError("q 与 k 的最后一维必须相同（d_k）")
    if k.shape[0] != v.shape[0]:
        raise ValueError("k 与 v 的行数必须相同（n_k）")
    if q.shape[0] == 0 or k.shape[0] == 0 or v.shape[1] == 0:
        raise ValueError("n_q、n_k 与 d_v 必须大于 0")

    scores = q @ k.T                     # [C1] S = QK^T
    scaled = scores / np.sqrt(q.shape[1])   # [C2] 除以 √d_k
    weights = softmax_rows(scaled)       # [C3] 逐行 softmax
    output = weights @ v                 # [C4] 对 V 加权求和
    return output, weights
