# Paper2Practice · 原型 v0.1 + DSH 插件

> 按 [`../SKILL.md`](../SKILL.md) 做出来的一版本地、可运行的原型：**内置示例能走完整流程；任意文献先生成 Codex 任务书。**

![Paper2Practice 首页](screenshots/landing.png)

> 🧩 本目录同时是一个已安装并启用的 DSH 插件 `@local/dsh-paper2practice`。在 DSH 左侧导航点橙色图标的 **Paper2Practice**，即可打开原生面板。

## 作为 DSH 插件使用

- **入口**：DSH Desktop 左侧导航的 **Paper2Practice**（位于「自动化任务」下方）。面板是原生 React 组件，注册在 root-scoped 的 `sidebar.panellist` 与 `main` 两个 slot，不是 iframe。
- **六个页签**：概览、主张账本（9 条）、代码与证据（20 个文件、语法高亮、复制）、三级练习（打开起点 / 答案、提示）、校验报告（自动运行 + 「重新运行校验」）、新文献（粘贴 / 上传并生成 Codex 任务书）。
- **样式**：只用 `--dsw-alias-*` / `--dsw-specific-*` 主题 token（配 `color-mix`），所以跟随 DSH 的浅色 / 深色主题；UI 文案通过 `ctx.locale` 注册中英字典。
- **插件文件**：`package.json`、`cordis.patch.yml`、`index.js`（Host）、`client.js`（Client）、`locale/en.json`、`locale/zh.json`、`icon.svg`。Host 注册同源 `/paper2practice/api/{bootstrap,validate,intake}`（`auth: required`），Client 只渲染状态与调用这些接口。
- **共享同一份实现**：`validate` 调同目录的 `run.py validate --json`；`intake` 调 `p2p/plugin_ops.py intake`，因此和独立 Web 原型使用同一个校验器与任务书生成逻辑。
- **安装 / 重装**：DSH 的 Plugins 页面选择本地目录 `paper2practice\prototype`（当前 desktop profile 已安装，`source: link:…\prototype`）。停用/移除也在 Plugins 页面操作。
- **已真实验证（2026-12-24，DSH Desktop）**：安装结果 `application: applied`；`Slots.listSubTree` 的 `sidebar.panellist` 和 `main` 都出现 `paper2practice` occupant；在 DSH 窗口里真实点击通过「打开面板 → 概览显示 ✓ 15/15 → 账本 9 条 → 代码页 → 三级练习打开 L3 起点 → 校验报告重跑 → 新文献生成任务书」，并实际读到返回的任务书 id。验证还确认重跑期间旧的绿色报告会先消失、再回到 15/15；编辑新文献表单后旧任务书立即清除。测试生成的任务目录已清理，DSH 主面板已切回原对话。
- **UX review**：独立子代理审查真实截图与 `client.js` 后提出 5 项，已修复：隐私措辞改成「插件本身不联网 · 交接给 Codex 后遵循其数据政策」；重跑校验期间 / 失败时不再保留旧通过报告；编辑新文献表单会清除旧任务书；复制失败有可见提示；最小字号已上调。
- **未验证 / 未做**：浅色主题未逐屏验收；插件面板里的文件选择对话框（PDF 上传）未实际点测；复制成功与复制失败提示均未实际点测；只提供中、英字典。

| DSH 插件 · 概览（真实窗口截图） | DSH 插件 · 校验报告（真实窗口截图） |
|---|---|
| ![DSH 插件概览](screenshots/dsh-plugin-overview.jpg) | ![DSH 插件校验报告](screenshots/dsh-plugin-validation.jpg) |

## 快速开始（独立 Web 原型）

要求：Python 3.11+、numpy；读取 PDF 还需要 pypdf（当前环境已装）。Web 界面只用 Python 标准库，没有 npm/pip 安装步骤。

本机 PATH 上的 `python` 是 WindowsApps 占位符（直接调用退出码 9009），所以提供了 `start.ps1`：它会先找到 DSH 自带解释器，并确认它真的能 import numpy。

```powershell
cd paper2practice\prototype

.\start.ps1 -Open          # 启动并打开 http://127.0.0.1:8765
.\start.ps1                # 只启动服务，不自动开浏览器
.\start.ps1 -Task validate # 校验内置实践包
.\start.ps1 -Task tests    # 运行 16 项原型测试
```

如果你的环境里 `python` 正常，也可以把下文的 `& $py run.py ...` 换成 `python run.py ...`，或设置 `PAPER2PRACTICE_PYTHON` 指向任意可用的 Python 3.11+。

进入页面后：

1. 点 **「载入内置示例」** → 直接看到一个完整实践包（概览、主张账本、代码与证据、三级练习、校验报告）。
2. 或者把任意讲解文的正文贴进输入框 / 上传 `.pdf` `.md` `.txt` → 原型在 `prototype/runs/<id>/` 里生成任务书（`source.md` + `request.md` + `prompt.txt` + `meta.json`），把它复制给你的 Codex 执行。
3. 点 **「校验报告」** 里的「重新运行校验」，校验器会真的重跑测试并更新报告。

### 其他命令

```powershell
# 本机可用的 Python 3.11+ 解释器（DSH 自带）
$py = "$env:USERPROFILE\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe"

& $py run.py validate                    # 校验内置示例实践包，退出码 0 = 通过
& $py run.py validate path\to\practice-x # 校验任意符合 SKILL 目录契约的 Python 实践包
& $py run.py validate --json             # 机器可读报告
& $py run.py intake path\to\article.md   # 命令行生成 Codex 任务书
& $py run.py demo                        # 打印内置示例的路径
```

`--json` 的校验报告包含：`ok`、`summary {total,passed,errors,warnings}`、每项 `checks[]`（title/detail/severity）、`ledger.counts` 与解析出的 `ledger.rows`、`runs`（参考测试、手算示例、starter、answers 的命令/退出码/耗时/输出）。

## 这一版到底做了什么

| 能力 | 状态 |
|---|---|
| 内置示例：一篇原创讲解文 → 完整实践包 | ✅ 真的有代码、测试、账本、练习与日志 |
| 本地 Web 工作台：浏览五类内容、复制文件、重新校验 | ✅ 已做，响应式（390px 无横向溢出） |
| `validate` 校验器：结构、账本、范围卡、redo 真实运行 | ✅ 15 项检查，见下 |
| 任意新文献直接在浏览器里生成完整实践包 | ⏳ **未做自动生成**：目前产出「任务书」交给 Codex 执行 |
| 上传 PDF / MD / TXT | ✅ 本地解析（PDF 用 pypdf）；上限 8 MB，正文 200–100,000 字符 |
| 任意语言 / pytest 项目校验 | ⏳ 当前 validator 针对 Python + `unittest` 约定 |

**诚实边界**：原型里没有接 LLM API。内置示例是手工按 `SKILL.md` 做出、用真实运行验证过的「金标准」；其余文献走「输入 → 任务书 → 你的 Codex → 再回来 validate」这条人机回路。这是刻意把 v0.1 的范围收在「可验证的交付」而不是假装自动生成。

## 内置示例：Scaled Dot-Product Attention

来源是 [`demo/articles/scaled-dot-product-attention.md`](demo/articles/scaled-dot-product-attention.md)（**为演示原创的教学讲义，不是真实论文**）。交付在 [`demo/practice-attention/`](demo/practice-attention/)：

- `spec.md`：范围卡 + 函数契约 + 验收标准；
- `SOURCE_LEDGER.md`：**9 条主张** = 5 EXPLICIT + 3 ASSUMPTION + 1 OPEN，每条都有出处 / 落地位置 / 影响；
- `src/attention.py`：56 行非空 Python，实现单头、无掩码、2D 输入的缩放点积注意力；
- `tests/test_attention.py`：**8 项**断言（手算例子、行和、缩放效果、大 logits 稳定、非法形状、list 输入不变性、ties 均匀、softmax 已知值）；
- `examples/worked_example.py`：与讲义 §6 四位小数手算结果对照；
- `exercises/`：**L1 补全 / L2 从零 / L3 加掩码迁移**，共 21 项测试；`starter` 按预期失败、`answers` 21/21 通过；
- `run.log`：真实命令、退出码与输出摘要（含 starter 的失败）。

一次真实校验的输出：

```
Paper2Practice Kit Check — practice-attention
OK  15/15 checks passed · 0 errors · 0 warnings · 1108.7 ms
```

15 项校验覆盖：交付契约；范围卡关键词；账本可解析；EXPLICIT 有出处与落地；ASSUMPTION / DERIVED / OPEN 有说明；ID 唯一；src/tests 无占位；核心 ≤250 行（提醒）；run.log 不是 NOT RUN；参考测试真实通过；最小示例能跑；三级说明；starter 按预期失败；answers 真实通过；README 有运行入口。

## 界面截图

| 主张账本 | 代码与证据 |
|---|---|
| ![账本](screenshots/kit-ledger.png) | ![代码](screenshots/kit-code.png) |
| **校验报告** | **三级练习** |
| ![校验](screenshots/kit-validation.png) | ![练习](screenshots/kit-exercises.png) |

另有 [`screenshots/kit-overview.png`](screenshots/kit-overview.png)、[`screenshots/mobile-home.png`](screenshots/mobile-home.png)、[`screenshots/mobile-kit.png`](screenshots/mobile-kit.png)。

## 代码地图

```
prototype/
├── package.json               DSH 插件 manifest（dsh.bundle + dsh.client + 展示导出）
├── cordis.patch.yml           插入 id=paper2practice 的 Host row
├── index.js                   Host：同源 API / bootstrap · validate · intake
├── client.js                  Client：sidebar.panellist 图标 + main 原生面板
├── locale/{en,zh}.json        插件管理器里的标题与描述
├── icon.svg                   原创橙色讲练图标
├── run.py                     CLI：serve / validate / intake / demo
├── start.ps1                  Windows 启动器：自动找可用 Python（绕过损坏的 PATH python）
├── p2p/
│   ├── paths.py               路径常量
│   ├── validate.py            Kit 校验器：解析账本 + 真跑测试 / 示例 / 练习
│   ├── intake.py              文献抽取、PDF 解析、任务书生成
│   ├── plugin_ops.py          DSH Host 用的 stdin/stdout JSON 桥（intake）
│   └── server.py              独立原型的本地 HTTP + JSON API + 静态 UI
├── ui/
│   ├── index.html             独立原型的单页工作台
│   ├── styles.css             纸墨风视觉、响应式
│   └── app.js                 迷你 Markdown 渲染、代码高亮、页签、fetch 逻辑
├── demo/
│   ├── articles/…             演示用原创讲义
│   └── practice-attention/    内置完整实践包（即 SKILL.md 的交付契约）
├── tests/test_prototype.py    16 项原型单元/API 测试
├── screenshots/               桌面 + 移动端实拍（独立 Web 原型）
└── runs/                      运行时生成的任务书（任意新文献）
```

DSH 插件的 Host API：`GET /paper2practice/api/bootstrap`、`POST /paper2practice/api/validate`、`POST /paper2practice/api/intake`。它只绑在 DSH 已有的本地 Web 载体上，`auth: required`（仅已认证的 DSH 页面可调用），不额外监听端口，也没有外网请求。

数据流很短：

```
Browser UI ──GET  /api/demo──────► 读 demo/practice-attention 文件（含账本解析结果）
           ──GET  /api/validate──► validate.py ──► subprocess 重跑 tests / example / exercises
           ──POST /api/intake────► 内置示例？打开示例
                                    └ 否则写 runs/<id>/{source,request,prompt,meta}
```

API 只有四个：`GET /api/health`、`GET /api/demo`、`GET /api/validate[?fresh=1]`、`POST /api/intake`。服务只绑 `127.0.0.1`，没有外网请求。

## 怎么验证这一版

```powershell
cd paper2practice\prototype

# 1) 原型自身测试（16 项，含 HTTP API 与临时目录写入）
.\start.ps1 -Task tests

# 2) 校验内置实践包（会重跑 8 + 21 + 示例）
.\start.ps1 -Task validate

# 3) 也可以直接用浏览器：.\start.ps1 -Open
```

当前环境实测（2026-12-24，Windows / Python 3.12.14 / numpy 2.3.5）：

- `.\start.ps1 -Task validate`：**15/15 通过**；
- `.\start.ps1 -Task tests`：**16/16 通过**；
- 无窗口 Edge + DevTools Protocol 真实点击冒烟：**7 步全过，0 条页面 JS 异常**（载入示例 → 账本 → 代码 → 练习起点 → 重跑校验 → 新文献任务书 → 清理）；
- 390px 设备模拟：`innerWidth == scrollWidth == 390`，无横向溢出。

> 提示：这套原型是在 DSH 桌面会话里验证的。如果通过受限制的 agent 沙箱运行，临时目录 / 新目录写入可能被 Windows 权限挡住；普通终端或完全权限下运行即可。

## 已知限制与下一步

- **接上真正的生成器**：新文献目前停在任务书。下一步是接一个可配置的 agent runner（例如 `codex exec`），并把 `SKILL.md` 的「范围卡 → 我确认 → 继续」人工闸门做成 UI 状态机；生成后自动 validate。
- **validator 泛化**：目前只对 Python/unittest + 固定六列账本；下一步支持 pytest、其它语言的测试命令、自定义账本字段，以及「范围卡先确认」的中间态验收。
- **真实文献测试集**：当前只有一个原创金标准示例；按原 README 的验证计划，应再手做 3 篇、机器生成 5–10 篇并测首次通过率、时间节省与假设密度。
- **示例刻意小**：单头、无掩码、2D；不实现多头/批量/训练。L3 的 `allowed` 是迁移练习的约定，不是原文主张。
