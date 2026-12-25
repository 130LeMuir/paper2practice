/* Paper2Practice prototype v0.1 — tiny vanilla SPA, no external deps. */
'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const state = {
  demo: null,
  report: null,
  validationPromise: null,
  validationError: null,
  tab: 'overview',
  file: 'src/attention.py',
  upload: null,
  busy: false,
};

const STATUS_INTRO = {
  EXPLICIT: '原文明确',
  DERIVED: '由原文推得',
  ASSUMPTION: '原文缺失，实现者选定',
  OPEN: '多种解释，待确认',
};

const DEFAULT_PLACEHOLDER =
  '把讲解文献的正文粘在这里……\n\n例如一篇讲清某个算法或公式的论文、教程、讲义。\n不必很长，选一个你想真正做懂的内核。';

let toastTimer = null;

/* ───────────────────────────── small utilities ───────────────────────────── */

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function toast(message) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

async function copyText(text, message) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast(message || '已复制');
    return true;
  } catch (err) {
    toast('复制失败，请手动选择文本复制');
    return false;
  }
}

function fmtBytes(n) {
  if (n < 1024) return `${n} B`;
  return `${(n / 1024).toFixed(1)} KB`;
}

/* ───────────────────────────── markdown (small, local) ───────────────────────────── */

function mdInline(src) {
  let text = esc(src);
  const codes = [];
  text = text.replace(/`([^`]+)`/g, (_, code) => {
    codes.push(`<code>${code}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });

  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    if (/^https?:\/\//i.test(url)) {
      return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    }
    // Relative links in the kit point at files shown in the UI tabs.
    return `<span class="md-ref">${label}</span>`;
  });

  text = text.replace(/\u0000(\d+)\u0000/g, (_, idx) => codes[Number(idx)]);
  return text;
}

function splitTableRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
}

function isTableSeparator(line) {
  return line.includes('|') && /^[\s|:\-]+$/.test(line) && line.includes('-');
}

function mdToHtml(markdown) {
  const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let i = 0;

  const isSpecial = (line) => {
    const t = line.trim();
    return t === '' || /^#{1,6}\s/.test(line) || /^```/.test(t) ||
      /^>\s?/.test(line) || /^\s*([-*+]|\d+[.)])\s+/.test(line) || t.startsWith('|');
  };

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === '') { i += 1; continue; }

    // fenced code
    if (/^\s*```/.test(line)) {
      i += 1;
      const buf = [];
      while (i < lines.length && !/^\s*```/.test(lines[i])) { buf.push(lines[i]); i += 1; }
      i += 1;
      out.push(`<pre class="md-code"><code>${esc(buf.join('\n'))}</code></pre>`);
      continue;
    }

    // heading
    let m = line.match(/^(#{1,6})\s+(.*)$/);
    if (m) {
      const level = Math.min(m[1].length, 4);
      out.push(`<h${level}>${mdInline(m[2])}</h${level}>`);
      i += 1;
      continue;
    }

    // horizontal rule
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { out.push('<hr>'); i += 1; continue; }

    // blockquote
    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        buf.push(mdInline(lines[i].replace(/^>\s?/, '')));
        i += 1;
      }
      out.push(`<blockquote><p>${buf.join('<br>')}</p></blockquote>`);
      continue;
    }

    // table
    if (line.trim().startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const header = splitTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      out.push(
        '<div class="md-table-wrap"><table><thead><tr>' +
        header.map((h) => `<th>${mdInline(h)}</th>`).join('') +
        '</tr></thead><tbody>' +
        rows.map((r) => '<tr>' + r.map((c) => `<td>${mdInline(c)}</td>`).join('') + '</tr>').join('') +
        '</tbody></table></div>'
      );
      continue;
    }

    // list
    const ul = line.match(/^\s*[-*+]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (ul || ol) {
      const ordered = Boolean(ol);
      const startNumber = ordered ? Number((line.match(/^\s*(\d+)/) || ['1', '1'])[1]) : 1;
      const items = [];
      const re = ordered ? /^\s*\d+[.)]\s+(.*)$/ : /^\s*[-*+]\s+(.*)$/;
      while (i < lines.length) {
        const match = lines[i].match(re);
        if (!match) break;
        let content = match[1];
        i += 1;
        // absorb simple continuation lines that are not another block
        while (i < lines.length && lines[i].trim() !== '' && !isSpecial(lines[i])) {
          content += ' ' + lines[i].trim();
          i += 1;
        }
        items.push(`<li>${mdInline(content)}</li>`);
        if (i < lines.length && lines[i].trim() === '' && i + 1 < lines.length && re.test(lines[i + 1])) i += 1;
      }
      const startAttr = ordered && startNumber !== 1 ? ` start="${startNumber}"` : '';
      out.push(`<${ordered ? 'ol' : 'ul'}${startAttr}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`);
      continue;
    }

    // paragraph: absorb until blank or a new special block
    const buf = [line.trim()];
    i += 1;
    while (i < lines.length && lines[i].trim() !== '' && !isSpecial(lines[i])) {
      buf.push(lines[i].trim());
      i += 1;
    }
    out.push(`<p>${mdInline(buf.join(' '))}</p>`);
  }

  return out.join('\n');
}

/* ───────────────────────────── code rendering ───────────────────────────── */

const PY_KEYWORDS = new Set([
  'def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or',
  'import', 'from', 'as', 'with', 'raise', 'try', 'except', 'finally', 'pass', 'lambda',
  'True', 'False', 'None', 'is', 'assert', 'yield', 'async', 'await', 'break', 'continue',
]);

function highlightPythonLine(line) {
  const token = /("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(#.*)|\b([A-Za-z_][A-Za-z0-9_]*)\b|(\b\d+(?:\.\d+)?\b)/g;
  let out = '';
  let last = 0;
  let m;
  while ((m = token.exec(line))) {
    out += esc(line.slice(last, m.index));
    if (m[1]) out += `<span class="tok-str">${esc(m[1])}</span>`;
    else if (m[2]) out += `<span class="tok-com">${esc(m[2])}</span>`;
    else if (m[3]) {
      out += PY_KEYWORDS.has(m[3])
        ? `<span class="tok-kw">${esc(m[3])}</span>`
        : esc(m[3]);
    } else if (m[4]) out += `<span class="tok-num">${esc(m[4])}</span>`;
    last = token.lastIndex;
  }
  out += esc(line.slice(last));
  return out;
}

function renderCodeRows(content, language) {
  const lines = String(content).replace(/\n$/, '').split('\n');
  let inTriple = null;
  const rows = lines.map((line, index) => {
    let html;
    if (language === 'python') {
      if (inTriple) {
        html = `<span class="tok-str">${esc(line)}</span>`;
        if (line.includes(inTriple)) inTriple = null;
      } else {
        const trimmed = line.trimStart();
        if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
          const delim = trimmed.slice(0, 3);
          html = `<span class="tok-str">${esc(line)}</span>`;
          if (!trimmed.slice(3).includes(delim)) inTriple = delim;
        } else {
          html = highlightPythonLine(line);
        }
      }
    } else {
      html = esc(line);
    }
    return `<tr><td class="ln">${index + 1}</td><td class="code">${html || ' '}</td></tr>`;
  }).join('');
  return `<table class="code-table"><tbody>${rows}</tbody></table>`;
}

/* ───────────────────────────── demo data ───────────────────────────── */

async function getDemo() {
  if (state.demo) return state.demo;
  const res = await fetch('/api/demo');
  if (!res.ok) throw new Error(`读取示例失败（${res.status}）`);
  state.demo = await res.json();
  return state.demo;
}

function getFile(path) {
  if (!state.demo) return '';
  const file = state.demo.files.find((f) => f.path === path);
  return file ? file.content : '';
}

async function openKit(scroll = true) {
  try {
    const demo = await getDemo();
    const kit = $('#kit');
    if (!state.kitRendered) {
      kit.hidden = false;
      $('#handoff').hidden = true;
      renderKitHead(demo);
      state.kitRendered = true;
      switchTab(state.tab || 'overview');
    } else {
      kit.hidden = false;
      $('#handoff').hidden = true;
    }
    // The demo kit is validated lazily; keep its badge honest in the meantime.
    if (!state.report && !state.validationPromise) {
      ensureValidation().catch(() => {});
    } else {
      updateValidationIndicators();
    }
    if (scroll) {
      window.requestAnimationFrame(() => {
        $('#kit').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  } catch (err) {
    showFormError(`打不开示例：${err.message || err}`);
  }
}

function renderKitHead(demo) {
  $('#kitTitle').textContent = demo.english_title || demo.title;
  $('#kitSub').textContent = `${demo.title} · ${demo.tagline}`;
  $('#kitBadges').innerHTML = [
    `<span class="badge" id="kitVerifyBadge">校验中…</span>`,
    `<span class="badge">Python · numpy</span>`,
    `<span class="badge">45–90 min</span>`,
    `<span class="badge accent">${demo.stats.levels} 级练习</span>`,
  ].join('');
  $('#kitMeta').innerHTML = `
    <div class="meta-item"><small>来源</small><strong>原创演示讲义 · §1–§7</strong></div>
    <div class="meta-item"><small>可计算内核</small><strong>单头 scaled dot-product attention</strong></div>
    <div class="meta-item"><small>参考实现</small><strong>${demo.stats.src_lines} 行 Python · numpy</strong></div>
    <div class="meta-item"><small>主张账本</small><strong>${demo.stats.ledger_total} 条 · ${demo.ledger.counts.ASSUMPTION || 0} 条假设 · ${demo.ledger.counts.OPEN || 0} 条待确认</strong></div>
  `;
  $('#tabLedgerCount').textContent = String(demo.ledger.rows.length);
  updateValidationIndicators();
}

/* ───────────────────────────── tabs ───────────────────────────── */

function switchTab(name) {
  const valid = ['overview', 'ledger', 'code', 'exercises', 'validation'];
  if (!valid.includes(name)) name = 'overview';
  state.tab = name;
  $$('.tab').forEach((tab) => {
    const active = tab.dataset.tab === name;
    tab.setAttribute('aria-selected', active ? 'true' : 'false');
    tab.tabIndex = active ? 0 : -1;
  });
  $$('.tab-panel').forEach((panel) => { panel.hidden = panel.id !== `panel-${name}`; });
  if (!state.demo) return;
  const panel = $(`#panel-${name}`);
  if (name === 'overview') renderOverview(panel);
  else if (name === 'ledger') renderLedger(panel);
  else if (name === 'code') renderCode(panel);
  else if (name === 'exercises') renderExercises(panel);
  else if (name === 'validation') {
    renderValidation(panel);
    if (!state.report && state.validationError == null) ensureValidation().catch(() => {});
  }
}

function renderOverview(panel) {
  const demo = state.demo;
  panel.innerHTML = `
    <div class="doc-header">
      <span class="file-pill">spec.md</span>
      <span>由「范围闸门」产出 · 写代码之前的契约</span>
    </div>
    <div class="prose">${mdToHtml(getFile('spec.md'))}</div>
    <details class="source-box">
      <summary>查看原始讲义（演示用原创文本，不是真实论文）</summary>
      <div class="prose">${mdToHtml(demo.article)}</div>
    </details>
  `;
}

function renderLedger(panel) {
  const demo = state.demo;
  const rows = demo.ledger.rows;
  const counts = demo.ledger.counts;
  const cards = ['EXPLICIT', 'DERIVED', 'ASSUMPTION', 'OPEN'].map((status) => `
    <div class="status-card" data-status="${status}">
      <div class="count">${counts[status] || 0}</div>
      <div class="label">${status}</div>
      <div class="desc">${STATUS_INTRO[status]}</div>
    </div>`).join('');

  const tableRows = rows.map((r) => `
    <tr>
      <td class="id">${esc(r.id)}</td>
      <td class="claim">${mdInline(r.claim)}</td>
      <td class="source">${mdInline(r.source)}</td>
      <td class="landing">${mdInline(r.landing)}</td>
      <td><span class="status-chip ${esc(r.status)}">${esc(r.status)}</span></td>
      <td class="notes">${mdInline(r.notes)}</td>
    </tr>`).join('');

  panel.innerHTML = `
    <div class="ledger-summary">${cards}</div>
    <div class="ledger-table-wrap">
      <table class="ledger">
        <thead><tr>
          <th>ID</th><th>文献说法（短引文）</th><th>出处</th><th>落地为</th><th>状态</th><th>影响 / 备注</th>
        </tr></thead>
        <tbody>${tableRows || '<tr><td colspan="6">账本为空</td></tr>'}</tbody>
      </table>
    </div>
    <p class="ledger-note">读法：EXPLICIT 能在原文与代码之间来回指；ASSUMPTION 是原文没写、必须由实现者作出的选择；OPEN 是连默认写法都可能引发争议的地方。账本不是装饰——它是这份实践包最该被审阅的部分。</p>
  `;
}

function renderCode(panel) {
  const demo = state.demo;
  if (!getFile(state.file)) {
    const fallback = demo.files.find((f) => f.path.startsWith('src/')) || demo.files[0];
    state.file = fallback ? fallback.path : 'README.md';
  }

  const groupOrder = ['root', 'src', 'tests', 'examples', 'exercises'];
  const groupNames = { root: '根目录', src: 'src', tests: 'tests', examples: 'examples', exercises: 'exercises' };
  const groups = new Map(groupOrder.map((g) => [g, []]));
  for (const f of demo.files) {
    const g = f.path.includes('/') ? f.path.split('/')[0] : 'root';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(f);
  }
  let fileList = '';
  for (const [g, arr] of groups) {
    if (!arr.length) continue;
    fileList += `<div class="file-group-label">${groupNames[g] || esc(g)}</div>`;
    for (const f of arr) {
      const name = g === 'root' ? f.path : f.path.slice(g.length + 1);
      fileList += `<button type="button" class="file-btn${f.path === state.file ? ' active' : ''}" data-file="${esc(f.path)}">
        <span class="f-name">${esc(name)}</span><span class="f-lines">${f.lines}</span>
      </button>`;
    }
  }

  panel.innerHTML = `
    <div class="code-layout">
      <aside class="file-side" id="fileSide" aria-label="实践包文件">${fileList}</aside>
      <div class="code-main">
        <div class="code-head">
          <div class="code-path" id="codePath"></div>
          <div class="code-actions">
            <span class="muted" id="codeMeta"></span>
            <button type="button" class="btn-small" id="copyCodeBtn">复制这个文件</button>
          </div>
        </div>
        <div id="codeViewer"></div>
      </div>
    </div>
  `;

  $('#fileSide').addEventListener('click', (event) => {
    const btn = event.target.closest('.file-btn');
    if (btn) selectCodeFile(btn.dataset.file);
  });
  $('#copyCodeBtn').addEventListener('click', () => {
    copyText(getFile(state.file) || '', `已复制 ${state.file}`);
  });
  selectCodeFile(state.file);
}

function selectCodeFile(path) {
  const demo = state.demo;
  const file = demo.files.find((f) => f.path === path);
  if (!file) return;
  state.file = path;
  $$('.file-btn', $('#panel-code')).forEach((btn) => btn.classList.toggle('active', btn.dataset.file === path));
  const basename = path.split('/').pop();
  $('#codePath').innerHTML = `<span class="file-pill">${esc(basename)}</span><span>${esc(path)}</span>`;
  $('#codeMeta').textContent = `${file.lines} 行 · ${fmtBytes(file.bytes)}`;
  $('#codeViewer').innerHTML = `<div class="code-scroll">${renderCodeRows(file.content, file.language)}</div>`;
}

function renderExercises(panel) {
  const levels = [
    {
      k: 'L1', title: '补全',
      desc: '填上被挖掉的 3 处关键代码：数值稳定的逐行 softmax、缩放、调用 softmax。结构、测试和其它代码都替你留着。',
      meta: '8 项测试 · starter/level1.py',
      file: 'exercises/starter/level1.py',
    },
    {
      k: 'L2', title: '从零',
      desc: '只看 spec，从头写出 softmax_rows 与 scaled_dot_product_attention。真正检验你是否能把公式翻译成代码。',
      meta: '8 项测试 · starter/level2.py',
      file: 'exercises/starter/level2.py',
    },
    {
      k: 'L3', title: '迁移',
      desc: '给注意力加 allowed 布尔掩码：不可见位置的权重恰好为 0；整行全被遮住时要抛 ValueError。',
      meta: '5 项测试 · starter/level3.py',
      file: 'exercises/starter/level3.py',
    },
  ];

  const cards = levels.map((l) => `
    <article class="exercise-card">
      <span class="level">LEVEL ${l.k.slice(1).padStart(2, '0')}</span>
      <h3>${l.title}</h3>
      <p>${esc(l.desc)}</p>
      <span class="ex-meta">${esc(l.meta)}</span>
      <button type="button" class="ex-open" data-open-file="${esc(l.file)}">打开起点 →</button>
    </article>`).join('');

  panel.innerHTML = `
    <div class="exercise-grid">${cards}</div>
    <pre class="exercise-cmd"><span class="c-comment"># 在实践包根目录运行</span>
python exercises/check.py starter --level 1   <span class="c-comment"># 起点：应当失败</span>
python exercises/check.py answers             <span class="c-comment"># 对答案：21 项全过</span></pre>
    <details class="hints-details">
      <summary>练习说明：L3 的额外约定与文件清单（点开）</summary>
      <div class="prose">${mdToHtml(getFile('exercises/README.md'))}</div>
    </details>
    <details class="hints-details">
      <summary>卡住了？展开分级提示（先只读第一条）</summary>
      <div class="prose">${mdToHtml(getFile('exercises/hints.md'))}</div>
    </details>
  `;

  panel.querySelectorAll('[data-open-file]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const path = btn.dataset.openFile;
      switchTab('code');
      selectCodeFile(path);
    });
  });
}

/* ───────────────────────────── validation ───────────────────────────── */

function ensureValidation(force = false) {
  if (!force && state.report) return Promise.resolve(state.report);
  if (!force && state.validationPromise) return state.validationPromise;
  if (force) {
    state.report = null;
    state.validationError = null;
    state.validationPromise = null;
    updateValidationIndicators();
    if (state.tab === 'validation' && state.demo) renderValidation($('#panel-validation'));
  }

  state.validationError = null;
  updateValidationIndicators('running');
  const url = '/api/validate' + (force ? '?fresh=1' : '');
  const promise = fetch(url)
    .then(async (res) => {
      let data;
      try { data = await res.json(); } catch (e) { throw new Error(`校验返回异常（${res.status}）`); }
      if (!res.ok) throw new Error(data.error || `校验失败（${res.status}）`);
      return data;
    })
    .then((report) => {
      state.report = report;
      state.validationPromise = null;
      updateValidationIndicators();
      if (state.tab === 'validation') renderValidation($('#panel-validation'));
      return report;
    })
    .catch((err) => {
      state.validationPromise = null;
      state.validationError = err.message || String(err);
      updateValidationIndicators();
      if (state.tab === 'validation') renderValidation($('#panel-validation'));
      throw err;
    });

  state.validationPromise = promise;
  return promise;
}

function updateValidationIndicators(mode) {
  const tabStatus = $('#tabValidationStatus');
  const badge = $('#kitVerifyBadge');
  if (!tabStatus || !badge) return;
  if (mode === 'running' || (state.validationPromise && !state.report)) {
    tabStatus.textContent = '…';
    tabStatus.className = 'tab-status';
    badge.className = 'badge';
    badge.textContent = '校验中…';
    return;
  }
  if (state.validationError) {
    tabStatus.textContent = '!';
    tabStatus.className = 'tab-status fail';
    badge.className = 'badge fail';
    badge.textContent = '校验失败';
    return;
  }
  if (!state.report) {
    tabStatus.textContent = '';
    tabStatus.className = 'tab-status';
    badge.className = 'badge';
    badge.textContent = '待校验';
    return;
  }
  const r = state.report;
  tabStatus.textContent = r.ok ? '✓' : '!';
  tabStatus.className = 'tab-status ' + (r.ok ? 'ok' : 'fail');
  badge.className = 'badge ' + (r.ok ? 'ok' : 'fail');
  badge.textContent = r.ok ? `✓ ${r.summary.passed}/${r.summary.total} 项校验通过` : `✕ ${r.summary.errors} 项校验未通过`;
}

function renderValidation(panel) {
  if (state.validationError) {
    panel.innerHTML = `<div class="form-error" role="alert">校验出错：${esc(state.validationError)}</div>
      <p style="margin-top:16px"><button type="button" class="btn-small" id="retryValidationBtn">重试校验</button></p>`;
    const retry = $('#retryValidationBtn');
    if (retry) retry.addEventListener('click', () => { ensureValidation(true).catch(() => {}); });
    return;
  }
  if (!state.report) {
    panel.innerHTML = `<div class="loading"><span class="spinner"></span>正在真实运行参考测试、示例与练习校验……</div>`;
    return;
  }

  const r = state.report;
  const s = r.summary;
  const localTime = new Date(r.checked_at).toLocaleString('zh-CN', { hour12: false });
  const checks = r.checks.map((c) => {
    const cls = c.passed ? 'pass' : (c.severity === 'error' ? 'fail' : 'warn');
    const mark = c.passed ? '✓' : (c.severity === 'error' ? '✕' : '!');
    const word = c.passed ? '通过' : (c.severity === 'error' ? '未通过' : '提醒');
    return `<li class="check ${cls}" aria-label="${word}">
      <span class="mark" aria-hidden="true">${mark}</span>
      <div><div class="check-title">${esc(c.title)}</div><div class="check-detail">${esc(c.detail)}</div></div>
    </li>`;
  }).join('');

  const lc = r.ledger.counts;
  panel.innerHTML = `
    <div class="val-top">
      <div class="val-score ${r.ok ? '' : 'fail'}">
        <span class="big">${s.passed}</span><span class="of">/ ${s.total} 项通过</span>
      </div>
      <span class="val-verdict ${r.ok ? 'ok' : 'fail'}">${r.ok ? '✓ 校验通过' : '✕ 校验未通过'}</span>
      <div class="val-actions">
        <button type="button" class="btn-small" id="revalidateBtn">重新运行校验</button>
        <span class="muted">${r.duration_ms} ms</span>
      </div>
    </div>
    <div class="val-info">
      账本 ${lc.EXPLICIT + lc.DERIVED + lc.ASSUMPTION + lc.OPEN} 条（EXPLICIT ${lc.EXPLICIT} · DERIVED ${lc.DERIVED} · ASSUMPTION ${lc.ASSUMPTION} · OPEN ${lc.OPEN}）<br>
      ${esc(localTime)} · 错误 ${s.errors} · 警告 ${s.warnings}
    </div>
    <ul class="checks">${checks}</ul>
    <p class="val-foot">
      校验器会把 <code>tests/</code>、手算示例、以及练习的 starter / answers 真的再跑一遍；它只自动化可观察的部分，
      「这个假设是否合理」仍然要你亲自读账本。<br>
      命令行等价物：<code>python paper2practice/prototype/run.py validate</code>
    </p>
  `;

  const btn = $('#revalidateBtn');
  if (btn) btn.addEventListener('click', () => { ensureValidation(true).catch(() => {}); });
}

/* ───────────────────────────── intake flow ───────────────────────────── */

function showFormError(message) {
  const el = $('#formError');
  el.textContent = message;
  el.hidden = false;
}

function clearFormError() {
  const el = $('#formError');
  el.hidden = true;
  el.textContent = '';
}

function setBusy(busy, label) {
  state.busy = busy;
  const btn = $('#submitBtn');
  const labelEl = btn.querySelector('.btn-label');
  btn.disabled = busy;
  labelEl.textContent = busy ? (label || '处理中…') : '生成实践包';
  $('#loadDemoBtn').disabled = busy;
  $('#sourceText').disabled = busy;
  $('#fileInput').disabled = busy;
}

function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error('文件读取失败'));
    reader.readAsDataURL(file);
  });
}

async function acceptFile(file) {
  clearFormError();
  const name = file.name || '';
  const suffix = (name.match(/\.[^.]+$/) || [''])[0].toLowerCase();
  if (!['.pdf', '.md', '.markdown', '.txt'].includes(suffix)) {
    showFormError('仅支持 PDF、Markdown、TXT 文件；其它格式请先转成文本。');
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    showFormError('文件太大：上限 8 MB。请只节选一个核心方法的章节。');
    return;
  }
  try {
    if (suffix === '.pdf') {
      const dataUrl = await readAsDataURL(file);
      state.upload = { name, size: file.size, base64: dataUrl.split(',')[1] };
      $('#sourceText').value = '';
      $('#sourceText').placeholder = '已附加 PDF。点击「生成实践包」后解析正文……';
      $('#fileName').textContent = `已附加 ${name} · ${fmtBytes(file.size)}`;
      $('#fileName').classList.add('has-file');
      $('#fileName').title = '点击移除已附加的文件';
    } else {
      const text = await file.text();
      state.upload = null;
      $('#sourceText').value = text;
      $('#fileName').textContent = `已载入 ${name} · ${fmtBytes(file.size)}`;
      $('#fileName').classList.add('has-file');
      $('#fileName').title = '';
      $('#fileInput').value = '';
    }
  } catch (err) {
    showFormError(`读取文件失败：${err.message || err}`);
  }
}

function clearUpload() {
  state.upload = null;
  $('#fileInput').value = '';
  $('#fileName').textContent = '或直接粘贴正文';
  $('#fileName').classList.remove('has-file');
  $('#fileName').title = '';
  $('#sourceText').placeholder = DEFAULT_PLACEHOLDER;
}

function showHandoff(data) {
  $('#handoff').hidden = false;
  $('#kit').hidden = true;
  $('#handoffId').textContent = data.id;
  $('#handoffPrompt').textContent = data.prompt;
  $('#handoffMeta').textContent = `${data.chars} 字符 · ${data.source_label} · 任务目录：${data.run_dir}`;
  $('#handoffNext').textContent = data.next_command;
  const files = ['source.md', 'request.md', 'prompt.txt', 'meta.json'];
  $('#handoffFiles').innerHTML = files.map((f) => `<li>${esc(f)}</li>`).join('');
  window.requestAnimationFrame(() => {
    $('#handoff').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

async function submitIntake() {
  if (state.busy) return;
  clearFormError();
  const text = $('#sourceText').value.trim();
  if (state.upload) {
    // PDF body is read by the server; the textarea is ignored in this branch.
  } else if (text.length < 200) {
    showFormError(`内容太短：至少需要 200 个字符（现在 ${text.length} 个）。先贴一篇讲解文，或点「载入内置示例」。`);
    $('#sourceText').focus();
    return;
  }

  const payload = {
    text: state.upload ? '' : text,
    stack: $('#stack').value,
    minutes: Number($('#minutes').value),
    focus: $('#focus').value.trim(),
  };
  if (state.upload) {
    payload.file_name = state.upload.name;
    payload.file_base64 = state.upload.base64;
  }

  setBusy(true, '生成中…');
  try {
    const res = await fetch('/api/intake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    let data;
    try { data = await res.json(); } catch (e) { throw new Error(`服务器返回异常（${res.status}）`); }
    if (!res.ok) throw new Error(data.error || `请求失败（${res.status}）`);
    if (data.mode === 'demo') {
      await openKit(true);
    } else {
      showHandoff(data);
    }
  } catch (err) {
    showFormError(err.message || String(err));
  } finally {
    setBusy(false);
  }
}

async function handleLoadDemo() {
  if (state.busy) return;
  clearFormError();
  const btn = $('#loadDemoBtn');
  btn.disabled = true;
  try {
    const demo = await getDemo();
    clearUpload();
    $('#sourceText').value = demo.article;
    $('#focus').value = '为什么先除以 √d_k？';
    $('#stack').value = 'Python 3.12 + numpy';
    $('#minutes').value = '60';
    $('#fileName').textContent = '已载入内置示例讲义';
    $('#fileName').classList.add('has-file');
    await submitIntake();
  } catch (err) {
    showFormError(err.message || String(err));
  } finally {
    btn.disabled = false;
  }
}

/* ───────────────────────────── boot ───────────────────────────── */

function boot() {
  // submit + demo
  $('#intakeForm').addEventListener('submit', (event) => {
    event.preventDefault();
    submitIntake();
  });
  $('#loadDemoBtn').addEventListener('click', handleLoadDemo);
  $$('[data-open-kit]').forEach((btn) => btn.addEventListener('click', () => openKit(true)));

  // file upload
  $('#fileInput').addEventListener('change', async (event) => {
    const file = event.target.files && event.target.files[0];
    if (file) await acceptFile(file);
  });
  const textareaWrap = $('.textarea-wrap');
  ['dragenter', 'dragover'].forEach((ev) => {
    textareaWrap.addEventListener(ev, (event) => {
      event.preventDefault();
      textareaWrap.classList.add('dragging');
    });
  });
  ['dragleave', 'drop'].forEach((ev) => {
    textareaWrap.addEventListener(ev, (event) => {
      event.preventDefault();
      textareaWrap.classList.remove('dragging');
    });
  });
  textareaWrap.addEventListener('drop', async (event) => {
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (file) await acceptFile(file);
  });
  $('#fileName').addEventListener('click', () => {
    if (state.upload) {
      clearUpload();
      $('#sourceText').placeholder = DEFAULT_PLACEHOLDER;
      toast('已移除附加的 PDF');
    }
  });

  // tabs + keyboard arrows
  const tabs = $$('.tab');
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    tab.addEventListener('keydown', (event) => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      let next = index;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      tabs[next].focus();
      switchTab(tabs[next].dataset.tab);
    });
  });

  $('#copyPromptBtn').addEventListener('click', () => {
    const prompt = $('#handoffPrompt').textContent || '';
    copyText(prompt, '已复制给 Codex 的指令');
  });

  // Deep links for screenshots / sharing: /?demo=1&tab=ledger
  const params = new URLSearchParams(window.location.search);
  const wantedTab = params.get('tab');
  if (wantedTab && ['overview', 'ledger', 'code', 'exercises', 'validation'].includes(wantedTab)) {
    state.tab = wantedTab;
  }
  const soloKit = params.get('solo') === 'kit';
  if (soloKit) document.body.classList.add('solo-kit');
  if (params.get('demo') === '1' || window.location.hash === '#kit' || soloKit) {
    openKit(false).then(() => {
      if (!soloKit) {
        window.requestAnimationFrame(() => {
          $('#kit').scrollIntoView({ behavior: 'auto', block: 'start' });
        });
      }
    });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
