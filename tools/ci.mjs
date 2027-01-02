#!/usr/bin/env node
/**
 * Local zero-cost CI suite for Nooncut.
 * Runs syntax validation (JS + Python without __pycache__ side effects),
 * release manifest & license checks, documentation link/consistency checks,
 * packaging dry-run, and the test suite.
 *
 * Usage:
 *   node tools/ci.mjs           # Full CI (includes node --test)
 *   node tools/ci.mjs --fast    # Fast pre-commit check (skips full test suite)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const fast = process.argv.includes('--fast');
const results = [];

function step(name, fn) {
  const started = Date.now();
  process.stdout.write(`[CI] ${name} ... `);
  try {
    const detail = fn();
    const ms = Date.now() - started;
    console.log(`OK (${ms}ms)${detail ? ' · ' + detail : ''}`);
    results.push({name, ok: true, ms});
  } catch (err) {
    const ms = Date.now() - started;
    console.log(`FAIL (${ms}ms)`);
    console.error(`     ${err.message}`);
    results.push({name, ok: false, ms, error: err.message});
  }
}

function collectFiles(dir, ext, recursive = false) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory() && recursive && entry.name !== 'node_modules' && entry.name !== '.git') {
      out.push(...collectFiles(full, ext, true));
    } else if (entry.isFile() && entry.name.endsWith(ext)) {
      out.push(full);
    }
  }
  return out;
}

function findPython() {
  const candidates = process.platform === 'win32'
    ? [
        path.join(os.homedir(), 'AppData', 'Local', 'LumeVideo', 'runtime', 'venv', 'Scripts', 'python.exe'),
        'py',
        'python',
        'python3',
      ]
    : [
        path.join(os.homedir(), '.local', 'share', 'lume-video', 'runtime', 'venv', 'bin', 'python'),
        'python3',
        'python',
      ];
  for (const bin of candidates) {
    if (path.isAbsolute(bin) && !fs.existsSync(bin)) continue;
    const args = bin === 'py' ? ['-3', '--version'] : ['--version'];
    const r = spawnSync(bin, args, {encoding: 'utf8', windowsHide: true});
    if (!r.error && r.status === 0) return bin;
  }
  return null;
}

step('JS syntax check (node --check)', () => {
  const files = [
    ...collectFiles(root, '.mjs'),
    ...collectFiles(path.join(root, 'tools'), '.mjs', true),
    ...collectFiles(path.join(root, 'tests'), '.mjs', true),
    ...collectFiles(path.join(root, 'examples'), '.mjs', true),
    ...collectFiles(path.join(root, 'ui'), '.js', true),
  ];
  for (const file of files) {
    const r = spawnSync(process.execPath, ['--check', file], {encoding: 'utf8', windowsHide: true});
    if (r.status !== 0) {
      throw new Error(`Syntax error in ${path.relative(root, file)}: ${(r.stderr || '').trim()}`);
    }
  }
  return `${files.length} files`;
});

step('Python syntax check (ast.parse, no __pycache__)', () => {
  const pyFiles = collectFiles(root, '.py');
  const pyBin = findPython();
  if (!pyBin) return `${pyFiles.length} files (python not found on PATH, skipped)`;
  const prefix = pyBin === 'py' ? ['-3'] : [];
  const checkCode = 'import ast, sys\nfor f in sys.argv[1:]:\n    ast.parse(open(f, encoding="utf-8").read(), filename=f)\n';
  const r = spawnSync(pyBin, [...prefix, '-B', '-c', checkCode, ...pyFiles], {encoding: 'utf8', windowsHide: true});
  if (r.status !== 0) {
    throw new Error(`Python syntax error: ${(r.stderr || '').trim()}`);
  }
  return `${pyFiles.length} files`;
});

step('License, package.json & release.json integrity', () => {
  const licensePath = path.join(root, 'LICENSE');
  if (!fs.existsSync(licensePath)) throw new Error('Missing LICENSE file in repository root.');
  const licenseText = fs.readFileSync(licensePath, 'utf8');
  if (!licenseText.includes('GNU AFFERO GENERAL PUBLIC LICENSE')) {
    throw new Error('LICENSE does not contain expected GNU AGPL-3.0 header.');
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  if (pkg.license !== 'AGPL-3.0-only') {
    throw new Error(`package.json license must be "AGPL-3.0-only", got "${pkg.license}".`);
  }

  const release = JSON.parse(fs.readFileSync(path.join(root, 'release.json'), 'utf8'));
  if (!/^\d+\.\d+\.\d+$/.test(release.version)) {
    throw new Error(`Invalid release.json version: ${release.version}`);
  }
  const seen = new Set();
  const duplicates = [];
  for (const f of release.files) {
    if (seen.has(f)) duplicates.push(f);
    seen.add(f);
  }
  if (duplicates.length) {
    throw new Error(`Duplicate entries in release.json: ${duplicates.join(', ')}`);
  }
  const missing = release.files.filter(f => !fs.existsSync(path.join(root, f)));
  if (missing.length) {
    throw new Error(`Missing files declared in release.json: ${missing.join(', ')}`);
  }
  const rootCode = [...collectFiles(root, '.mjs'), ...collectFiles(root, '.py')].map(f => path.basename(f));
  const unlisted = rootCode.filter(f => !seen.has(f));
  if (unlisted.length) {
    throw new Error(`Root engine files missing from release.json: ${unlisted.join(', ')}`);
  }

  const changelogPath = path.join(root, 'CHANGELOG.md');
  if (!fs.existsSync(changelogPath)) throw new Error('Missing CHANGELOG.md.');
  const changelog = fs.readFileSync(changelogPath, 'utf8');
  if (!changelog.includes(`[${release.version}]`)) {
    throw new Error(`CHANGELOG.md does not include version [${release.version}].`);
  }
  return `v${release.version} · ${release.files.length} release entries`;
});

step('Documentation links & English consistency', () => {
  const docs = ['README.md', 'GUIDE.md', 'CONTRIBUTING.md', 'CLA.md', 'TRADEMARK.md', 'SECURITY.md', 'app-info.md', 'nooncut/SKILL.md'];
  const broken = [];
  for (const rel of docs) {
    const full = path.join(root, rel);
    if (!fs.existsSync(full)) {
      broken.push(`missing doc ${rel}`);
      continue;
    }
    const text = fs.readFileSync(full, 'utf8');
    if (/\bGUIA\.md\b/.test(text)) {
      broken.push(`stale GUIA.md reference in ${rel}`);
    }
    const linkRe = /(?:\]\(([^)\s]+)\)|href="([^"\s]+)")/g;
    let m;
    while ((m = linkRe.exec(text)) !== null) {
      const rawTarget = m[1] || m[2];
      if (!rawTarget || /^(https?:|mailto:|#)/i.test(rawTarget)) continue;
      const target = rawTarget.split('#')[0];
      if (!target) continue;
      const resolved = path.resolve(path.dirname(full), target);
      if (!fs.existsSync(resolved)) {
        broken.push(`broken link "${rawTarget}" in ${rel}`);
      }
    }
  }
  if (broken.length) throw new Error(broken.join('; '));
  return `${docs.length} docs verified`;
});

step('Packaging dry-run (tools/package-skill.mjs)', () => {
  const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-ci-pkg-'));
  const dest = path.join(tmpBase, 'nooncut');
  try {
    const r = spawnSync(process.execPath, [path.join(root, 'tools', 'package-skill.mjs'), dest], {
      encoding: 'utf8',
      windowsHide: true,
    });
    if (r.status !== 0) {
      throw new Error(`package-skill.mjs failed: ${(r.stderr || r.stdout || '').trim()}`);
    }
    const required = [
      'SKILL.md',
      'package.json',
      'LICENSE',
      'scripts/cli.mjs',
      'scripts/engine/nooncut.mjs',
      'scripts/engine/release.json',
    ];
    for (const rel of required) {
      if (!fs.existsSync(path.join(dest, rel))) {
        throw new Error(`Packaged bundle missing ${rel}`);
      }
    }
    const pkg = JSON.parse(fs.readFileSync(path.join(dest, 'package.json'), 'utf8'));
    if (pkg.license !== 'AGPL-3.0-only') {
      throw new Error(`Packaged package.json license mismatch: ${pkg.license}`);
    }
    return `bundle v${pkg.version} verified`;
  } finally {
    fs.rmSync(tmpBase, {recursive: true, force: true});
  }
});

if (!fast) {
  step('Unit & integration tests (node --test)', () => {
    const r = spawnSync(process.execPath, ['--test', ...collectFiles(path.join(root, 'tests'), '.test.mjs')], {
      cwd: root,
      env: {...process.env, LUME_IN_CI: '1'},
      encoding: 'utf8',
      windowsHide: true,
      maxBuffer: 32 * 1024 * 1024,
    });
    if (r.status !== 0) {
      const tail = ((r.stdout || '') + '\n' + (r.stderr || '')).trim().slice(-1500);
      throw new Error(`Tests failed:\n${tail}`);
    }
    const passMatch = (r.stdout || '').match(/pass\s+(\d+)/);
    return passMatch ? `${passMatch[1]} tests passed` : 'all passed';
  });
}

const failed = results.filter(r => !r.ok);
const totalMs = results.reduce((acc, r) => acc + r.ms, 0);
console.log(`\n[CI] Summary: ${results.length - failed.length}/${results.length} checks passed in ${(totalMs / 1000).toFixed(2)}s.`);
if (failed.length) {
  process.exitCode = 1;
}
