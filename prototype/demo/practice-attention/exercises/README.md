# 三级练习 · 缩放点积注意力

先读 [`spec.md`](../spec.md)。建议先合上 [`src/attention.py`](../src/attention.py) 和 `answers/`，自己做完再对答案。

| 级别 | 你要做什么 | 起点 | 通过标准 |
|---|---|---|---|
| **L1 补全** | 填上被挖掉的 3 处关键代码（约 6 行）：数值稳定的逐行 softmax、缩放、调用 softmax | [`starter/level1.py`](starter/level1.py) | L1 的 8 项测试通过 |
| **L2 从零** | 只看规格，从头写出 `softmax_rows` 与 `scaled_dot_product_attention` | [`starter/level2.py`](starter/level2.py) | L2 的 8 项测试通过 |
| **L3 迁移** | 给注意力增加 `allowed` 布尔掩码：`False` 的位置看不到，权重必须为 0 | [`starter/level3.py`](starter/level3.py) | L3 的 5 项测试通过 |

## 自检（在实践包根目录运行）

```bash
python exercises/check.py starter            # 现在应当失败——这就是你的起点
python exercises/check.py starter --level 1   # 只跑 L1
python exercises/check.py answers            # 参考答案应当全部通过
```

`check.py` 会读取环境变量 `P2P_IMPL_DIR` 指向的 `level*.py`，用 `exercises/tests/test_levels.py` 测试。你改成自己写的代码后，先保存再运行上面的命令。

## L3 的额外约定（不是原文说的，是练习设定的）

`masked_attention(q, k, v, allowed)`：

- `allowed` 是形状 `(n_q, n_k)` 的布尔矩阵，`True` 表示该键对该查询可见；
- 把不可见位置的缩放后分数设为 `-inf`，再做逐行 softmax；不可见位置的权重应当**恰好为 0**；
- 若某一行一个 `True` 都没有，抛出 `ValueError`；
- `allowed` 形状不对也抛 `ValueError`；
- 其余形状与数值约定同 `spec.md`。

想一想：为什么不能先做完普通 softmax 再把某些权重“改成 0”？提示见 [`hints.md`](hints.md)。

## 文件

- `starter/level1.py` · `starter/level2.py` · `starter/level3.py` —— 你的起点
- [`hints.md`](hints.md) —— 分级提示：先概念、再式子、最后才指代码位置
- `answers/level1.py` · `answers/level2.py` · `answers/level3.py` —— 参考答案
- [`answers/notes.md`](answers/notes.md) —— 为什么这样做，以及对账本的回指
- `check.py` —— 把测试跑在 starter 或 answers 上
- `tests/test_levels.py` —— 三个级别的断言
