/**
 * Paper2Practice — Host half of the DSH plugin.
 *
 * The Host owns the real operations: read the bundled demo kit, re-run the
 * Python validator, and hand a new article to the existing intake code.
 * The browser half only renders state and calls these same-origin routes.
 */

import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const execFileP = promisify(execFile);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEMO_KIT = path.join(HERE, 'demo', 'practice-attention');
const DEMO_ARTICLE = path.join(HERE, 'demo', 'articles', 'scaled-dot-product-attention.md');

export const inject = ['webServer'];

const API_PREFIX = '/paper2practice/api';
const MAX_BODY_BYTES = 14 * 1024 * 1024;
const STATUSES = ['EXPLICIT', 'DERIVED', 'ASSUMPTION', 'OPEN'];

let demoPromise = null;
let validationPromise = null;
let lastReport = null;
let pythonPromise = null;

function cleanEnv() {
  return {
    ...process.env,
    PYTHONUTF8: '1',
    PYTHONIOENCODING: 'utf-8',
    PYTHONDONTWRITEBYTECODE: '1',
  };
}

function readText(file) {
  return readFile(file, 'utf8');
}

async function walk(dir, base = dir, out = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '__pycache__' || entry.name.endsWith('.pyc')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, base, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function languageOf(rel) {
  const suffix = path.extname(rel).toLowerCase();
  if (suffix === '.py') return 'python';
  if (suffix === '.md' || suffix === '.markdown') return 'markdown';
  if (suffix === '.json') return 'json';
  return 'text';
}

function fileRank(item) {
  const order = {
    'README.md': 0,
    'spec.md': 1,
    'SOURCE_LEDGER.md': 2,
    'src/attention.py': 3,
    'tests/test_attention.py': 4,
    'examples/worked_example.py': 5,
    'run.log': 6,
  };
  return order[item.path] === undefined ? 20 : order[item.path];
}

/** Parse the six-column claim ledger from SOURCE_LEDGER.md. */
export function parseLedger(text) {
  const rows = [];
  let lineNo = 0;
  for (const raw of String(text).split(/\r?\n/)) {
    lineNo += 1;
    const line = raw.trim();
    if (!line.startsWith('|') || !line.endsWith('|')) continue;
    const cells = line.slice(1, -1).split('|').map((cell) => cell.trim());
    if (cells.length < 5) continue;
    if (cells.every((cell) => cell === '' || /^:?-{2,}:?$/.test(cell.replace(/\s/g, '')))) continue;
    const statusMatch = cells[4]
      .replace(/[`*_ \s]/g, '')
      .toUpperCase()
      .match(/\b(EXPLICIT|DERIVED|ASSUMPTION|OPEN)\b/);
    if (!statusMatch) continue;
    rows.push({
      id: cells[0].replace(/[`* \s]/g, ''),
      claim: cells[1],
      source: cells[2],
      landing: cells[3],
      status: statusMatch[1],
      notes: cells[5] || '',
      line: lineNo,
    });
  }
  return rows;
}

/** Build the payload consumed by the Client half (cached per Host process). */
export async function buildDemoPayload() {
  if (demoPromise) return demoPromise;
  demoPromise = (async () => {
    const files = [];
    for (const full of await walk(DEMO_KIT)) {
      const rel = path.relative(DEMO_KIT, full).split(path.sep).join('/');
      const content = await readText(full);
      const withoutTrailingNewline = content.replace(/\n$/, '');
      files.push({
        path: rel,
        language: languageOf(rel),
        bytes: Buffer.byteLength(content, 'utf8'),
        lines: content === '' ? 0 : withoutTrailingNewline.split('\n').length,
        content,
      });
    }
    files.sort((a, b) => fileRank(a) - fileRank(b) || a.path.localeCompare(b.path));

    const ledgerText = await readText(path.join(DEMO_KIT, 'SOURCE_LEDGER.md'));
    const rows = parseLedger(ledgerText);
    const counts = Object.fromEntries(STATUSES.map((s) => [s, rows.filter((r) => r.status === s).length]));
    const srcLines = files
      .filter((f) => f.path.startsWith('src/') && f.path.endsWith('.py'))
      .reduce((n, f) => n + f.content.split(/\r?\n/).filter((ln) => ln.trim() !== '').length, 0);
    const article = (await readText(DEMO_ARTICLE)).replace(/\r\n?/g, '\n').trim() + '\n';

    return {
      version: '0.1.0',
      kit: 'attention',
      name: 'practice-attention',
      title: '缩放点积注意力',
      english_title: 'Scaled Dot-Product Attention',
      tagline: '从一行公式，到一个能手算、能验证、能迁移的实践包。',
      article,
      article_chars: article.trim().length,
      files,
      ledger: { rows, counts },
      stats: {
        src_lines: srcLines,
        file_count: files.length,
        ledger_total: rows.length,
        levels: 3,
        reference_tests: 8,
        exercise_tests: 21,
      },
    };
  })();
  try {
    return await demoPromise;
  } catch (error) {
    demoPromise = null;
    throw error;
  }
}

async function candidateWorks(candidate) {
  try {
    await execFileP(
      candidate,
      ['-c', 'import sys, numpy; assert sys.version_info >= (3, 11)'],
      { timeout: 15000, windowsHide: true, encoding: 'utf8' }
    );
    return true;
  } catch {
    return false;
  }
}

/** Find a Python 3.11+ that can import numpy (the bundled DSH runtime first). */
export async function resolvePython() {
  if (pythonPromise) return pythonPromise;
  pythonPromise = (async () => {
    const candidates = [];
    if (process.env.PAPER2PRACTICE_PYTHON) candidates.push(process.env.PAPER2PRACTICE_PYTHON);
    candidates.push(
      path.join(os.homedir(), '.dsh', 'dsh-runtimes', 'dsh-primary-runtime', 'dependencies', 'python', 'python.exe')
    );
    if (process.env.DSH_PYTHON) candidates.push(process.env.DSH_PYTHON);
    candidates.push('python3', 'python');
    for (const candidate of candidates) {
      if (await candidateWorks(candidate)) return candidate;
    }
    throw new Error(
      'No usable Python 3.11+ with numpy found. Set PAPER2PRACTICE_PYTHON to an interpreter path.'
    );
  })();
  try {
    return await pythonPromise;
  } catch (error) {
    pythonPromise = null;
    throw error;
  }
}

function shortError(error) {
  if (!error) return 'Unknown error';
  const text = String(error.stderr || error.message || error);
  return text.trim().slice(-1200);
}

/**
 * Run the real validator (prototype/run.py validate --json).
 * A returned report may have ok:false (a normal validation result), while a
 * thrown error means the validator process itself could not run.
 */
export async function validateNow() {
  if (validationPromise) return validationPromise;
  validationPromise = (async () => {
    const python = await resolvePython();
    try {
      const { stdout } = await execFileP(python, ['run.py', 'validate', '--json'], {
        cwd: HERE,
        timeout: 120000,
        maxBuffer: 32 * 1024 * 1024,
        windowsHide: true,
        encoding: 'utf8',
        env: cleanEnv(),
      });
      lastReport = JSON.parse(stdout);
      return lastReport;
    } catch (error) {
      const stdout = typeof error?.stdout === 'string' ? error.stdout : '';
      if (stdout.trim().startsWith('{')) {
        try {
          lastReport = JSON.parse(stdout);
          return lastReport;
        } catch {
          // fall through to the readable process error below
        }
      }
      throw new Error('Validator failed: ' + shortError(error));
    }
  })();
  try {
    return await validationPromise;
  } finally {
    validationPromise = null;
  }
}

export function getLastReport() {
  return lastReport;
}

function spawnWithInput(command, args, input, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: options.cwd, env: options.env, windowsHide: true });
    let stdout = '';
    let stderr = '';
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      try { child.kill(); } catch {}
      reject(new Error('Python helper timed out.'));
    }, options.timeout || 60000);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', (error) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
    child.stdin.end(JSON.stringify(input));
  });
}

/** Call the shared prototype intake code (pypdf, validation, writing task files). */
export async function runIntake(payload) {
  const python = await resolvePython();
  const result = await spawnWithInput(
    python,
    ['-m', 'p2p.plugin_ops', 'intake'],
    payload,
    { cwd: HERE, env: cleanEnv(), timeout: 60000 }
  );
  let data = null;
  try { data = JSON.parse(result.stdout); } catch {}
  if (data) return data;
  throw new Error('Intake helper returned invalid JSON: ' + shortError(result.stderr || result.stdout));
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

/**
 * Same-origin JSON API for the browser half.
 * GET  /paper2practice/api/bootstrap
 * POST /paper2practice/api/validate
 * POST /paper2practice/api/intake
 */
export async function handleApiRequest(request, logger) {
  try {
    const url = new URL(request.url, 'http://localhost');
    const sub = url.pathname.startsWith(API_PREFIX)
      ? url.pathname.slice(API_PREFIX.length)
      : url.pathname;

    if (request.method === 'GET' && (sub === '/bootstrap' || sub === '/bootstrap/')) {
      return jsonResponse({
        demo: await buildDemoPayload(),
        validation: lastReport,
        validating: Boolean(validationPromise),
      });
    }

    if (request.method === 'POST' && sub === '/validate') {
      try {
        const report = await validateNow();
        return jsonResponse(report);
      } catch (error) {
        return jsonResponse({ error: error?.message || String(error) }, 500);
      }
    }

    if (request.method === 'POST' && sub === '/intake') {
      const length = Number(request.headers.get('content-length') || 0);
      if (length > MAX_BODY_BYTES) {
        return jsonResponse({ error: 'Content is too large (limit 14 MB).' }, 413);
      }
      let payload;
      try { payload = await request.json(); } catch {
        return jsonResponse({ error: 'Request body is not valid JSON.' }, 400);
      }
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        return jsonResponse({ error: 'Request body must be a JSON object.' }, 400);
      }
      try {
        const result = await runIntake(payload);
        if (result.error) return jsonResponse({ error: result.error }, 400);
        return jsonResponse(result);
      } catch (error) {
        return jsonResponse({ error: error?.message || String(error) }, 500);
      }
    }

    return jsonResponse({ error: 'Unknown endpoint.' }, 404);
  } catch (error) {
    try { logger?.error?.('paper2practice API failed', error); } catch {}
    return jsonResponse({ error: error?.message || String(error) }, 500);
  }
}

function readRequestBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        tooLarge = true;
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (tooLarge) {
        const error = new Error('Content is too large (limit 14 MB).');
        error.status = 413;
        reject(error);
      } else {
        resolve(Buffer.concat(chunks));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Raw HTTP adapter: WebResourceRoute only answers GET/HEAD (other methods get
 * 405), so the same JSON API is wrapped in a WebRoute handler that accepts POST
 * for /validate and /intake.
 */
export async function handleHttpRequest(req, res, logger) {
  try {
    const method = req.method || 'GET';
    const url = new URL(req.url || '/', 'http://localhost');
    let body;
    if (method !== 'GET' && method !== 'HEAD') {
      try {
        body = await readRequestBody(req, MAX_BODY_BYTES);
      } catch (error) {
        const status = error?.status || 400;
        if (!res.headersSent) {
          res.statusCode = status;
          res.setHeader('content-type', 'application/json; charset=utf-8');
          res.setHeader('cache-control', 'no-store');
          res.end(JSON.stringify({ error: error?.message || String(error) }));
        }
        return;
      }
    }
    const headers = { 'content-type': String(req.headers['content-type'] || 'application/json') };
    if (body) headers['content-length'] = String(body.length);
    const request = new Request(url, { method, headers, body });
    const response = await handleApiRequest(request, logger);
    const output = Buffer.from(await response.arrayBuffer());
    res.statusCode = response.status;
    res.setHeader('content-type', response.headers.get('content-type') || 'application/json; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    res.setHeader('content-length', String(output.length));
    res.end(output);
  } catch (error) {
    try { logger?.error?.('paper2practice HTTP adapter failed', error); } catch {}
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('content-type', 'application/json; charset=utf-8');
      res.setHeader('cache-control', 'no-store');
      res.end(JSON.stringify({ error: error?.message || String(error) }));
    } else {
      res.end();
    }
  }
}

/** Cordis Host plugin entry. */
export function apply(ctx) {
  ctx.effect(
    () => ctx.webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      auth: 'required',
      handler: (req, res) => handleHttpRequest(req, res, ctx.logger),
    }),
    'paper2practice: API routes'
  );
}
