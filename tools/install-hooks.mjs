#!/usr/bin/env node
/**
 * Configures Git to use the repository's local .githooks directory (pre-push CI).
 */
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const hookFile = path.join(root, '.githooks', 'pre-push');

if (!fs.existsSync(hookFile)) {
  console.error('Missing .githooks/pre-push');
  process.exit(1);
}
if (process.platform !== 'win32') {
  fs.chmodSync(hookFile, 0o755);
}
const r = spawnSync('git', ['config', 'core.hooksPath', '.githooks'], {
  cwd: root,
  encoding: 'utf8',
  windowsHide: true,
});
if (r.status !== 0) {
  console.error('Failed to configure git hooksPath:', (r.stderr || '').trim());
  process.exit(1);
}
console.log('Local pre-push CI hook enabled (core.hooksPath = .githooks).');
