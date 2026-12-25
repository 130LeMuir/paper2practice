# practice-attention · 缩放点积注意力

> **核心思想**：一次注意力 = 查询-键相似度 → 除以 √d_k → 逐行 softmax → 对值加权求和。
> **输入 → 输出**：Q (n_q×d_k)、K (n_k×d_k)、V (n_k×d_v) → out (n_q×d_v)、weights (n_q×n_k)。
> **运行**：`python -m unittest discover -s tests -v` 与 `python examples/worked_example.py`（在实践包根目录）。
> **最易踩的坑**：缩放要在 softmax 之前；softmax 必须按行；d_k 是键向量的维度。

来源是 [`../articles/scaled-dot-product-attention.md`](../articles/scaled-dot-product-attention.md)（为演示原创的讲解片段）。
状态：**已运行验证**（见 [`run.log`](run.log)）。唯一外部依赖：`numpy`；测试用标准库 `unittest`，无需 pytest。

## 5 分钟跑通

```powershell
# 在 practice-attention 根目录；python 指任意可用的 Python 3.11+ 解释器
# （本机 PATH 的 python 是 WindowsApps 占位符，请用 DSH 自带解释器或 prototype/start.ps1）
python -m unittest discover -s tests -v
python examples/worked_example.py
```

第二条命令会打印讲义 §6 手算例子的权重与输出，并与文中四位小数结果对照：

```
weights =
[[0.6698 0.3302]
 [0.3302 0.6698]]
output =
[[1.6605 2.6605]
 [2.3395 3.3395]]
```

## 这个包有什么

| 文件 | 用途 |
|---|---|
| [`spec.md`](spec.md) | 范围卡 + 函数契约 + 验收标准（先读这个） |
| [`SOURCE_LEDGER.md`](SOURCE_LEDGER.md) | C1–C9：原话 / 推导 / 假设 / 开放问题，各自落到哪里 |
| [`src/attention.py`](src/attention.py) | 参考实现（约 90 行） |
| [`tests/test_attention.py`](tests/test_attention.py) | 8 项断言：手算、行和、缩放、数值稳定、非法形状… |
| [`examples/worked_example.py`](examples/worked_example.py) | 可运行的最小例子 |
| [`exercises/README.md`](exercises/README.md) | L1 补全 → L2 从零 → L3 加掩码 |
| [`run.log`](run.log) | 命令、退出码、输出的真实记录 |

## 动手路线

1. 先看 [`spec.md`](spec.md) §0 的范围卡，再对照 [`SOURCE_LEDGER.md`](SOURCE_LEDGER.md) 里的 C1–C4。
2. 不看 `src/`，试着完成 [`exercises/starter/level1.py`](exercises/starter/level1.py)（或直接跳到 L2）。
3. 在实践包根目录运行：

   ```powershell
   python exercises/check.py starter --level 1   # 起始状态应失败
   # ……修改 exercises/starter/level1.py……
   python exercises/check.py starter --level 1   # 目标：通过
   python exercises/check.py answers            # 对答案：21 项全过
   ```

4. 卡住时看 [`exercises/hints.md`](exercises/hints.md)，答案是 [`exercises/answers/`](exercises/answers/)，讲评在 [`notes.md`](exercises/answers/notes.md)。

## 必须知道的假设与边界（不要当成原文）

| 账本 | 状态 | 本包的选择 |
|---|---|---|
| C5 | ASSUMPTION | 统一转 `float64` |
| C6 | ASSUMPTION | softmax 前先减每行最大值（数值稳定的等价写法） |
| C7 | ASSUMPTION | 形状不匹配 / `d_k=0` 抛 `ValueError` |
| C9 | OPEN | 原文没提“未来 token”；主实现不做 causal mask，L3 另行约定 `allowed` |

原文明确不做：多头、掩码、dropout、位置编码、训练 / 反向传播（C8）。

## 验证过的与没做的

- ✅ `tests/test_attention.py`：8/8 通过；`examples/worked_example.py` 与手算例子四位小数吻合。
- ✅ 练习：`answers` 21/21 通过；`starter` 失败（这是起点，失败是正确的）。
- ❌ 没有实现多头、批量维、掩码主流程、梯度；也未与 PyTorch/Transformer 官方实现做数值对照。
- 下一步：完成 L3；再把 `allowed` 换成 causal 下三角掩码，并思考“全 False 行”该怎么处理。
