/* Paper2Practice — browser half of the DSH plugin.
 * Registers a sidebar panel icon + a root-scoped main panel.
 * Runs in the DSH client module loader; React is a baseline module.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-paper2practice',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useRef, useCallback } = React;

    const NS = 'paper2practice';
    const PANEL_ID = 'paper2practice';
    const API_PREFIX = '/paper2practice/api';

    const EN = {
      panelLabel: 'Paper2Practice',
      eyebrow: 'Paper2Practice · from explanation to verified practice',
      heroTitleA: 'Turn \u201cI get it\u201d into ',
      heroTitleB: '\u201cit runs.\u201d',
      heroTitleC: '',
      heroLede: 'Start from one computable idea and turn an explanatory article into a practice kit you can run, trace, and learn from.',
      localOnly: 'The plugin makes no network requests · after Codex handoff its policy applies',
      loading: 'Loading the practice kit…',
      loadFailed: 'Could not load the practice kit: ',
      retry: 'Retry',
      tabOverview: 'Overview',
      tabLedger: 'Claim ledger',
      tabCode: 'Code & evidence',
      tabExercises: 'Exercises',
      tabValidation: 'Validation',
      tabIntake: 'New article',
      statusPending: 'Not checked yet',
      statusRunning: 'Running real checks…',
      statusPassed: 'Validation passed',
      statusFailed: 'Validation failed',
      statusError: 'Validation error',
      checksPassed: 'checks passed',
      scopeKicker: 'Scope card',
      scopeSource: 'spec.md · written before the code',
      coreClaim: 'Core claim',
      coreClaimValue: 'One attention pass = query–key similarity → divide by √d_k → row-wise softmax → weighted sum of values.',
      kernelLabel: 'Computable kernel',
      kernelValue: 'A single-head scaled dot-product attention forward pass — one pure function.',
      inOutLabel: 'Input → output',
      inOutValue: 'Q (n_q×d_k), K (n_k×d_k), V (n_k×d_v) → out (n_q×d_v), weights (n_q×n_k).',
      outOfScopeLabel: 'Out of scope',
      outOfScopeValue: 'Multi-head, masking, dropout, positional encoding, training / backpropagation, batch dimensions.',
      successLabel: 'Done when',
      successValue: 'The hand-worked example matches; every weight row sums to 1; scaling changes the weights; large logits stay finite; bad shapes raise ValueError.',
      statLedger: 'claims in the ledger',
      statSrc: 'lines of reference Python',
      statSrcNote: 'the whole minimal implementation',
      statTests: 'reference tests',
      statTestsNote: 'plus a worked example and 21 exercise tests',
      statExercises: 'exercise levels',
      statExercisesNote: 'L1 fill-in → L2 from scratch → L3 transfer',
      pipelineTitle: 'Five gates',
      gate1Title: 'Scope gate',
      gate1Desc: 'Circle one computable idea; name what stays out.',
      gate2Title: 'Claim ledger',
      gate2Desc: 'Source, derivation, assumption, open question — kept apart.',
      gate3Title: 'Minimal implementation',
      gate3Desc: 'One pure function, small enough for one sitting.',
      gate4Title: 'Run it for real',
      gate4Desc: 'Tests, example and run log are actual evidence.',
      gate5Title: 'Exercises',
      gate5Desc: 'Blank the answer into steps; starter fails, answers pass.',
      sourceKicker: 'Source',
      sourceTitle: 'Scaled Dot-Product Attention',
      sourceNote: 'An original demo lecture written for Paper2Practice (§1–§7). It is not a real paper.',
      sourceOpen: 'View the source lecture (Markdown)',
      statusExplicit: 'Stated in the source',
      statusDerived: 'Derived from the source',
      statusAssumption: 'Missing in source; chosen by the implementer',
      statusOpen: 'Multiple readings; needs confirmation',
      ledgerIntro: 'Every key sentence has a landing: what the text says, what it became, and what the text never said.',
      colClaim: 'Claim (short quote)',
      colSource: 'Source',
      colLanding: 'Lands in',
      colStatus: 'Status',
      colNotes: 'Impact / note',
      ledgerFooter: 'How to read it: EXPLICIT can be traced between the source and the code; ASSUMPTION is a choice the text never made; OPEN is where even the default is debatable.',
      codeIntro: 'Every file is part of the kit: spec, ledger, implementation, tests, example, exercises and the run log.',
      copy: 'Copy',
      copied: 'Copied',
      copyFailed: 'Copy failed — select the text and copy it manually.',
      linesUnit: 'lines',
      groupRoot: 'root',
      exercisesIntro: 'One idea, three steps. Try first, then compare with the answers.',
      exLevel1: 'Fill in',
      exL1Desc: 'Fill in three removed pieces: stable row-wise softmax, scaling, and calling softmax. Structure, tests and the rest of the code are provided.',
      exLevel2: 'From scratch',
      exL2Desc: 'Read only the spec and write softmax_rows and scaled_dot_product_attention from scratch. Can you turn the formulas into code?',
      exLevel3: 'Transfer',
      exL3Desc: 'Add an allowed boolean mask: masked weights are exactly 0; a fully masked row raises ValueError.',
      testsUnit: 'tests',
      openStarter: 'Open starter →',
      seeAnswers: 'See answer',
      exerciseRunComment1: '# run from the practice-kit root',
      exerciseRunComment2: '# starter: expected to fail',
      exerciseRunComment3: '# answers: all 21 pass',
      hintsSummary: 'Stuck? Open the graded hints (read only the first line)',
      readmeSummary: 'Exercise notes: L3 conventions and the file list',
      validationLoading: 'Running the reference tests, worked example, starter and answers for real…',
      rerun: 'Run checks again',
      rerunning: 'Running…',
      valErrors: 'errors',
      valWarnings: 'warnings',
      valCheckedAt: 'checked at',
      valDuration: 'took',
      valFooter: 'The validator automates what is observable. Whether an assumption is reasonable is still for you to judge by reading the ledger.',
      validationFailedPrefix: 'Validation failed: ',
      claimsUnit: 'claims',
      intakeTitle: 'Start from a new explanatory article',
      intakeLede: 'v0.1 runs the whole loop for the bundled example. For a new article it creates a task brief for your Codex to execute following SKILL.md.',
      intakePlaceholder: 'Paste the explanatory article here…\n\nFor example a paper, tutorial or lecture that explains one algorithm or formula well. Pick one idea you really want to build.',
      intakeBodyLabel: 'Article text',
      minuteUnit: 'min',
      intakeUpload: 'Upload PDF / MD / TXT',
      intakeFileNameDefault: 'or paste the text directly',
      intakeStack: 'Stack',
      intakeMinutes: 'Time box',
      intakeFocus: 'What do you want to understand?',
      intakeOptional: 'optional',
      intakeFocusPlaceholder: 'e.g. why divide by √d_k first',
      intakeSubmit: 'Create task brief',
      intakeSubmitting: 'Creating…',
      intakeTooShort: 'The text is too short: at least 200 characters are needed (or attach a PDF).',
      intakeFileType: 'Only PDF, Markdown and TXT files are supported.',
      intakeFileTooLarge: 'The file is too large: the limit is 8 MB. Pick one chapter instead.',
      intakeFileFailed: 'Could not read the file: ',
      intakeAttached: 'Attached',
      intakeLoaded: 'Loaded',
      intakeRemove: 'Remove',
      handoffKicker: 'Task brief created · no kit yet',
      handoffTitle: 'Hand this task brief to your Codex',
      handoffDesc: 'No LLM is called here. The plugin writes the source, constraints and prompt; your coding agent runs SKILL.md, then you validate the result.',
      handoffCopy: 'Copy the prompt for Codex',
      handoffCopied: 'Prompt copied',
      handoffChars: 'characters',
      handoffTaskFolder: 'Task folder',
      handoffFiles: 'Already written',
      stackDefault: 'Python 3.12 + numpy',
      stackStdlib: 'Python 3.12 (stdlib)',
      stackJs: 'JavaScript / TypeScript',
      stackOther: 'Other (describe in the brief)',
    };

    const ZH = {
      panelLabel: 'Paper2Practice',
      eyebrow: 'Paper2Practice · 讲解文献 → 可验证的实践',
      heroTitleA: '把「看懂了」变成',
      heroTitleB: '「跑通了」',
      heroTitleC: '。',
      heroLede: '从一个可计算内核出发，把一篇讲解文献变成能运行、能追溯、能练会的实践包。',
      localOnly: '插件本身不联网 · 交接给 Codex 后遵循其数据政策',
      loading: '正在读取实践包…',
      loadFailed: '读取实践包失败：',
      retry: '重试',
      tabOverview: '概览',
      tabLedger: '主张账本',
      tabCode: '代码与证据',
      tabExercises: '三级练习',
      tabValidation: '校验报告',
      tabIntake: '新文献',
      statusPending: '尚未校验',
      statusRunning: '正在真实运行校验…',
      statusPassed: '校验通过',
      statusFailed: '校验未通过',
      statusError: '校验出错',
      checksPassed: '项通过',
      scopeKicker: '范围卡',
      scopeSource: 'spec.md · 写代码之前的契约',
      coreClaim: '核心断言',
      coreClaimValue: '一次注意力 = 查询-键相似度 → 除以 √d_k → 逐行 softmax → 对值加权求和。',
      kernelLabel: '可计算内核',
      kernelValue: '单头缩放点积注意力的前向计算（一个纯函数）。',
      inOutLabel: '输入 → 输出',
      inOutValue: 'Q (n_q×d_k)、K (n_k×d_k)、V (n_k×d_v) → out (n_q×d_v)、weights (n_q×n_k)。',
      outOfScopeLabel: '不做什么',
      outOfScopeValue: '多头、掩码、dropout、位置编码、训练 / 反向传播、批量维。',
      successLabel: '成功标准',
      successValue: '手算例子数值吻合；每行权重和为 1；缩放改变权重；大 logits 不溢出；非法形状抛 ValueError。',
      statLedger: '条主张',
      statSrc: '行参考实现',
      statSrcNote: '最小实现全部在这里',
      statTests: '项参考测试',
      statTestsNote: '另有手算例子与 21 项练习测试',
      statExercises: '级练习',
      statExercisesNote: 'L1 补全 → L2 从零 → L3 迁移',
      pipelineTitle: '五道工序',
      gate1Title: '范围闸门',
      gate1Desc: '只圈一个可计算内核，写清不做什么。',
      gate2Title: '主张账本',
      gate2Desc: '原文、推导、假设、开放问题分状态。',
      gate3Title: '最小实现',
      gate3Desc: '一个纯函数就够，坐下来一次做得完。',
      gate4Title: '运行验证',
      gate4Desc: '测试、示例和 run.log 都是实际证据。',
      gate5Title: '三级练习',
      gate5Desc: '把答案拆成台阶：起点失败，答案通过。',
      sourceKicker: '来源',
      sourceTitle: '缩放点积注意力',
      sourceNote: '为 Paper2Practice 原创的演示讲义（§1–§7），不是真实论文。',
      sourceOpen: '查看原始讲义（Markdown）',
      statusExplicit: '原文明确',
      statusDerived: '由原文推得',
      statusAssumption: '原文缺失，实现者选定',
      statusOpen: '多种解释，待确认',
      ledgerIntro: '每条关键说法都有下落：原文说了什么、变成了什么、哪些是原文没写的选择。',
      colClaim: '文献说法（短引文）',
      colSource: '出处',
      colLanding: '落地为',
      colStatus: '状态',
      colNotes: '影响 / 备注',
      ledgerFooter: '读法：EXPLICIT 能在原文与代码之间来回指；ASSUMPTION 是原文没写、必须由实现者作出的选择；OPEN 是连默认写法都可能引发争议的地方。',
      codeIntro: '所有文件都是实践包的一部分：规格、账本、实现、测试、示例、练习与运行日志。',
      copy: '复制',
      copied: '已复制',
      copyFailed: '复制失败，请手动选中内容复制。',
      linesUnit: '行',
      groupRoot: '根目录',
      exercisesIntro: '同一个内核，三档台阶。先做，再对答案。',
      exLevel1: '补全',
      exL1Desc: '填上被挖掉的 3 处关键代码：数值稳定的逐行 softmax、缩放、调用 softmax。结构、测试和其它代码都替你留着。',
      exLevel2: '从零',
      exL2Desc: '只看 spec，从头写出 softmax_rows 与 scaled_dot_product_attention。真正检验你是否能把公式翻译成代码。',
      exLevel3: '迁移',
      exL3Desc: '给注意力加 allowed 布尔掩码：不可见位置的权重恰好为 0；整行全被遮住时要抛 ValueError。',
      testsUnit: '项测试',
      openStarter: '打开起点 →',
      seeAnswers: '看参考答案',
      exerciseRunComment1: '# 在实践包根目录运行',
      exerciseRunComment2: '# 起点：应当失败',
      exerciseRunComment3: '# 对答案：21 项全过',
      hintsSummary: '卡住了？展开分级提示（先只读第一条）',
      readmeSummary: '练习说明：L3 的额外约定与文件清单',
      validationLoading: '正在真实运行参考测试、手算示例、starter 与 answers 对照……',
      rerun: '重新运行校验',
      rerunning: '正在运行…',
      valErrors: '错误',
      valWarnings: '警告',
      valCheckedAt: '检查时间',
      valDuration: '耗时',
      valFooter: '校验器只自动化可观察的部分；「这个假设是否合理」仍然要你亲自读账本。',
      validationFailedPrefix: '校验失败：',
      claimsUnit: '条',
      intakeTitle: '从一篇新的讲解文献开始',
      intakeLede: '原型 v0.1 对内置示例能走完整流程。对新文献，它会先产出一份任务书，交给你的 Codex 按 SKILL.md 执行。',
      intakePlaceholder: '把讲解文献的正文粘在这里……\n\n例如一篇讲清某个算法或公式的论文、教程、讲义。\n不必很长，选一个你想真正做懂的内核。',
      intakeBodyLabel: '讲解文献正文',
      minuteUnit: '分钟',
      intakeUpload: '上传 PDF / MD / TXT',
      intakeFileNameDefault: '或直接粘贴正文',
      intakeStack: '技术栈',
      intakeMinutes: '时间盒',
      intakeFocus: '想重点理解什么？',
      intakeOptional: '可选',
      intakeFocusPlaceholder: '例如：为什么先除以 √d_k',
      intakeSubmit: '生成任务书',
      intakeSubmitting: '生成中…',
      intakeTooShort: '内容太短：至少需要 200 个字符（或附加一个 PDF）。',
      intakeFileType: '仅支持 PDF、Markdown、TXT 文件；其它格式请先转成文本。',
      intakeFileTooLarge: '文件太大：上限 8 MB。请只节选一个核心方法的章节。',
      intakeFileFailed: '读取文件失败：',
      intakeAttached: '已附加',
      intakeLoaded: '已载入',
      intakeRemove: '移除',
      handoffKicker: '任务书已生成 · 尚未生成实践包',
      handoffTitle: '把这份任务书交给你的 Codex',
      handoffDesc: '这里没有接 LLM：插件只写出源文、约束和指令；由你的 coding agent 按 SKILL.md 生成，再用校验器验收。',
      handoffCopy: '复制给 Codex 的指令',
      handoffCopied: '已复制给 Codex 的指令',
      handoffChars: '字符',
      handoffTaskFolder: '任务目录',
      handoffFiles: '已经写进任务目录',
      stackDefault: 'Python 3.12 + numpy',
      stackStdlib: 'Python 3.12（标准库）',
      stackJs: 'JavaScript / TypeScript',
      stackOther: '其他（在任务书中说明）',
    };

    const STATUSES = ['EXPLICIT', 'DERIVED', 'ASSUMPTION', 'OPEN'];
    const PY_KEYWORDS = new Set([
      'def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or',
      'import', 'from', 'as', 'with', 'raise', 'try', 'except', 'finally', 'pass', 'lambda',
      'True', 'False', 'None', 'is', 'assert', 'yield', 'async', 'await', 'break', 'continue',
    ]);

    /* ───────────────────────────── helpers ───────────────────────────── */

    async function api(path, options) {
      const res = await fetch(API_PREFIX + path, {
        credentials: 'same-origin',
        cache: 'no-store',
        ...options,
      });
      const text = await res.text();
      let data = null;
      if (text) { try { data = JSON.parse(text); } catch { /* not JSON */ } }
      if (!res.ok) {
        const err = new Error((data && data.error) || ('HTTP ' + res.status));
        err.status = res.status;
        throw err;
      }
      if (data === null) throw new Error('Empty response');
      return data;
    }

    function fallbackT() {
      const zh = String((typeof navigator !== 'undefined' && navigator.language) || '').toLowerCase().startsWith('zh');
      const dict = zh ? ZH : EN;
      return (key) => dict[key] === undefined ? EN[key] || key : dict[key];
    }

    function getFile(demo, path) {
      const file = demo && demo.files.find((f) => f.path === path);
      return file ? file.content : '';
    }

    function bytesLabel(n) {
      if (n < 1024) return n + ' B';
      return (n / 1024).toFixed(1) + ' KB';
    }

    async function copyToClipboard(value) {
      try {
        await navigator.clipboard.writeText(value);
        return true;
      } catch {
        return false;
      }
    }

    function Rich({ text, delim }) {
      // Backtick-delimited pieces become inline code; no raw HTML is ever injected.
      const parts = String(text === undefined || text === null ? '' : text).split('`');
      if (parts.length === 1) return parts[0];
      return parts.map((part, index) => index % 2 === 1
        ? h('code', { key: 'c' + index, className: 'p2p-inline-code' }, part)
        : part);
    }

    function readFileAsDataUrl(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
        reader.readAsDataURL(file);
      });
    }

    /* ───────────────────────────── code tokenising ───────────────────────────── */

    function highlightPythonLine(line) {
      const token = /("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#.*)|\b([A-Za-z_][A-Za-z0-9_]*)\b|(\b\d+(?:\.\d+)?\b)/g;
      const out = [];
      let last = 0;
      let match;
      let key = 0;
      while ((match = token.exec(line))) {
        if (match.index > last) out.push(line.slice(last, match.index));
        let cls = '';
        if (match[1]) cls = 'p2p-tok-str';
        else if (match[2]) cls = 'p2p-tok-com';
        else if (match[3]) cls = PY_KEYWORDS.has(match[3]) ? 'p2p-tok-kw' : '';
        else if (match[4]) cls = 'p2p-tok-num';
        out.push(cls ? h('span', { key: 't' + (key += 1), className: cls }, match[0]) : match[0]);
        last = token.lastIndex;
      }
      if (last < line.length) out.push(line.slice(last));
      return out;
    }

    function renderCodeRows(content, language) {
      const lines = String(content).replace(/\n$/, '').split('\n');
      let inTriple = null;
      return lines.map((line, index) => {
        let children = null;
        if (language === 'python') {
          if (inTriple) {
            children = [h('span', { key: 's', className: 'p2p-tok-str' }, line)];
            if (line.includes(inTriple)) inTriple = null;
          } else {
            const trimmed = line.trimStart();
            if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
              const delim = trimmed.slice(0, 3);
              children = [h('span', { key: 's', className: 'p2p-tok-str' }, line)];
              if (!trimmed.slice(3).includes(delim)) inTriple = delim;
            } else {
              children = highlightPythonLine(line);
            }
          }
        } else {
          children = line;
        }
        return h('div', { className: 'p2p-code-line', key: 'line-' + index },
          h('span', { className: 'p2p-line-no', 'aria-hidden': 'true' }, String(index + 1)),
          h('span', { className: 'p2p-code-text' }, children)
        );
      });
    }

    /* ───────────────────────────── CSS ───────────────────────────── */

    const CSS = `
.p2p-root{
  --p2p-bg:var(--dsw-alias-bg-base);
  --p2p-surface:var(--dsw-alias-bg-layer-1);
  --p2p-surface2:var(--dsw-alias-bg-layer-2);
  --p2p-border:var(--dsw-alias-border-l1);
  --p2p-border2:var(--dsw-alias-border-l2);
  --p2p-text:var(--dsw-alias-label-primary);
  --p2p-muted:var(--dsw-alias-label-secondary);
  --p2p-accent:var(--dsw-alias-brand-primary);
  --p2p-ok:var(--dsw-alias-state-success-primary);
  --p2p-warn:var(--dsw-alias-state-warn-primary);
  --p2p-err:var(--dsw-alias-state-error-primary);
  --p2p-idle:var(--dsw-alias-state-idle-primary);
  --p2p-accent-soft:color-mix(in srgb,var(--p2p-accent) 14%,var(--p2p-surface));
  --p2p-ok-soft:color-mix(in srgb,var(--p2p-ok) 14%,var(--p2p-surface));
  --p2p-warn-soft:color-mix(in srgb,var(--p2p-warn) 16%,var(--p2p-surface));
  --p2p-err-soft:color-mix(in srgb,var(--p2p-err) 13%,var(--p2p-surface));
  --p2p-plum-soft:color-mix(in srgb,var(--p2p-idle) 20%,var(--p2p-surface));
  --p2p-mono:ui-monospace,"Cascadia Code","SFMono-Regular",Consolas,"Liberation Mono",monospace;
  color:var(--p2p-text);
  background:var(--p2p-bg);
  font-family:inherit;
  font-size:13.5px;
  line-height:1.55;
  min-height:100%;
}
.p2p-root *,.p2p-root *::before,.p2p-root *::after{box-sizing:border-box;}
.p2p-root button,.p2p-root input,.p2p-root select,.p2p-root textarea{font:inherit;color:inherit;}
.p2p-root button{cursor:pointer;}
.p2p-root :focus-visible{outline:2px solid var(--p2p-accent);outline-offset:2px;}
.p2p-root [hidden]{display:none !important;}
.p2p-page{width:min(1120px,calc(100% - 40px));margin:0 auto;padding:30px 0 64px;}
.p2p-header{display:flex;align-items:flex-start;justify-content:space-between;gap:20px;flex-wrap:wrap;margin-bottom:6px;}
.p2p-header-copy{min-width:0;flex:1 1 420px;}
.p2p-eyebrow{display:flex;align-items:center;gap:9px;margin:0 0 13px;font-family:var(--p2p-mono);font-size:11px;font-weight:600;letter-spacing:.09em;text-transform:uppercase;color:var(--p2p-accent);}
.p2p-eyebrow::before{content:"";width:20px;height:1px;background:var(--p2p-accent);display:inline-block;flex:none;}
.p2p-hero-title{margin:0 0 10px;font-size:clamp(28px,3.6vw,42px);line-height:1.16;letter-spacing:-.032em;font-weight:700;color:var(--p2p-text);}
.p2p-hero-mark{color:var(--p2p-accent);}
.p2p-lede{margin:0;max-width:760px;color:var(--p2p-muted);font-size:13.5px;line-height:1.8;}
.p2p-header-side{display:flex;flex-direction:column;align-items:flex-end;gap:8px;flex-shrink:0;padding-top:22px;}
.p2p-status-pill{display:inline-flex;align-items:center;gap:7px;padding:7px 13px;border:1px solid var(--p2p-border);border-radius:999px;background:var(--p2p-surface);color:var(--p2p-muted);font-size:12px;font-weight:600;white-space:nowrap;transition:background .15s,border-color .15s,color .15s;}
.p2p-status-pill:hover{border-color:var(--p2p-border2);}
.p2p-status-pill.ok{background:var(--p2p-ok-soft);border-color:color-mix(in srgb,var(--p2p-ok) 30%,var(--p2p-border));color:var(--p2p-ok);}
.p2p-status-pill.fail{background:var(--p2p-err-soft);border-color:color-mix(in srgb,var(--p2p-err) 30%,var(--p2p-border));color:var(--p2p-err);}
.p2p-status-pill.running{background:var(--p2p-accent-soft);border-color:color-mix(in srgb,var(--p2p-accent) 30%,var(--p2p-border));color:var(--p2p-accent);}
.p2p-local-note{font-family:var(--p2p-mono);font-size:11.5px;line-height:1.55;color:var(--p2p-muted);max-width:360px;text-align:right;}
.p2p-tabbar{display:flex;align-items:flex-end;gap:1px;margin-top:22px;border-bottom:1px solid var(--p2p-border);overflow-x:auto;scrollbar-width:none;}
.p2p-tabbar::-webkit-scrollbar{display:none;}
.p2p-tab{display:inline-flex;align-items:center;gap:7px;flex:none;margin-bottom:-1px;padding:9px 14px 11px;border:0;border-bottom:2px solid transparent;border-radius:8px 8px 0 0;background:none;color:var(--p2p-muted);font-size:13px;font-weight:600;white-space:nowrap;transition:color .15s,background .15s,border-color .15s;}
.p2p-tab:hover{color:var(--p2p-text);background:var(--p2p-surface);}
.p2p-tab[aria-selected="true"]{color:var(--p2p-text);border-bottom-color:var(--p2p-accent);}
.p2p-tab-count{display:inline-block;padding:0 6px;border:1px solid var(--p2p-border);border-radius:999px;background:var(--p2p-surface2);font-family:var(--p2p-mono);font-size:10.5px;line-height:1.65;color:var(--p2p-muted);}
.p2p-tab-state{font-family:var(--p2p-mono);font-size:11px;margin-left:-1px;}
.p2p-tab-state.ok{color:var(--p2p-ok);}
.p2p-tab-state.fail{color:var(--p2p-err);}
.p2p-panel{padding-top:20px;}
.p2p-panel[hidden]{display:none;}
.p2p-card{border:1px solid var(--p2p-border);border-radius:14px;background:var(--p2p-surface);padding:20px 22px;}
.p2p-kicker{margin:0;font-family:var(--p2p-mono);font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--p2p-accent);}
.p2p-muted{color:var(--p2p-muted);}
.p2p-mono{font-family:var(--p2p-mono);font-size:11.5px;color:var(--p2p-muted);}
.p2p-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:8px 13px;border:1px solid var(--p2p-border2);border-radius:9px;background:var(--p2p-surface);color:var(--p2p-text);font-size:12.5px;font-weight:600;line-height:1.4;transition:background .15s,opacity .15s;}
.p2p-btn:hover{background:var(--p2p-surface2);}
.p2p-btn:disabled{opacity:.55;cursor:default;}
.p2p-btn.primary{background:var(--p2p-accent);border-color:var(--p2p-accent);color:var(--p2p-bg);}
.p2p-btn.primary:hover{filter:brightness(1.06);}
.p2p-btn.small{padding:5px 10px;font-size:11.5px;border-radius:8px;}
.p2p-link{border:0;background:none;padding:0;color:var(--p2p-accent);font-size:12.5px;font-weight:600;text-decoration:underline;text-underline-offset:2px;}
.p2p-link:hover{filter:brightness(1.1);}

/* overview */
.p2p-overview{display:flex;flex-direction:column;gap:15px;}
.p2p-scope-card{padding:22px 24px 20px;}
.p2p-scope-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:13px;}
.p2p-quote-label{margin:0 0 4px;font-family:var(--p2p-mono);font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--p2p-muted);}
.p2p-quote{margin:0 0 20px;max-width:960px;font-size:clamp(18px,2vw,24px);line-height:1.5;font-weight:650;letter-spacing:-.015em;color:var(--p2p-text);}
.p2p-scope-grid{display:grid;grid-template-columns:1fr 1fr;margin-top:4px;border-top:1px solid var(--p2p-border);}
.p2p-scope-item{padding:13px 22px 13px 0;border-bottom:1px solid var(--p2p-border);min-width:0;}
.p2p-scope-item:nth-child(even){padding-left:22px;padding-right:0;border-left:1px solid var(--p2p-border);}
.p2p-scope-item:nth-last-child(2),.p2p-scope-item:last-child{border-bottom:0;padding-bottom:0;}
.p2p-scope-label{margin:0 0 4px;font-family:var(--p2p-mono);font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:var(--p2p-muted);}
.p2p-scope-value{margin:0;font-size:12.5px;line-height:1.75;color:var(--p2p-text);overflow-wrap:anywhere;}
.p2p-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;border:1px solid var(--p2p-border);border-radius:14px;background:var(--p2p-border);overflow:hidden;}
.p2p-stat{display:flex;flex-direction:column;align-items:flex-start;gap:2px;border:0;border-radius:0;background:var(--p2p-surface);padding:15px 17px 14px;text-align:left;color:var(--p2p-text);transition:background .15s;}
.p2p-stat:hover{background:var(--p2p-surface2);}
.p2p-stat-num{font-size:32px;line-height:1.05;font-weight:700;letter-spacing:-.03em;}
.p2p-stat-label{font-size:12.5px;font-weight:600;line-height:1.4;}
.p2p-stat-note{margin-top:4px;font-size:11.5px;line-height:1.55;color:var(--p2p-muted);}
.p2p-two-col{display:grid;grid-template-columns:1.25fr .75fr;gap:15px;align-items:start;}
.p2p-section-title{margin:4px 0 0;font-size:15px;font-weight:650;letter-spacing:-.01em;}
.p2p-pipeline{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:11px;list-style:none;margin:14px 0 0;padding:0;}
.p2p-pipeline li{padding-right:12px;border-right:1px solid var(--p2p-border);min-width:0;}
.p2p-pipeline li:last-child{border-right:0;padding-right:0;}
.p2p-pipeline-num{display:block;margin-bottom:5px;font-family:var(--p2p-mono);font-size:10.5px;letter-spacing:.08em;color:var(--p2p-accent);}
.p2p-pipeline-title{display:block;margin-bottom:4px;font-size:12.5px;font-weight:650;}
.p2p-pipeline-desc{margin:0;font-size:12px;line-height:1.65;color:var(--p2p-muted);}
.p2p-source h3{margin:3px 0 6px;font-size:19px;line-height:1.25;letter-spacing:-.015em;font-weight:650;}
.p2p-source p{margin:0;color:var(--p2p-muted);font-size:12.5px;line-height:1.75;}
.p2p-details{margin-top:13px;border:1px solid var(--p2p-border);border-radius:10px;background:var(--p2p-surface);}
.p2p-details>summary{padding:9px 12px;cursor:pointer;font-size:12px;font-weight:600;color:var(--p2p-text);}
.p2p-details[open]>summary{border-bottom:1px solid var(--p2p-border);}
.p2p-raw{margin:0;max-height:330px;overflow:auto;padding:13px;font-family:var(--p2p-mono);font-size:12px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--p2p-muted);}

/* ledger */
.p2p-ledger-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:13px;}
.p2p-status-card{padding:13px 15px 12px;border:1px solid var(--p2p-border);border-top:3px solid var(--p2p-border2);border-radius:12px;background:var(--p2p-surface);}
.p2p-status-card.sc-EXPLICIT{border-top-color:var(--p2p-ok);}
.p2p-status-card.sc-DERIVED{border-top-color:var(--p2p-accent);}
.p2p-status-card.sc-ASSUMPTION{border-top-color:var(--p2p-warn);}
.p2p-status-card.sc-OPEN{border-top-color:var(--p2p-idle);}
.p2p-status-count{font-size:30px;font-weight:700;line-height:1.1;letter-spacing:-.02em;}
.p2p-status-name{margin-top:5px;font-family:var(--p2p-mono);font-size:11px;font-weight:600;letter-spacing:.04em;}
.p2p-status-desc{margin-top:2px;font-size:12px;line-height:1.55;color:var(--p2p-muted);}
.p2p-table-wrap{overflow-x:auto;border:1px solid var(--p2p-border);border-radius:12px;}
table.p2p-table{width:100%;min-width:980px;border-collapse:collapse;font-size:12px;line-height:1.65;}
.p2p-table th{padding:9px 10px;border-bottom:1px solid var(--p2p-border2);background:var(--p2p-surface2);color:var(--p2p-muted);text-align:left;font-family:var(--p2p-mono);font-size:11px;font-weight:600;letter-spacing:.03em;white-space:nowrap;}
.p2p-table td{padding:10px 10px;border-bottom:1px solid var(--p2p-border);vertical-align:top;color:var(--p2p-text);}
.p2p-table tr:last-child td{border-bottom:0;}
.p2p-table tbody tr:hover td{background:var(--p2p-surface2);}
.p2p-table td.claim{min-width:190px;color:var(--p2p-text);}
.p2p-table td.source{min-width:70px;}
.p2p-table td.landing{min-width:190px;}
.p2p-table td.notes{min-width:160px;color:var(--p2p-muted);}
.p2p-table td.id{font-family:var(--p2p-mono);font-size:11.5px;font-weight:700;color:var(--p2p-accent);white-space:nowrap;}
.p2p-inline-code{font-family:var(--p2p-mono);font-size:.92em;padding:1px 4px;border-radius:4px;background:var(--p2p-surface2);border:1px solid var(--p2p-border);overflow-wrap:anywhere;}
.p2p-chip{display:inline-block;padding:2px 8px;border-radius:999px;font-family:var(--p2p-mono);font-size:11px;font-weight:600;white-space:nowrap;border:1px solid transparent;}
.p2p-chip-EXPLICIT{background:var(--p2p-ok-soft);color:var(--p2p-ok);border-color:color-mix(in srgb,var(--p2p-ok) 25%,transparent);}
.p2p-chip-DERIVED{background:var(--p2p-accent-soft);color:var(--p2p-accent);border-color:color-mix(in srgb,var(--p2p-accent) 25%,transparent);}
.p2p-chip-ASSUMPTION{background:var(--p2p-warn-soft);color:var(--p2p-warn);border-color:color-mix(in srgb,var(--p2p-warn) 25%,transparent);}
.p2p-chip-OPEN{background:var(--p2p-plum-soft);color:var(--p2p-idle);border-color:color-mix(in srgb,var(--p2p-idle) 35%,transparent);}
.p2p-ledger-intro{margin:0 0 14px;max-width:860px;color:var(--p2p-muted);font-size:12.5px;line-height:1.75;}
.p2p-ledger-footer{margin:12px 0 0;color:var(--p2p-muted);font-size:12px;line-height:1.7;}

/* code */
.p2p-code-intro{margin:0 0 14px;color:var(--p2p-muted);font-size:12.5px;line-height:1.75;}
.p2p-code-layout{display:grid;grid-template-columns:235px minmax(0,1fr);gap:15px;align-items:start;}
.p2p-files{max-height:570px;overflow:auto;padding:5px;border:1px solid var(--p2p-border);border-radius:12px;background:var(--p2p-surface);}
.p2p-file-group{padding:9px 8px 2px;font-family:var(--p2p-mono);font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--p2p-muted);}
.p2p-file-btn{display:flex;justify-content:space-between;align-items:baseline;gap:6px;width:100%;padding:5px 8px;border:0;border-radius:7px;background:none;color:var(--p2p-text);text-align:left;font-size:11.5px;line-height:1.5;}
.p2p-file-btn:hover{background:var(--p2p-surface2);}
.p2p-file-btn.active{background:var(--p2p-accent-soft);box-shadow:inset 2px 0 0 var(--p2p-accent);}
.p2p-file-name{font-family:var(--p2p-mono);font-size:11.5px;overflow-wrap:anywhere;}
.p2p-file-lines{flex:none;font-family:var(--p2p-mono);font-size:10.5px;color:var(--p2p-muted);}
.p2p-code-main{min-width:0;}
.p2p-code-head{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;}
.p2p-code-path{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;}
.p2p-code-pill{display:inline-block;padding:2px 8px;border:1px solid var(--p2p-border);border-radius:999px;background:var(--p2p-surface);color:var(--p2p-accent);font-family:var(--p2p-mono);font-size:11px;white-space:nowrap;}
.p2p-code-fullpath{font-family:var(--p2p-mono);font-size:11px;color:var(--p2p-muted);overflow-wrap:anywhere;}
.p2p-code-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;}
.p2p-code-scroll{max-height:570px;overflow:auto;border:1px solid var(--p2p-border);border-radius:12px;background:var(--p2p-surface2);padding:11px 0;}
.p2p-code-line{display:flex;min-width:max-content;font-family:var(--p2p-mono);font-size:12px;line-height:1.65;}
.p2p-code-line:hover{background:var(--p2p-surface);}
.p2p-line-no{flex:none;width:4.5em;padding-right:12px;text-align:right;color:var(--p2p-muted);opacity:.62;user-select:none;}
.p2p-code-text{white-space:pre;tab-size:4;padding-right:20px;color:var(--p2p-text);}
.p2p-tok-kw{color:var(--p2p-accent);}
.p2p-tok-str{color:var(--p2p-ok);}
.p2p-tok-com{color:var(--p2p-muted);font-style:italic;}
.p2p-tok-num{color:var(--p2p-warn);}

/* exercises */
.p2p-ex-intro{margin:0 0 14px;color:var(--p2p-muted);font-size:12.5px;line-height:1.75;}
.p2p-ex-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;}
.p2p-ex-card{display:flex;flex-direction:column;gap:8px;padding:17px 18px;border:1px solid var(--p2p-border);border-radius:14px;background:var(--p2p-surface);}
.p2p-ex-card:nth-child(3){border-color:color-mix(in srgb,var(--p2p-accent) 38%,var(--p2p-border));}
.p2p-ex-top{display:flex;justify-content:space-between;align-items:center;gap:8px;}
.p2p-ex-level{font-family:var(--p2p-mono);font-size:10.5px;font-weight:700;letter-spacing:.08em;color:var(--p2p-accent);}
.p2p-ex-tests{font-family:var(--p2p-mono);font-size:11px;color:var(--p2p-muted);}
.p2p-ex-card h3{margin:1px 0 0;font-size:21px;line-height:1.25;letter-spacing:-.015em;font-weight:650;}
.p2p-ex-card p{margin:0;flex:1;color:var(--p2p-muted);font-size:12px;line-height:1.7;}
.p2p-ex-actions{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin-top:3px;}
.p2p-cmd{margin:14px 0 0;padding:12px 15px;border:1px solid var(--p2p-border);border-radius:10px;background:var(--p2p-surface2);font-family:var(--p2p-mono);font-size:11.5px;line-height:1.8;color:var(--p2p-text);white-space:pre;overflow-x:auto;}
.p2p-cmd-comment{color:var(--p2p-muted);}

/* validation */
.p2p-loading{display:flex;align-items:center;justify-content:center;gap:10px;padding:36px 0;color:var(--p2p-muted);font-size:12.5px;text-align:center;}
.p2p-spinner{display:inline-block;width:14px;height:14px;flex:none;border:2px solid var(--p2p-border2);border-top-color:var(--p2p-accent);border-radius:50%;animation:p2p-spin .8s linear infinite;}
@keyframes p2p-spin{to{transform:rotate(360deg);}}
.p2p-error{padding:10px 13px;border:1px solid color-mix(in srgb,var(--p2p-err) 40%,var(--p2p-border));border-radius:10px;background:var(--p2p-err-soft);color:var(--p2p-err);font-size:12px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;}
.p2p-load-card{padding:26px;border:1px solid var(--p2p-border);border-radius:14px;background:var(--p2p-surface);}
.p2p-load-title{margin:0 0 7px;font-size:18px;font-weight:650;}
.p2p-val-top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;margin-bottom:14px;}
.p2p-val-score{display:flex;align-items:baseline;gap:8px;color:var(--p2p-ok);}
.p2p-val-score.fail{color:var(--p2p-err);}
.p2p-val-big{font-size:44px;line-height:1;font-weight:700;letter-spacing:-.03em;}
.p2p-val-of{font-family:var(--p2p-mono);font-size:11.5px;color:var(--p2p-muted);}
.p2p-verdict{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:650;}
.p2p-verdict.ok{background:var(--p2p-ok-soft);color:var(--p2p-ok);}
.p2p-verdict.fail{background:var(--p2p-err-soft);color:var(--p2p-err);}
.p2p-val-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
.p2p-val-meta{display:flex;flex-wrap:wrap;gap:3px 16px;margin-bottom:13px;font-family:var(--p2p-mono);font-size:11.5px;color:var(--p2p-muted);}
.p2p-checks{list-style:none;margin:0;padding:0;border-top:1px solid var(--p2p-border);}
.p2p-check{display:flex;align-items:flex-start;gap:11px;padding:10px 2px;border-bottom:1px solid var(--p2p-border);}
.p2p-check-mark{display:inline-flex;align-items:center;justify-content:center;flex:none;width:20px;height:20px;margin-top:1px;border-radius:50%;background:var(--p2p-surface2);color:var(--p2p-muted);font-size:11px;font-weight:700;}
.p2p-check.pass .p2p-check-mark{background:var(--p2p-ok-soft);color:var(--p2p-ok);}
.p2p-check.fail .p2p-check-mark{background:var(--p2p-err-soft);color:var(--p2p-err);}
.p2p-check.warn .p2p-check-mark{background:var(--p2p-warn-soft);color:var(--p2p-warn);}
.p2p-check-title{font-size:12.5px;font-weight:600;line-height:1.55;}
.p2p-check-detail{margin-top:2px;font-size:12px;line-height:1.65;color:var(--p2p-muted);white-space:pre-wrap;overflow-wrap:anywhere;}
.p2p-val-footer{margin:15px 0 0;font-size:12px;line-height:1.75;color:var(--p2p-muted);}

/* intake */
.p2p-intake{display:flex;flex-direction:column;gap:12px;max-width:900px;}
.p2p-intake h2{margin:0;font-size:22px;line-height:1.25;letter-spacing:-.02em;font-weight:650;}
.p2p-intake .p2p-lede{font-size:12.5px;}
.p2p-intake textarea{display:block;width:100%;min-height:150px;max-height:400px;padding:12px 14px;border:1px solid var(--p2p-border);border-radius:10px;background:var(--p2p-surface);color:var(--p2p-text);font-size:13px;line-height:1.75;resize:vertical;outline:none;}
.p2p-intake textarea:focus{border-color:var(--p2p-accent);}
.p2p-intake textarea::placeholder{color:var(--p2p-muted);}
.p2p-intake-row{display:flex;align-items:center;flex-wrap:wrap;gap:9px;}
.p2p-file-chip{display:inline-flex;align-items:center;flex-wrap:wrap;gap:8px;padding:4px 10px;border:1px solid var(--p2p-border);border-radius:999px;background:var(--p2p-surface);font-size:11px;color:var(--p2p-muted);max-width:100%;}
.p2p-file-chip-name{font-family:var(--p2p-mono);font-size:11px;color:var(--p2p-text);overflow-wrap:anywhere;}
.p2p-intake-grid{display:grid;grid-template-columns:1fr 1fr;gap:11px;}
.p2p-field{display:flex;flex-direction:column;gap:5px;font-size:11.5px;font-weight:600;letter-spacing:.02em;color:var(--p2p-muted);}
.p2p-field select,.p2p-field input{width:100%;padding:8px 10px;border:1px solid var(--p2p-border);border-radius:8px;background:var(--p2p-surface);color:var(--p2p-text);font-size:12.5px;font-weight:400;letter-spacing:0;outline:none;}
.p2p-field select:focus,.p2p-field input:focus{border-color:var(--p2p-accent);}
.p2p-field-optional{font-weight:400;margin-left:5px;opacity:.8;}
.p2p-intake-actions{display:flex;align-items:center;flex-wrap:wrap;gap:12px;}
.p2p-intake-note{font-size:11.5px;color:var(--p2p-muted);line-height:1.6;}
.p2p-handoff{margin-top:8px;padding:20px;border:1px solid var(--p2p-border2);border-radius:14px;background:var(--p2p-surface);}
.p2p-handoff-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;}
.p2p-handoff h3{margin:3px 0 6px;font-size:21px;line-height:1.25;letter-spacing:-.015em;font-weight:650;}
.p2p-task-id{flex:none;padding:3px 9px;border:1px solid var(--p2p-border);border-radius:999px;font-family:var(--p2p-mono);font-size:11px;color:var(--p2p-muted);white-space:nowrap;}
.p2p-handoff-desc{margin:0;color:var(--p2p-muted);font-size:12px;line-height:1.75;}
.p2p-prompt{margin:12px 0;padding:14px 15px;border:1px solid var(--p2p-border);border-radius:10px;background:var(--p2p-surface2);color:var(--p2p-text);white-space:pre-wrap;overflow-wrap:anywhere;font-family:var(--p2p-mono);font-size:11.5px;line-height:1.85;}
.p2p-handoff-actions{display:flex;align-items:center;flex-wrap:wrap;gap:12px;}
.p2p-task-path{font-family:var(--p2p-mono);font-size:11.5px;color:var(--p2p-muted);overflow-wrap:anywhere;max-width:100%;}
.p2p-file-bullets{display:flex;flex-wrap:wrap;gap:5px 15px;margin:7px 0 0;padding:0;list-style:none;font-family:var(--p2p-mono);font-size:11.5px;color:var(--p2p-muted);}
.p2p-copy-error{font-size:11.5px;line-height:1.5;color:var(--p2p-err);max-width:260px;}
.p2p-file-bullets li::before{content:"↳ ";color:var(--p2p-accent);}

@media (max-width:900px){
  .p2p-page{width:calc(100% - 24px);padding-top:20px;}
  .p2p-header-side{align-items:flex-start;padding-top:0;}
  .p2p-local-note{text-align:left;}
  .p2p-scope-grid{grid-template-columns:1fr;}
  .p2p-scope-item:nth-child(even){padding-left:0;border-left:0;}
  .p2p-scope-item:nth-last-child(2){border-bottom:1px solid var(--p2p-border);padding-bottom:13px;}
  .p2p-stats{grid-template-columns:1fr 1fr;}
  .p2p-two-col{grid-template-columns:1fr;}
  .p2p-code-layout{grid-template-columns:1fr;}
  .p2p-files{display:flex;flex-wrap:wrap;align-items:center;gap:2px;max-height:170px;}
  .p2p-file-group{flex-basis:100%;padding:6px 4px 1px;}
  .p2p-file-btn{width:auto;max-width:100%;}
  .p2p-file-lines{display:none;}
  .p2p-ex-grid{grid-template-columns:1fr;}
  .p2p-ledger-summary{grid-template-columns:1fr 1fr;}
  .p2p-intake-grid{grid-template-columns:1fr;}
  .p2p-pipeline{grid-template-columns:repeat(auto-fit,minmax(140px,1fr));}
  .p2p-pipeline li{border-right:0;padding-right:0;}
}
@media (prefers-reduced-motion:reduce){
  .p2p-spinner{animation:none;}
  .p2p-root *{scroll-behavior:auto !important;}
}
`;

    /* ───────────────────────────── icons / chrome ───────────────────────────── */

    function PanelIcon({ size }) {
      const s = size || 18;
      return h('svg', {
        width: s, height: s, viewBox: '0 0 36 36', 'aria-hidden': true,
        style: { display: 'block', flex: 'none' },
      },
      h('rect', { width: 36, height: 36, rx: 9, fill: '#E2522B' }),
      h('path', { d: 'M11 7.5h9.2l4.8 4.8V26.5a1 1 0 0 1-1 1H11a1 1 0 0 1-1-1V8.5a1 1 0 0 1 1-1Z', fill: '#FFF8E8' }),
      h('path', { d: 'M20.2 7.5v4.8h4.8', fill: 'none', stroke: '#E2522B', strokeWidth: 1.5, strokeLinejoin: 'round' }),
      h('path', { d: 'M15.2 16.4l5.4 3.1-5.4 3.1z', fill: '#1C1B16' }),
      h('path', { d: 'M13 25.3h10', stroke: '#E2522B', strokeWidth: 1.5, strokeLinecap: 'round' })
      );
    }

    /* ───────────────────────────── overview ───────────────────────────── */

    function OverviewPane({ demo, t, onTab, onFile }) {
      const counts = demo.ledger.counts;
      const stats = demo.stats;
      const scopeItems = [
        { label: t('kernelLabel'), value: t('kernelValue') },
        { label: t('inOutLabel'), value: t('inOutValue') },
        { label: t('outOfScopeLabel'), value: t('outOfScopeValue') },
        { label: t('successLabel'), value: t('successValue') },
      ];
      const gates = [
        ['gate1Title', 'gate1Desc'],
        ['gate2Title', 'gate2Desc'],
        ['gate3Title', 'gate3Desc'],
        ['gate4Title', 'gate4Desc'],
        ['gate5Title', 'gate5Desc'],
      ];
      const statItems = [
        {
          n: stats.ledger_total, label: t('statLedger'),
          note: counts.EXPLICIT + ' EXPLICIT · ' + counts.ASSUMPTION + ' ASSUMPTION · ' + counts.OPEN + ' OPEN',
          onClick: () => onTab('ledger'),
        },
        {
          n: stats.src_lines, label: t('statSrc'), note: t('statSrcNote'),
          onClick: () => onFile('src/attention.py'),
        },
        {
          n: stats.reference_tests, label: t('statTests'), note: t('statTestsNote'),
          onClick: () => onFile('tests/test_attention.py'),
        },
        {
          n: stats.levels, label: t('statExercises'), note: t('statExercisesNote'),
          onClick: () => onTab('exercises'),
        },
      ];

      return h('div', { className: 'p2p-overview' },
        h('section', { className: 'p2p-card p2p-scope-card' },
          h('div', { className: 'p2p-scope-top' },
            h('span', { className: 'p2p-kicker' }, t('scopeKicker')),
            h('span', { className: 'p2p-mono' }, t('scopeSource'))
          ),
          h('p', { className: 'p2p-quote-label' }, t('coreClaim')),
          h('p', { className: 'p2p-quote' }, t('coreClaimValue')),
          h('div', { className: 'p2p-scope-grid' },
            scopeItems.map((item, index) => h('div', { className: 'p2p-scope-item', key: 'scope-' + index },
              h('p', { className: 'p2p-scope-label' }, item.label),
              h('p', { className: 'p2p-scope-value' }, item.value)
            ))
          )
        ),
        h('div', { className: 'p2p-stats' },
          statItems.map((item, index) => h('button', {
            type: 'button', className: 'p2p-stat', key: 'stat-' + index, onClick: item.onClick,
          },
            h('span', { className: 'p2p-stat-num' }, String(item.n)),
            h('span', { className: 'p2p-stat-label' }, item.label),
            h('span', { className: 'p2p-stat-note' }, item.note)
          ))
        ),
        h('div', { className: 'p2p-two-col' },
          h('section', { className: 'p2p-card' },
            h('span', { className: 'p2p-kicker' }, t('pipelineTitle')),
            h('ol', { className: 'p2p-pipeline' },
              gates.map((g, index) => h('li', { key: 'gate-' + index },
                h('span', { className: 'p2p-pipeline-num' }, '0' + (index + 1)),
                h('span', { className: 'p2p-pipeline-title' }, t(g[0])),
                h('p', { className: 'p2p-pipeline-desc' }, t(g[1]))
              ))
            )
          ),
          h('aside', { className: 'p2p-card p2p-source' },
            h('span', { className: 'p2p-kicker' }, t('sourceKicker')),
            h('h3', null, t('sourceTitle')),
            h('p', null, t('sourceNote')),
            h('details', { className: 'p2p-details' },
              h('summary', null, t('sourceOpen')),
              h('pre', { className: 'p2p-raw' }, demo.article)
            )
          )
        )
      );
    }

    /* ───────────────────────────── ledger ───────────────────────────── */

    function LedgerPane({ demo, t }) {
      const rows = demo.ledger.rows;
      const counts = demo.ledger.counts;
      const statusDesc = {
        EXPLICIT: t('statusExplicit'),
        DERIVED: t('statusDerived'),
        ASSUMPTION: t('statusAssumption'),
        OPEN: t('statusOpen'),
      };
      return h('div', null,
        h('p', { className: 'p2p-ledger-intro' }, t('ledgerIntro')),
        h('div', { className: 'p2p-ledger-summary' },
          STATUSES.map((status) => h('div', { className: 'p2p-status-card sc-' + status, key: status },
            h('div', { className: 'p2p-status-count' }, String(counts[status] || 0)),
            h('div', { className: 'p2p-status-name' }, status),
            h('div', { className: 'p2p-status-desc' }, statusDesc[status])
          ))
        ),
        h('div', { className: 'p2p-table-wrap' },
          h('table', { className: 'p2p-table' },
            h('thead', null, h('tr', null,
              h('th', null, 'ID'),
              h('th', null, t('colClaim')),
              h('th', null, t('colSource')),
              h('th', null, t('colLanding')),
              h('th', null, t('colStatus')),
              h('th', null, t('colNotes'))
            )),
            h('tbody', null, rows.map((row) => h('tr', { key: row.id },
              h('td', { className: 'id' }, row.id),
              h('td', { className: 'claim' }, h(Rich, { text: row.claim })),
              h('td', { className: 'source' }, h(Rich, { text: row.source })),
              h('td', { className: 'landing' }, h(Rich, { text: row.landing })),
              h('td', null, h('span', { className: 'p2p-chip p2p-chip-' + row.status }, row.status)),
              h('td', { className: 'notes' }, h(Rich, { text: row.notes }))
            )))
          )
        ),
        h('p', { className: 'p2p-ledger-footer' }, t('ledgerFooter'))
      );
    }

    /* ───────────────────────────── code ───────────────────────────── */

    function CodePane({ demo, t, activeFile, setActiveFile }) {
      const [copied, setCopied] = useState(false);
      const [copyFailed, setCopyFailed] = useState(false);
      const file = demo.files.find((f) => f.path === activeFile) || demo.files.find((f) => f.path === 'src/attention.py') || demo.files[0];
      if (!file) return h('div', { className: 'p2p-error' }, 'No files in this kit.');

      useEffect(() => { setCopied(false); setCopyFailed(false); }, [file.path]);
      useEffect(() => {
        if (!copied) return undefined;
        const timer = setTimeout(() => setCopied(false), 1600);
        return () => clearTimeout(timer);
      }, [copied]);

      const groupOrder = ['root', 'src', 'tests', 'examples', 'exercises'];
      const groups = new Map(groupOrder.map((g) => [g, []]));
      for (const f of demo.files) {
        const g = f.path.includes('/') ? f.path.split('/')[0] : 'root';
        if (!groups.has(g)) groups.set(g, []);
        groups.get(g).push(f);
      }
      const groupLabel = { root: t('groupRoot'), src: 'src', tests: 'tests', examples: 'examples', exercises: 'exercises' };
      const fileButtons = [];
      for (const g of Array.from(groups.keys())) {
        const arr = groups.get(g);
        if (!arr.length) continue;
        fileButtons.push(h('div', { className: 'p2p-file-group', key: 'group-' + g }, groupLabel[g] || g));
        for (const f of arr) {
          const name = g === 'root' ? f.path : f.path.slice(g.length + 1);
          fileButtons.push(h('button', {
            type: 'button', key: f.path,
            className: 'p2p-file-btn' + (f.path === file.path ? ' active' : ''),
            'aria-current': f.path === file.path ? 'true' : undefined,
            onClick: () => setActiveFile(f.path),
          },
          h('span', { className: 'p2p-file-name' }, name),
          h('span', { className: 'p2p-file-lines' }, String(f.lines))
          ));
        }
      }

      const onCopy = async () => {
        const ok = await copyToClipboard(file.content);
        if (ok) { setCopied(true); setCopyFailed(false); }
        else { setCopied(false); setCopyFailed(true); }
      };

      const displayName = file.path.split('/').pop();

      return h('div', null,
        h('p', { className: 'p2p-code-intro' }, t('codeIntro')),
        h('div', { className: 'p2p-code-layout' },
          h('aside', { className: 'p2p-files', 'aria-label': t('tabCode') }, fileButtons),
          h('div', { className: 'p2p-code-main' },
            h('div', { className: 'p2p-code-head' },
              h('div', { className: 'p2p-code-path' },
                h('span', { className: 'p2p-code-pill' }, displayName),
                h('span', { className: 'p2p-code-fullpath' }, file.path),
                h('span', { className: 'p2p-mono' }, file.lines + ' ' + t('linesUnit') + ' · ' + bytesLabel(file.bytes))
              ),
              h('div', { className: 'p2p-code-actions' },
                copyFailed ? h('span', { className: 'p2p-copy-error', role: 'alert' }, t('copyFailed')) : null,
                h('button', { type: 'button', className: 'p2p-btn small', onClick: onCopy }, copied ? t('copied') : t('copy'))
              )
            ),
            h('div', { className: 'p2p-code-scroll', tabIndex: 0, 'aria-label': file.path },
              renderCodeRows(file.content, file.language)
            )
          )
        )
      );
    }

    /* ───────────────────────────── exercises ───────────────────────────── */

    function ExercisesPane({ demo, t, onFile }) {
      const levels = [
        { n: 1, title: t('exLevel1'), desc: t('exL1Desc'), tests: 8, starter: 'exercises/starter/level1.py', answer: 'exercises/answers/level1.py' },
        { n: 2, title: t('exLevel2'), desc: t('exL2Desc'), tests: 8, starter: 'exercises/starter/level2.py', answer: 'exercises/answers/level2.py' },
        { n: 3, title: t('exLevel3'), desc: t('exL3Desc'), tests: 5, starter: 'exercises/starter/level3.py', answer: 'exercises/answers/level3.py' },
      ];
      const hints = getFile(demo, 'exercises/hints.md');
      const readme = getFile(demo, 'exercises/README.md');
      const command = h('pre', { className: 'p2p-cmd' },
        h('span', { className: 'p2p-cmd-comment' }, t('exerciseRunComment1')), '\n',
        'python exercises/check.py starter --level 1   ',
        h('span', { className: 'p2p-cmd-comment' }, t('exerciseRunComment2')), '\n',
        'python exercises/check.py answers             ',
        h('span', { className: 'p2p-cmd-comment' }, t('exerciseRunComment3'))
      );

      return h('div', null,
        h('p', { className: 'p2p-ex-intro' }, t('exercisesIntro')),
        h('div', { className: 'p2p-ex-grid' },
          levels.map((level) => h('article', { className: 'p2p-ex-card', key: 'level-' + level.n },
            h('div', { className: 'p2p-ex-top' },
              h('span', { className: 'p2p-ex-level' }, 'LEVEL 0' + level.n),
              h('span', { className: 'p2p-ex-tests' }, level.tests + ' ' + t('testsUnit'))
            ),
            h('h3', null, level.title),
            h('p', null, level.desc),
            h('div', { className: 'p2p-ex-actions' },
              h('button', { type: 'button', className: 'p2p-btn small', onClick: () => onFile(level.starter) }, t('openStarter')),
              h('button', { type: 'button', className: 'p2p-link', onClick: () => onFile(level.answer) }, t('seeAnswers'))
            )
          ))
        ),
        command,
        h('details', { className: 'p2p-details' },
          h('summary', null, t('hintsSummary')),
          h('pre', { className: 'p2p-raw' }, hints)
        ),
        h('details', { className: 'p2p-details' },
          h('summary', null, t('readmeSummary')),
          h('pre', { className: 'p2p-raw' }, readme)
        )
      );
    }

    /* ───────────────────────────── validation ───────────────────────────── */

    function ValidationPane({ report, error, validating, t, onRun }) {
      if (!report && validating) {
        return h('div', { className: 'p2p-loading', role: 'status' },
          h('span', { className: 'p2p-spinner', 'aria-hidden': 'true' }),
          h('span', null, t('validationLoading'))
        );
      }
      if (!report && error) {
        return h('div', { className: 'p2p-load-card' },
          h('div', { className: 'p2p-error', role: 'alert' }, t('validationFailedPrefix') + error),
          h('p', null, h('button', { type: 'button', className: 'p2p-btn', onClick: onRun }, t('retry')))
        );
      }
      if (!report) {
        return h('div', { className: 'p2p-load-card' },
          h('p', { className: 'p2p-load-title' }, t('tabValidation')),
          h('p', { className: 'p2p-muted' }, t('statusPending')),
          h('p', null, h('button', { type: 'button', className: 'p2p-btn', onClick: onRun }, t('rerun')))
        );
      }

      const s = report.summary;
      const lc = report.ledger && report.ledger.counts ? report.ledger.counts : null;
      const when = report.checked_at ? new Date(report.checked_at).toLocaleString() : '';
      const okay = report.ok;
      const errorBanner = error
        ? h('div', { className: 'p2p-error', role: 'alert', style: { marginBottom: '12px' } }, t('validationFailedPrefix') + error)
        : null;

      return h('div', null,
        errorBanner,
        h('div', { className: 'p2p-val-top' },
          h('div', { className: 'p2p-val-score' + (okay ? '' : ' fail') },
            h('span', { className: 'p2p-val-big' }, String(s.passed)),
            h('span', { className: 'p2p-val-of' }, '/ ' + s.total + ' ' + t('checksPassed'))
          ),
          h('span', { className: 'p2p-verdict ' + (okay ? 'ok' : 'fail') }, (okay ? '✓ ' : '✕ ') + (okay ? t('statusPassed') : t('statusFailed'))),
          h('div', { className: 'p2p-val-actions' },
            h('button', { type: 'button', className: 'p2p-btn primary', onClick: onRun, disabled: validating },
              validating ? h('span', { className: 'p2p-spinner', 'aria-hidden': 'true' }) : null,
              validating ? t('rerunning') : t('rerun')
            )
          )
        ),
        h('div', { className: 'p2p-val-meta' },
          h('span', null, t('valCheckedAt') + ': ' + when),
          h('span', null, t('valDuration') + ': ' + report.duration_ms + ' ms'),
          h('span', null, t('valErrors') + ': ' + s.errors),
          h('span', null, t('valWarnings') + ': ' + s.warnings),
          lc ? h('span', null, 'EXPLICIT ' + lc.EXPLICIT + ' · DERIVED ' + lc.DERIVED + ' · ASSUMPTION ' + lc.ASSUMPTION + ' · OPEN ' + lc.OPEN) : null
        ),
        h('ul', { className: 'p2p-checks' },
          report.checks.map((check) => {
            const cls = check.passed ? 'pass' : (check.severity === 'error' ? 'fail' : 'warn');
            const mark = check.passed ? '✓' : (check.severity === 'error' ? '✕' : '!');
            return h('li', { className: 'p2p-check ' + cls, key: check.id },
              h('span', { className: 'p2p-check-mark', 'aria-hidden': 'true' }, mark),
              h('div', null,
                h('div', { className: 'p2p-check-title' }, check.title),
                h('div', { className: 'p2p-check-detail' }, check.detail)
              )
            );
          })
        ),
        h('p', { className: 'p2p-val-footer' }, t('valFooter'))
      );
    }

    /* ───────────────────────────── intake ───────────────────────────── */

    function IntakePane({ t, onDemo }) {
      const [text, setText] = useState('');
      const [file, setFile] = useState(null);
      const [fileError, setFileError] = useState('');
      const [stack, setStack] = useState(t('stackDefault'));
      const [minutes, setMinutes] = useState('60');
      const [focus, setFocus] = useState('');
      const [busy, setBusy] = useState(false);
      const [error, setError] = useState('');
      const [result, setResult] = useState(null);
      const [copied, setCopied] = useState(false);
      const [copyFailed, setCopyFailed] = useState(false);
      const fileInput = useRef(null);

      useEffect(() => {
        if (!copied) return undefined;
        const timer = setTimeout(() => setCopied(false), 1700);
        return () => clearTimeout(timer);
      }, [copied]);

      // Keep the default stack label localized until the user changes it.
      const stackChanged = useRef(false);
      useEffect(() => {
        if (!stackChanged.current) setStack(t('stackDefault'));
      }, [t]);

      // Any edit to the form makes a previously created brief stale: never leave
      // an old copyable prompt beside fields that no longer produced it.
      useEffect(() => {
        setResult(null);
        setCopied(false);
        setCopyFailed(false);
      }, [text, file, stack, minutes, focus]);

      const clearFile = () => {
        setFile(null);
        if (fileInput.current) fileInput.current.value = '';
      };

      const onFileChange = async (event) => {
        const f = event.target.files && event.target.files[0];
        event.target.value = '';
        if (!f) return;
        setFileError('');
        setError('');
        const name = f.name || '';
        const suffix = (name.match(/\.[^.]+$/) || [''])[0].toLowerCase();
        if (!['.pdf', '.md', '.markdown', '.txt'].includes(suffix)) {
          setFileError(t('intakeFileType'));
          return;
        }
        if (f.size > 8 * 1024 * 1024) {
          setFileError(t('intakeFileTooLarge'));
          return;
        }
        try {
          if (suffix === '.pdf') {
            const dataUrl = await readFileAsDataUrl(f);
            setFile({ name, kind: 'pdf', base64: dataUrl.split(',')[1] });
            setText('');
          } else {
            const content = await f.text();
            setFile(null);
            setText(content);
          }
        } catch (err) {
          setFileError(t('intakeFileFailed') + (err.message || String(err)));
        }
      };

      const submit = async () => {
        if (busy) return;
        setError('');
        setResult(null);
        setCopied(false);
        setCopyFailed(false);
        const trimmed = text.trim();
        if (!file && trimmed.length < 200) {
          setError(t('intakeTooShort'));
          return;
        }
        setBusy(true);
        try {
          const payload = {
            text: file ? '' : trimmed,
            stack,
            minutes: Number(minutes),
            focus: focus.trim(),
          };
          if (file) {
            payload.file_name = file.name;
            payload.file_base64 = file.base64;
          }
          const data = await api('/intake', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (data.mode === 'demo') {
            onDemo();
          } else {
            setResult(data);
            setCopied(false);
          }
        } catch (err) {
          setError(err.message || String(err));
        } finally {
          setBusy(false);
        }
      };

      const copy = async () => {
        if (!result) return;
        const ok = await copyToClipboard(result.prompt);
        if (ok) { setCopied(true); setCopyFailed(false); }
        else { setCopied(false); setCopyFailed(true); }
      };

      const fileLabel = file
        ? t('intakeAttached') + ': ' + file.name
        : t('intakeFileNameDefault');

      return h('div', { className: 'p2p-intake' },
        h('h2', null, t('intakeTitle')),
        h('p', { className: 'p2p-lede' }, t('intakeLede')),
        h('label', { className: 'p2p-field' }, t('intakeBodyLabel'),
          h('textarea', {
            value: text,
            onChange: (event) => setText(event.target.value),
            placeholder: t('intakePlaceholder'),
            'aria-label': t('intakeBodyLabel'),
          })
        ),
        h('div', { className: 'p2p-intake-row' },
          h('input', { ref: fileInput, type: 'file', accept: '.pdf,.md,.markdown,.txt', style: { display: 'none' }, onChange: onFileChange }),
          h('button', { type: 'button', className: 'p2p-btn small', onClick: () => fileInput.current && fileInput.current.click() }, t('intakeUpload')),
          file
            ? h('span', { className: 'p2p-file-chip' },
              h('span', { className: 'p2p-file-chip-name' }, fileLabel),
              h('button', { type: 'button', className: 'p2p-link', onClick: clearFile }, t('intakeRemove'))
            )
            : h('span', { className: 'p2p-muted', style: { fontSize: '11.5px' } }, fileLabel)
        ),
        fileError ? h('div', { className: 'p2p-error', role: 'alert' }, fileError) : null,
        h('div', { className: 'p2p-intake-grid' },
          h('label', { className: 'p2p-field' }, t('intakeStack'),
            h('select', { value: stack, onChange: (event) => { stackChanged.current = true; setStack(event.target.value); } },
              h('option', { value: t('stackDefault') }, t('stackDefault')),
              h('option', { value: t('stackStdlib') }, t('stackStdlib')),
              h('option', { value: t('stackJs') }, t('stackJs')),
              h('option', { value: t('stackOther') }, t('stackOther'))
            )
          ),
          h('label', { className: 'p2p-field' }, t('intakeMinutes'),
            h('select', { value: minutes, onChange: (event) => setMinutes(event.target.value) },
              h('option', { value: '45' }, '45 ' + t('minuteUnit')),
              h('option', { value: '60' }, '60 ' + t('minuteUnit')),
              h('option', { value: '90' }, '90 ' + t('minuteUnit'))
            )
          )
        ),
        h('label', { className: 'p2p-field' }, t('intakeFocus'),
          h('span', { className: 'p2p-field-optional' }, '(' + t('intakeOptional') + ')'),
          h('input', { value: focus, onChange: (event) => setFocus(event.target.value), placeholder: t('intakeFocusPlaceholder'), maxLength: 300 })
        ),
        error ? h('div', { className: 'p2p-error', role: 'alert' }, error) : null,
        h('div', { className: 'p2p-intake-actions' },
          h('button', { type: 'button', className: 'p2p-btn primary', onClick: submit, disabled: busy },
            busy ? h('span', { className: 'p2p-spinner', 'aria-hidden': 'true' }) : null,
            busy ? t('intakeSubmitting') : t('intakeSubmit')
          ),
          h('span', { className: 'p2p-intake-note' }, t('localOnly'))
        ),
        result ? h('div', { className: 'p2p-handoff', 'aria-live': 'polite' },
          h('div', { className: 'p2p-handoff-top' },
            h('div', null,
              h('span', { className: 'p2p-kicker' }, t('handoffKicker')),
              h('h3', null, t('handoffTitle'))
            ),
            h('span', { className: 'p2p-task-id' }, result.id)
          ),
          h('p', { className: 'p2p-handoff-desc' }, t('handoffDesc')),
          h('p', { className: 'p2p-muted', style: { fontSize: '12px', margin: '8px 0 0' } },
            result.chars + ' ' + t('handoffChars') + ' · ' + result.source_label
          ),
          h('p', { className: 'p2p-handoff-desc', style: { marginTop: '4px' } },
            h('strong', null, t('handoffFiles') + ': '),
            'source.md, request.md, prompt.txt, meta.json'
          ),
          h('pre', { className: 'p2p-prompt' }, result.prompt),
          h('div', { className: 'p2p-handoff-actions' },
            h('button', { type: 'button', className: 'p2p-btn primary', onClick: copy }, copied ? t('handoffCopied') : t('handoffCopy')),
            h('span', { className: 'p2p-task-path' }, t('handoffTaskFolder') + ': ' + result.run_dir)
          ),
          copyFailed ? h('p', { className: 'p2p-copy-error', role: 'alert', style: { margin: '8px 0 0' } }, t('copyFailed')) : null
        ) : null
      );
    }

    /* ───────────────────────────── main page ───────────────────────────── */

    function MainPage(props) {
      const t = typeof props.t === 'function' ? props.t : fallbackT();
      const [demo, setDemo] = useState(null);
      const [report, setReport] = useState(null);
      const [bootError, setBootError] = useState('');
      const [bootBusy, setBootBusy] = useState(true);
      const [tab, setTab] = useState('overview');
      const [activeFile, setActiveFile] = useState('src/attention.py');
      const [validating, setValidating] = useState(false);
      const [validationError, setValidationError] = useState('');
      const autoValidation = useRef(false);
      const validatingRef = useRef(false);
      const pageRef = useRef(null);

      const loadBootstrap = useCallback(async () => {
        setBootBusy(true);
        setBootError('');
        try {
          const data = await api('/bootstrap');
          setDemo(data.demo);
          if (data.validation) setReport(data.validation);
        } catch (err) {
          setBootError(err.message || String(err));
        } finally {
          setBootBusy(false);
        }
      }, []);

      useEffect(() => { loadBootstrap(); }, [loadBootstrap]);

      const runValidation = useCallback(async () => {
        if (validatingRef.current) return;
        validatingRef.current = true;
        setValidating(true);
        setValidationError('');
        // Never show an old green report while a fresh run is in flight or after it fails.
        setReport(null);
        try {
          const data = await api('/validate', { method: 'POST', body: '{}' });
          setReport(data);
        } catch (err) {
          setValidationError(err.message || String(err));
        } finally {
          validatingRef.current = false;
          setValidating(false);
        }
      }, []);

      useEffect(() => {
        if (demo && !report && !validationError && !validating && !autoValidation.current) {
          autoValidation.current = true;
          runValidation();
        }
      }, [demo, report, validationError, validating, runValidation]);

      const openFile = useCallback((path) => {
        setActiveFile(path);
        setTab('code');
        window.requestAnimationFrame(() => {
          if (pageRef.current) pageRef.current.scrollIntoView({ block: 'start', behavior: 'smooth' });
        });
      }, []);

      const changeTab = useCallback((next) => {
        setTab(next);
      }, []);

      const onTabKeyDown = (event) => {
        const ids = ['overview', 'ledger', 'code', 'exercises', 'validation', 'intake'];
        const current = ids.indexOf(tab);
        let next = null;
        if (event.key === 'ArrowRight') next = ids[(current + 1) % ids.length];
        else if (event.key === 'ArrowLeft') next = ids[(current - 1 + ids.length) % ids.length];
        else if (event.key === 'Home') next = ids[0];
        else if (event.key === 'End') next = ids[ids.length - 1];
        if (!next) return;
        event.preventDefault();
        setTab(next);
        const target = document.getElementById('p2p-tab-' + next);
        if (target) target.focus();
      };

      if (bootBusy && !demo) {
        return h('div', { className: 'p2p-root', ref: pageRef },
          h('style', null, CSS),
          h('div', { className: 'p2p-page' },
            h('div', { className: 'p2p-loading', role: 'status' },
              h('span', { className: 'p2p-spinner', 'aria-hidden': 'true' }),
              h('span', null, t('loading'))
            )
          )
        );
      }

      if (bootError && !demo) {
        return h('div', { className: 'p2p-root', ref: pageRef },
          h('style', null, CSS),
          h('div', { className: 'p2p-page' },
            h('div', { className: 'p2p-load-card' },
              h('h2', { style: { margin: '0 0 10px', fontSize: '21px' } }, 'Paper2Practice'),
              h('div', { className: 'p2p-error', role: 'alert' }, t('loadFailed') + bootError),
              h('p', null, h('button', { type: 'button', className: 'p2p-btn', onClick: loadBootstrap }, t('retry')))
            )
          )
        );
      }

      if (!demo) return null;

      const statusClass = validationError ? 'fail' : validating ? 'running' : report ? (report.ok ? 'ok' : 'fail') : '';
      let statusText = t('statusPending');
      if (validating) statusText = t('statusRunning');
      else if (validationError) statusText = t('statusError');
      else if (report) {
        statusText = report.ok
          ? '✓ ' + report.summary.passed + '/' + report.summary.total + ' ' + t('checksPassed')
          : '✕ ' + report.summary.passed + '/' + report.summary.total + ' ' + t('checksPassed');
      }

      const tabs = [
        { id: 'overview', label: t('tabOverview') },
        { id: 'ledger', label: t('tabLedger'), count: demo.ledger.rows.length },
        { id: 'code', label: t('tabCode') },
        { id: 'exercises', label: t('tabExercises') },
        { id: 'validation', label: t('tabValidation'), state: validating ? '…' : validationError ? '!' : report ? (report.ok ? '✓' : '!') : '' },
        { id: 'intake', label: t('tabIntake') },
      ];

      const tabsBar = h('div', { className: 'p2p-tabbar', role: 'tablist', 'aria-label': 'Paper2Practice' },
        tabs.map((tabDef) => h('button', {
          type: 'button', key: tabDef.id, role: 'tab',
          id: 'p2p-tab-' + tabDef.id,
          'aria-selected': tab === tabDef.id ? 'true' : 'false',
          'aria-controls': 'p2p-panel-' + tabDef.id,
          tabIndex: tab === tabDef.id ? 0 : -1,
          className: 'p2p-tab',
          onClick: () => setTab(tabDef.id),
          onKeyDown: onTabKeyDown,
        },
        tabDef.label,
        tabDef.count !== undefined ? h('span', { className: 'p2p-tab-count' }, String(tabDef.count)) : null,
        tabDef.state ? h('span', {
          className: 'p2p-tab-state ' + (report && report.ok ? 'ok' : report ? 'fail' : ''),
          'aria-hidden': 'true',
        }, tabDef.state) : null
        ))
      );

      const pane = (id, content) => h('div', {
        id: 'p2p-panel-' + id,
        role: 'tabpanel',
        'aria-labelledby': 'p2p-tab-' + id,
        className: 'p2p-panel',
        hidden: tab !== id,
      }, content);

      return h('div', { className: 'p2p-root', ref: pageRef, 'data-p2p-root': 'true' },
        h('style', null, CSS),
        h('div', { className: 'p2p-page' },
          h('header', { className: 'p2p-header' },
            h('div', { className: 'p2p-header-copy' },
              h('p', { className: 'p2p-eyebrow' }, t('eyebrow')),
              h('h1', { className: 'p2p-hero-title' },
                t('heroTitleA'),
                h('span', { className: 'p2p-hero-mark' }, t('heroTitleB')),
                t('heroTitleC')
              ),
              h('p', { className: 'p2p-lede' }, t('heroLede'))
            ),
            h('div', { className: 'p2p-header-side' },
              h('button', {
                type: 'button', className: 'p2p-status-pill ' + statusClass,
                onClick: () => setTab('validation'),
                'aria-label': statusText,
              }, h('span', { 'aria-live': 'polite' }, statusText)),
              h('span', { className: 'p2p-local-note' }, t('localOnly'))
            )
          ),
          tabsBar,
          pane('overview', h(OverviewPane, {
            demo, t,
            onTab: setTab,
            onFile: openFile,
          })),
          pane('ledger', h(LedgerPane, { demo, t })),
          pane('code', h(CodePane, { demo, t, activeFile, setActiveFile })),
          pane('exercises', h(ExercisesPane, { demo, t, onFile: openFile })),
          pane('validation', h(ValidationPane, {
            report, error: validationError, validating, t, onRun: runValidation,
          })),
          pane('intake', h(IntakePane, { t, onDemo: () => setTab('overview') }))
        )
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, { zh: ZH, en: EN }),
          'paper2practice: client locale'
        );
        const boundT = ctx.locale.bind(NS);
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 20,
          label: () => boundT('panelLabel'),
          locale: NS,
        }, PanelIcon));

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, MainPage));
      },
    };
  },
});
