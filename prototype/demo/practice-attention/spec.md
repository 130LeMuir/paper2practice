# 规格 · practice-attention

## 0. 范围卡

- **核心断言**：一次注意力 = 查询-键相似度 → 除以 √d_k → 逐行 softmax → 对值加权求和。
- **可计算内核**：单头缩放点积注意力的前向计算（一个纯函数）。
- **输入 → 输出**：Q (n_q×d_k)、K (n_k×d_k)、V (n_k×d_v) → out (n_q×d_v)、weights (n_q×n_k)。
- **不做什么**：多头、掩码、dropout、位置编码、训练 / 反向传播、批量维。
- **成功标准**：手算例子数值吻合；每行权重和为 1；缩放改变权重；大 logits 不溢出；非法形状抛 ValueError。

## 1. 范围

只实现**单头、无掩码、二维矩阵输入**的缩放点积注意力前向计算。
输入是已经算好的 Q、K、V；本包不学习任何参数，也不涉及训练。

## 2. 函数契约

### 2.1 输入

`scaled_dot_product_attention(q, k, v)`

| 参数 | 形状 | 含义 |
|---|---|---|
| `q` | `(n_q, d_k)` | 每一行是一个查询向量 |
| `k` | `(n_k, d_k)` | 每一行是一个键向量 |
| `v` | `(n_k, d_v)` | 每一行是一个值向量 |

- 可以是 Python list / tuple，也可以是 `numpy.ndarray`；内部统一转为 `float64` [C5]。
- 四个维度都必须大于 0；`n_q` 可以不同于 `n_k`。
- 函数不修改调用者传入的数组。

### 2.2 输出

返回二元组 `(output, weights)`：

| 返回值 | 形状 | 含义 |
|---|---|---|
| `output` | `(n_q, d_v)` | 每个查询的加权值向量 |
| `weights` | `(n_q, n_k)` | 注意力权重；每一行是一个概率分布 |

### 2.3 算法步骤

1. `scores = q @ k.T` —— 第 i 行第 j 列是 `q_i · k_j` [C1]。
2. `scaled = scores / sqrt(d_k)`，其中 `d_k = q.shape[1] == k.shape[1]` [C2]。
3. `weights = softmax_rows(scaled)` —— **逐行**做 softmax [C3]。
4. `output = weights @ v` [C4]。
5. 返回 `(output, weights)`。

`softmax_rows(scores)` 是配套的纯函数：输入二维分数矩阵，返回同形状的逐行 softmax。
实现时先减去每行最大值再取 exp，避免大分数溢出 [C6]。

### 2.4 错误处理

以下情况抛出 `ValueError`（消息可自定，但要指出问题）[C7]：

- 任一输入不是二维；
- `q.shape[1] != k.shape[1]`；
- `k.shape[0] != v.shape[0]`；
- 任一维度为 0（尤其是 `d_k == 0`）；
- 分数中出现无法归一化的情况（例如整行不是有限数）。

## 3. 验收标准

| # | 标准 | 由什么验证 |
|---|---|---|
| A1 | 手算例子 Q=K=[[1,0],[0,1]], V=[[1,2],[3,4]] 的权重与输出在 1e-8 内吻合 | `tests/test_attention.py::test_hand_computed_example` |
| A2 | 任意有限输入的权重矩阵形状正确、每行和为 1、全部非负 | `test_rows_sum_to_one` |
| A3 | 相同点积下，除以 √d_k 后分布更平缓 | `test_scaling_changes_weights` |
| A4 | 分数极大时没有 inf / nan | `test_large_logits_stay_finite` |
| A5 | 形状不合法时抛 ValueError | `test_rejects_bad_shapes` |
| A6 | list 输入会被转为 float64；不修改输入数组 | `test_accepts_lists_and_does_not_mutate` |
| A7 | 全零 Q 得到均匀权重，输出等于 V 的行均值 | `test_uniform_when_scores_tie` |

## 4. 假设与开放问题

- 原文没有规定数值精度，本包统一 `float64` [C5]。
- 原文没有写 softmax 的数值稳定技巧，本包采用减去行最大值 [C6]（数学上等价）。
- 原文没有规定非法输入的行为，本包选择抛出 `ValueError` [C7]。
- 原文没有说明是否允许看到“未来” token；本包不做 causal mask [C9]。L3 练习把“加掩码”作为扩展。

## 5. 文件地图

| 路径 | 内容 |
|---|---|
| `README.md` | 入口：5 行摘要、运行方法、常见错误 |
| `spec.md` | 本规格 |
| `SOURCE_LEDGER.md` | 主张 → 出处 → 落地 → 状态 |
| `src/attention.py` | 参考实现 |
| `examples/worked_example.py` | 打印手算例子的实际输出 |
| `tests/test_attention.py` | 参考实现的自动化断言 |
| `exercises/` | 三级练习、提示与答案 |
| `run.log` | 实际运行记录 |
