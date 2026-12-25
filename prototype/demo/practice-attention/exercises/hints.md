# 提示（按需逐级打开）

先只读第一条；还不够再看下一条。不要直接跳到答案。

## L1 补全

1. **先回忆流程**：缩放 → softmax → 对 V 加权和。softmax 要让每一行的 exp 之和变成 1。
2. 数值稳定：不要直接 `np.exp(scores)`；先减去**每行的最大值**（`keepdims=True` 才不会把形状弄坏）。
3. 归一化时要指定 `axis=1`、`keepdims=True`。写出 `exp / exp.sum(axis=1, keepdims=True)`。
4. 缩放：除以 `np.sqrt(q.shape[1])`（键向量维度）。看 `src/attention.py` 里对应 [C3]、[C6] 的注释。

## L2 从零

1. 先把公式抄成三行伪代码：`scores = QK^T`；`scaled = scores / √d_k`；`weights = row_softmax(scaled)`；`output = weights V`。
2. 验证形状：`q` 是 `(n_q, d_k)`，`k` 是 `(n_k, d_k)`，`v` 是 `(n_k, d_v)`。`scores` 应当是 `(n_q, n_k)`。
3. 逐行 softmax 不要在错误的轴上求和（必须是 `axis=1`）。实现前先按 §3 的验收标准写一个最小测试。
4. 若手算例子差一个比例，检查是不是忘了 `√d_k`；若是 0.5 而不是 1，检查归一化是不是按整张矩阵求和了。对应门槛：`spec.md` §3 的 A1–A7。

## L3 迁移

1. 关键：把“不可见”变成一个**在 softmax 之前**就无限小的分数。数学上是 `-inf`。
2. 掩码后的分数行里，仍要至少有一个有限值，否则 softmax 的分母是 0——本练习把这种情况约定为 `ValueError`。
3. `np.where(allowed, scaled_scores, -np.inf)`。做完 softmax 后，`exp(-inf) = 0`，所以权重恰好为 0。
4. 不能先 softmax 再把权重清零就结束：那一行的权重要重新归一化，否则不再和为 1。反过来问：为什么 `-inf` 在 softmax **内部**处理就自动保持行和为 1？
5. 代码位置：在 `src/attention.py` 的 `softmax_rows` 中，`row_max` 对含有 `-inf` 的行仍然会取到有限值（只要有一个 `True`）。检查 `allowed.shape == (q.shape[0], k.shape[0])`。
