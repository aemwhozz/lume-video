import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {app,ff,init,update,videoAsync} from '../core.mjs';
import {render} from '../render.mjs';

test('AGPL-3.0 LICENSE, CHANGELOG.md, and package.json license metadata are consistent', () => {
  const license = fs.readFileSync(path.join(app, 'LICENSE'), 'utf8');
  assert.match(license, /GNU AFFERO GENERAL PUBLIC LICENSE/);
  assert.match(license, /Version 3, 19 November 2007/);

  const pkg = JSON.parse(fs.readFileSync(path.join(app, 'package.json'), 'utf8'));
  assert.equal(pkg.license, 'AGPL-3.0-only');
  assert.ok(pkg.scripts.ci);
  assert.ok(pkg.scripts['hooks:install']);

  const release = JSON.parse(fs.readFileSync(path.join(app, 'release.json'), 'utf8'));
  assert.ok(release.files.includes('LICENSE'));
  assert.ok(release.files.includes('CHANGELOG.md'));

  const changelog = fs.readFileSync(path.join(app, 'CHANGELOG.md'), 'utf8');
  assert.ok(changelog.includes(`[${release.version}]`));
});

test('local CI fast mode passes all static, doc, and packaging checks', {skip: process.env.LUME_IN_CI === '1'}, () => {
  const r = spawnSync(process.execPath, [path.join(app, 'tools', 'ci.mjs'), '--fast'], {
    cwd: app,
    encoding: 'utf8',
    windowsHide: true,
  });
  assert.equal(r.status, 0, (r.stdout || '') + '\n' + (r.stderr || ''));
  assert.match(r.stdout, /checks passed/);
});

test('free distribution assets (installers, Dockerfile, Homebrew, Scoop) exist and enforce security hardening', () => {
  const ps1 = fs.readFileSync(path.join(app, 'install.ps1'), 'utf8');
  assert.match(ps1, /Tls12/);
  assert.match(ps1, /Get-FileHash/);
  assert.match(ps1, /\$folder\\scripts\\engine\\install\.mjs/);

  const sh = fs.readFileSync(path.join(app, 'install.sh'), 'utf8');
  assert.match(sh, /umask 077/);
  assert.match(sh, /createHash\('sha256'\)/);
  assert.match(sh, /--proto '=https'/);

  const dockerfile = fs.readFileSync(path.join(app, 'Dockerfile'), 'utf8');
  assert.match(dockerfile, /FROM node:22/);
  assert.match(dockerfile, /LUME_RUNTIME=/);
  assert.match(dockerfile, /uv venv --python 3\.12/);
  assert.match(dockerfile, /USER nooncut/);

  // The old manifests stay for whoever installed from them, and carry both commands.
  for (const [name, commands] of [['nooncut', ['nooncut.cmd']], ['lume-video', ['nooncut.cmd', 'lume.cmd']]]) {
    const brew = fs.readFileSync(path.join(app, 'packaging', 'homebrew', name + '.rb'), 'utf8');
    assert.match(brew, /license "AGPL-3\.0-only"/);
    assert.match(brew, /write_env_script/);
    assert.ok(brew.includes('/' + name + '.tgz"'));

    const scoop = JSON.parse(fs.readFileSync(path.join(app, 'packaging', 'scoop', name + '.json'), 'utf8'));
    assert.equal(scoop.license, 'AGPL-3.0-only');
    assert.ok(scoop.suggest);
    assert.equal(scoop.extract_dir, name);
    assert.deepEqual(scoop.bin, commands);
  }

  const installer = fs.readFileSync(path.join(app, 'install.mjs'), 'utf8');
  assert.ok(installer.indexOf("hasBin('python3.12')") < installer.indexOf('hasBin(uvBin)'), 'local Python 3.12 should be checked before uv fallback');
  assert.match(installer, /fs\.statSync\(from\)\.isDirectory\(\)/, 'install.mjs must detect directories in release.json dynamically');
});

test('silent multi-beat video render stays frame-accurate with zero A/V drift', {skip: !fs.existsSync(ff)}, async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-silent-sync-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const src = path.join(tmp, 'silent.mp4');
  await videoAsync(['-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=6', '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', src]);
  let p = init(path.join(tmp, 'proj'), src, {silent: true, fps: 30});
  p = update(p, {
    revision: p.edit.revision,
    clips: [
      {id: 's1', start: 0, end: 1.37},
      {id: 's2', start: 1.37, end: 3.13},
      {id: 's3', start: 3.13, end: 4.8},
      {id: 's4', start: 4.8, end: 6},
    ],
  });
  const qa = await render(p, 'rough');
  assert.equal(qa.frames, 180);
  assert.ok(qa.driftMs <= 25, `expected driftMs <= 25 on silent render, got ${qa.driftMs}`);
});
