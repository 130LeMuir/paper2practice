"""L3 迁移：给注意力加一个 bool 掩码 allowed。

完成后在实践包根目录运行：
    python exercises/check.py starter --level 3

约定（本练习新增，不是讲义原文）：allowed 形状为 (n_q, n_k)；
True 表示该键对该查询可见。不可见位置的权重必须恰好为 0；
某一行没有任何 True 时抛出 ValueError；allowed 形状不对也抛出 ValueError。
其余约定同 ../spec.md。
"""

from __future__ import annotations

import numpy as np

# 可以复用（也可以自己写）：
# from src.attention import softmax_rows, scaled_dot_product_attention


def masked_attention(q, k, v, allowed):
    """返回 (output, weights)，形状含义同 scaled_dot_product_attention。

    提示：不可见位置的分数在 softmax 之前设为 -inf。
    """
    raise NotImplementedError("L3：请实现 masked_attention")
