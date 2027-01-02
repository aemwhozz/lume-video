import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {once} from 'node:events';
import {app,ff,init,open,approve,fingerprints,videoAsync} from '../core.mjs';
import {apply} from '../agent.mjs';
import {render} from '../render.mjs';
import {timeline} from '../timeline.mjs';
import {bridge,serveHttp} from '../bridge.mjs';

const hasFF = fs.existsSync(ff);

test('multi-track PiP overlays and ducked SFX audio tracks render and export to NLE V4/A3 lanes', {skip: !hasFF}, async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-p4-mt-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const src = path.join(tmp, 'main.mp4');
  const pip = path.join(tmp, 'pip.mp4');
  const sfx = path.join(tmp, 'whoosh.wav');
  await videoAsync([
    '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=3',
    '-f', 'lavfi', '-i', 'sine=frequency=220:sample_rate=48000:duration=3',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '128k', src,
  ]);
  await videoAsync([
    '-f', 'lavfi', '-i', 'color=c=0xe6c596:s=320x320:r=30:d=2',
    '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', pip,
  ]);
  await videoAsync([
    '-f', 'lavfi', '-i', 'sine=frequency=880:sample_rate=48000:duration=1',
    '-c:a', 'pcm_s16le', sfx,
  ]);

  let p = init(path.join(tmp, 'proj'), src, {silent: true, fps: 30});
  fs.copyFileSync(pip, p.f('B-roll', 'pip.mp4'));
  fs.copyFileSync(sfx, p.f('references', 'whoosh.wav'));

  const fpBefore = fingerprints(p).board;
  apply(p, {
    revision: p.edit.revision,
    operations: [
      {op: 'overlay', id: 'cam1', asset: 'pip.mp4', start: 0.5, end: 2.0, mode: 'pip', opacity: 0.9},
      {op: 'audio', id: 'sfx1', asset: 'whoosh.wav', at: 0.8, gainDb: -4, duck: true},
    ],
  }, false);

  p = open(p.root);
  assert.equal(p.edit.overlays.length, 1);
  assert.equal(p.edit.audioTracks.length, 1);
  assert.notEqual(fingerprints(p).board, fpBefore);

  p = approve(p, 'all', p.edit.revision);
  const qa = await render(p, 'hyperframes', false, null, {fast: true});
  assert.equal(qa.frames, 90);
  assert.ok(qa.driftMs <= 34, `expected driftMs <= 34, got ${qa.driftMs}`);

  // Verify NLE OTIO export includes V4 · Overlays and A3 · SFX & Voiceover
  const tl = timeline(p.root, {format: 'otio'});
  const trackNames = tl.tracks.map(tr => tr.name);
  assert.ok(trackNames.some(n => n.includes('V4')), 'expected V4 Overlays track, got ' + trackNames.join(', '));
  assert.ok(trackNames.some(n => n.includes('A3')), 'expected A3 SFX track, got ' + trackNames.join(', '));

  // Verify targeted project (instagram-reels) with OVERLAPPING overlays (split-left + split-right) & overlapping audio tracks exports cleanly across overflow lanes
  let tp = init(path.join(tmp, 'reel-proj'), src, {target: 'instagram-reels', size: '1080x1920', silent: true, fps: 30});
  fs.copyFileSync(pip, tp.f('B-roll', 'pip.mp4'));
  fs.copyFileSync(sfx, tp.f('references', 'whoosh.wav'));
  apply(tp, {
    revision: tp.edit.revision,
    operations: [
      {op: 'overlay', id: 'left', asset: 'pip.mp4', start: 0.2, end: 1.5, mode: 'split-left'},
      {op: 'overlay', id: 'right', asset: 'pip.mp4', start: 0.5, end: 1.8, mode: 'split-right'},
      {op: 'audio', id: 'a1', asset: 'whoosh.wav', at: 0.1},
      {op: 'audio', id: 'a2', asset: 'whoosh.wav', at: 0.3},
    ],
  }, false);
  const reelTl = timeline(tp.root, {format: 'otio'});
  assert.ok(reelTl.tracks.filter(tr => tr.name.startsWith('V4')).length >= 2, 'expected overflow V4 lane for overlapping overlays');
  assert.ok(reelTl.tracks.filter(tr => tr.name.startsWith('A3')).length >= 2, 'expected overflow A3 lane for overlapping audio tracks');
});

test('MCP exposes resources, prompts, progress notifications, and respects shareText privacy', {skip: !hasFF}, async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-p4-mcp-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const src = path.join(tmp, 'clip.mp4');
  await videoAsync(['-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=2', '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', src]);
  const proj = init(path.join(tmp, 'proj'), src, {silent: true, fps: 30});

  const progressEvents = [];
  const dispatch = bridge(proj.root, true, {shareText: false, notify: msg => progressEvents.push(msg)});
  const initRes = await dispatch({jsonrpc: '2.0', id: 1, method: 'initialize', params: {}});
  assert.ok(initRes.result.capabilities.resources);
  assert.ok(initRes.result.capabilities.prompts);
  await dispatch({jsonrpc: '2.0', method: 'notifications/initialized'});

  // Resources: project/state works, project/transcript blocked when shareText=false
  const resList = (await dispatch({jsonrpc: '2.0', id: 2, method: 'resources/list'})).result.resources;
  assert.ok(resList.some(r => r.uri === 'nooncut://project/state'));
  assert.ok(!resList.some(r => r.uri === 'nooncut://project/transcript'));
  const stateRead = await dispatch({jsonrpc: '2.0', id: 3, method: 'resources/read', params: {uri: 'nooncut://project/state'}});
  assert.equal(JSON.parse(stateRead.result.contents[0].text).textShared, false);
  const deniedTr = await dispatch({jsonrpc: '2.0', id: 4, method: 'resources/read', params: {uri: 'nooncut://project/transcript'}});
  assert.ok(deniedTr.error);

  // Prompts list & get
  const prompts = (await dispatch({jsonrpc: '2.0', id: 5, method: 'prompts/list'})).result.prompts;
  assert.ok(prompts.some(x => x.name === 'social-reel'));
  const gotPrompt = (await dispatch({jsonrpc: '2.0', id: 6, method: 'prompts/get', params: {name: 'social-reel', arguments: {target: 'tiktok'}}})).result;
  assert.match(gotPrompt.messages[0].content.text, /tiktok/);

  // Progress notifications emitted on nooncut_rough
  const roughRes = await dispatch({
    jsonrpc: '2.0', id: 7, method: 'tools/call',
    params: {name: 'nooncut_rough', arguments: {revision: proj.edit.revision}, _meta: {progressToken: 'tok-99'}},
  });
  assert.equal(roughRes.result.isError, undefined, roughRes.result.content[0].text);
  assert.ok(progressEvents.some(e => e.method === 'notifications/progress' && e.params.progressToken === 'tok-99' && e.params.progress === 0));
  assert.ok(progressEvents.some(e => e.method === 'notifications/progress' && e.params.progressToken === 'tok-99' && e.params.progress === 100));
});

test('MCP Streamable HTTP transport enforces bearer auth on 127.0.0.1 and manages sessions', async t => {
  const srv = serveHttp(undefined, false, {}, 0);
  await once(srv, 'listening');
  t.after(() => srv.close());

  const healthUrl = srv.mcpUrl.replace(/\/mcp$/, '/health');
  const health = await fetch(healthUrl);
  assert.equal(health.status, 200);

  // Unauthorized rejected
  const unauth = await fetch(srv.mcpUrl, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{}'});
  assert.equal(unauth.status, 401);

  // Initialize creates session ID
  const headers = {'Content-Type': 'application/json', Authorization: `Bearer ${srv.token}`};
  const r1 = await fetch(srv.mcpUrl, {method: 'POST', headers, body: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'initialize', params: {}})});
  assert.equal(r1.status, 200);
  const sid = r1.headers.get('mcp-session-id');
  assert.ok(sid);

  const sHeaders = {...headers, 'Mcp-Session-Id': sid};
  const r2 = await fetch(srv.mcpUrl, {method: 'POST', headers: sHeaders, body: JSON.stringify({jsonrpc: '2.0', method: 'notifications/initialized'})});
  assert.equal(r2.status, 202);

  const r3 = await fetch(srv.mcpUrl, {method: 'POST', headers: sHeaders, body: JSON.stringify({jsonrpc: '2.0', id: 2, method: 'prompts/list'})});
  const body3 = await r3.json();
  assert.ok(body3.result.prompts.length >= 4);

  // Untrusted Origin rejected with 403
  const badOrigin = await fetch(srv.mcpUrl, {method: 'POST', headers: {...sHeaders, Origin: 'https://evil.example'}, body: '{}'});
  assert.equal(badOrigin.status, 403);

  // Valid JSON null body handled cleanly with 400 (no uncaught crash)
  const nullBody = await fetch(srv.mcpUrl, {method: 'POST', headers, body: 'null'});
  assert.equal(nullBody.status, 400);

  // Invalid initialize payload (missing jsonrpc: '2.0') must NOT allocate a session
  const badInit = await fetch(srv.mcpUrl, {method: 'POST', headers, body: JSON.stringify({id: 99, method: 'initialize', params: {}})});
  assert.equal(badInit.status, 400);
  assert.equal(badInit.headers.get('mcp-session-id'), null);

  // Unknown Mcp-Session-Id returns 404 (MCP 2025-06-18 re-init contract)
  const badSid = await fetch(srv.mcpUrl, {method: 'POST', headers: {...headers, 'Mcp-Session-Id': 'expired-id'}, body: JSON.stringify({jsonrpc: '2.0', id: 3, method: 'prompts/list'})});
  assert.equal(badSid.status, 404);

  // DELETE /mcp tears down session cleanly
  const delRes = await fetch(srv.mcpUrl, {method: 'DELETE', headers: sHeaders});
  assert.equal(delRes.status, 204);
});

test('Windows path redaction works on nooncut://project/state with shareText=true', {skip: !hasFF}, async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-p4-redact-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const src = path.join(tmp, 'clip.mp4');
  await videoAsync(['-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=1', '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', src]);
  const proj = init(path.join(tmp, 'proj'), src, {silent: true, fps: 30});
  const dispatch = bridge(proj.root, false, {shareText: true});
  await dispatch({jsonrpc: '2.0', id: 1, method: 'initialize', params: {}});
  await dispatch({jsonrpc: '2.0', method: 'notifications/initialized'});
  const stateRead = await dispatch({jsonrpc: '2.0', id: 2, method: 'resources/read', params: {uri: 'nooncut://project/state'}});
  const rawText = stateRead.result.contents[0].text;
  assert.ok(!rawText.includes('nooncut-p4-redact-'), 'raw filesystem path leaked in resource: ' + rawText);
  assert.ok(rawText.includes('[projeto]'));
});

test('WYSIWYG UI elements, NLE shortcuts, jsconfig.json, and TypeScript definitions exist', () => {
  const html = fs.readFileSync(path.join(app, 'ui', 'index.html'), 'utf8');
  assert.match(html, /id="wysiwyg"/);
  assert.match(html, /id="guides"/);
  assert.match(html, /id="liveCaption"/);
  assert.match(html, /id="safeOverlay"/);

  const uiJs = fs.readFileSync(path.join(app, 'ui', 'ui.js'), 'utf8');
  assert.match(uiJs, /updateWysiwyg/);
  assert.match(uiJs, /trimToPlayhead/);
  assert.match(uiJs, /ArrowLeft/);
  assert.match(uiJs, /syncIndexAt/);
  assert.match(uiJs, /'neural'/);
  assert.match(uiJs, /Neural \(RNNoise\)/);

  const jsconfig = JSON.parse(fs.readFileSync(path.join(app, 'jsconfig.json'), 'utf8'));
  assert.equal(jsconfig.compilerOptions.allowJs, true);
  const dts = fs.readFileSync(path.join(app, 'types', 'nooncut.d.ts'), 'utf8');
  assert.match(dts, /interface NooncutOverlay/);
  assert.match(dts, /interface NooncutAudioTrack/);
});
