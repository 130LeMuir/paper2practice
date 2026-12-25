# 主张账本 · SOURCE_LEDGER

状态口径：`EXPLICIT` 原文明确；`DERIVED` 由原文几步推得；`ASSUMPTION` 原文缺失、由实现者选定；`OPEN` 有多种解释、尚待确认。

| ID | 文献说法（短引文） | 出处 | 落地为 | 状态 | 影响 / 备注 |
|---|---|---|---|---|---|
| C1 | "score_ij = q_i · k_j"；"S = QK^T" | §2 | `spec.md` §2.3 步 1；`src/attention.py::scaled_dot_product_attention` | EXPLICIT | 用 `q @ k.T` 一次算出全部查询-键分数 |
| C2 | "S' = QK^T / √d_k"；"缩放发生在 softmax 之前" | §3 · 式(1) | `spec.md` §2.3 步 2；`tests/test_attention.py::test_scaling_changes_weights` | EXPLICIT | d_k 取 `q.shape[1]`，已校验等于 `k.shape[1]` |
| C3 | "对 S' 的每一行做 softmax"；"加起来等于 1" | §4 · 式(2) | `src/attention.py::softmax_rows`；`tests/test_attention.py::test_rows_sum_to_one` | EXPLICIT | 是逐行归一化，不是整个矩阵一起归一化 |
| C4 | "out_i = Σ_j a_ij v_j"；"O = A V" | §5 · 式(3) | `src/attention.py::scaled_dot_product_attention`；`tests/test_attention.py::test_hand_computed_example` | EXPLICIT | 同时返回输出矩阵与权重矩阵 |
| C5 | "浮点精度和数值计算的细节交给实现者决定" | §7 | 输入统一转换为 `float64` | ASSUMPTION | 避免整数运算与 float32 容差问题；见 `test_accepts_lists_and_does_not_mutate` |
| C6 | 原文只写出 exp 比值，未提数值稳定 | — | softmax 前先减去每行最大值 | ASSUMPTION | 与公式数学等价；否则大 logits 会溢出，见 `test_large_logits_stay_finite` |
| C7 | 原文未规定非法形状与 `d_k = 0` 的处理 | — | 形状不匹配或 `d_k == 0` 时抛出 `ValueError` | ASSUMPTION | 快速失败，避免产生无意义的 NaN；见 `test_rejects_bad_shapes` |
| C8 | "不讨论掩码、多头、dropout、位置编码"；"训练和反向传播" | §7 | `spec.md` §1「不做什么」；`spec.md` §0 范围卡 | EXPLICIT | 都在范围之外，不实现 |
| C9 | 原文未说明是否允许查询看到"未来" token | — | 主实现不做 causal mask；L3 练习另行约定 | OPEN | 若要用于解码器，需先确认掩码约定并重算归一化 |
