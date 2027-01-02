import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {app,ff,py,init,open,update,approve,suggest,normalizeWords,isFillerWord,findFillers,defaults,run,videoAsync} from '../core.mjs';
import {voiceFilter,voices} from '../finish.mjs';
import {fillers} from '../agent.mjs';
import {buildAss} from '../ass.mjs';
import {reframe} from '../reframe.mjs';
import {indexBroll,findBroll} from '../broll.mjs';
import {createCollection,importMedia} from '../inbox.mjs';
import {bridge} from '../bridge.mjs';
import {render} from '../render.mjs';

const hasFF = fs.existsSync(ff);
const hasPy = fs.existsSync(py);

test('multilingual filler-word detection and automatic cutting preserve spoken content and avoid PT/DE false positives', () => {
  assert.equal(isFillerWord('um', 'en'), true);
  assert.equal(isFillerWord('Uh,', 'en'), true);
  assert.equal(isFillerWord('hum', 'pt'), true);
  assert.equal(isFillerWord('um', 'pt'), false, '"um" is a real Portuguese article');
  assert.equal(isFillerWord('er', 'auto'), false, '"er" is a real German/Dutch word');
  assert.equal(isFillerWord('cinema', 'pt'), false);
  assert.equal(isFillerWord('light', 'en'), false);

  const words = normalizeWords([
    {text: 'Hello', start: 0.2, end: 0.6},
    {text: 'um', start: 0.7, end: 0.95},
    {text: 'world.', start: 1.05, end: 1.5},
  ], 3, []);
  const found = findFillers(words, 'en');
  assert.equal(found.length, 1);
  assert.equal(found[0].text, 'um');

  // Without cutFillers: keeps single clip and flags filler issue
  const flagged = suggest(words, 3, [], '', {lang: 'en', cutFillers: false});
  assert.equal(flagged.clips.length, 1);
  assert.ok(flagged.issues.some(i => i.kind === 'filler'));

  // With cutFillers: splits around interior filler word
  const trimmed = suggest(words, 3, [], '', {lang: 'en', cutFillers: true});
  assert.equal(trimmed.clips.length, 2);
  assert.ok(trimmed.clips[0].end <= 0.7);
  assert.ok(trimmed.clips[1].start >= 0.95);

  // Leading filler does not create a silent stub clip before speech
  const leading = suggest(normalizeWords([
    {text: 'uh', start: 1.2, end: 1.4},
    {text: 'Start', start: 1.5, end: 1.9},
  ], 4, []), 4, [], '', {lang: 'en', cutFillers: true});
  assert.equal(leading.clips.length, 1);
  assert.ok(leading.clips[0].start >= 1.4);

  // Consecutive fillers separated by a pause do not leave a silent stub clip between them
  const consec = suggest(normalizeWords([
    {text: 'Start', start: 0.1, end: 0.4},
    {text: 'um', start: 0.5, end: 0.7},
    {text: 'uh', start: 1.1, end: 1.3},
    {text: 'End', start: 1.5, end: 1.9},
  ], 3, []), 3, [], '', {lang: 'en', cutFillers: true});
  assert.equal(consec.clips.length, 2);
  assert.ok(consec.clips[0].end <= 0.5);
  assert.ok(consec.clips[1].start >= 1.3);

  // All-filler transcript preserves a fallback clip instead of empty clips[]
  const allFillers = suggest(normalizeWords([
    {text: 'um', start: 0.5, end: 0.8},
    {text: 'uh', start: 1.0, end: 1.3},
  ], 3, []), 3, [], '', {lang: 'en', cutFillers: true});
  assert.equal(allFillers.clips.length, 1);
});

test('neural RNNoise voice profile resolves verified model and renders cleanly with FFmpeg arnndn', {skip: !hasFF}, async t => {
  assert.ok(Object.hasOwn(voices, 'neural'));
  const vf = voiceFilter('neural');
  assert.match(vf, /arnndn=m=/);
  assert.match(vf, /rnnoise-sh\.rnnn/);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-p3-rnn-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const src = path.join(tmp, 'voice.mp4');
  await videoAsync([
    '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=2',
    '-f', 'lavfi', '-i', 'sine=frequency=220:sample_rate=48000:duration=2',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '128k', src,
  ]);
  let p = init(path.join(tmp, 'proj'), src, {silent: true, fps: 30});
  p = update(p, {revision: p.edit.revision, mix: {voice: 'neural', lufs: -16}});
  p = approve(p, 'all', p.edit.revision);
  const qa = await render(p, 'hyperframes', false, null, {fast: true});
  assert.equal(qa.frames, 60);
  assert.equal(qa.audio.profile, 'neural');
});

test('local auto-reframe runs YuNet ONNX + saliency fallback and produces valid apply operations', {skip: !(hasFF && hasPy)}, async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-p3-reframe-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const src = path.join(tmp, 'wide.mp4');
  await videoAsync([
    '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=2',
    '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', src,
  ]);
  const proj = init(path.join(tmp, 'proj'), src, {silent: true, fps: 30});
  const res = reframe(proj, {fps: 2, smooth: 0.75, apply: true});
  assert.equal(res.model, 'yunet-onnx');
  assert.equal(res.shots.length, 1);
  assert.equal(res.shots[0].focus.length, 2);
  assert.ok(res.shots[0].focus[0] >= 0.15 && res.shots[0].focus[0] <= 0.85);
  assert.ok(res.shots[0].focus[1] >= 0.2 && res.shots[0].focus[1] <= 0.75);
  assert.equal(open(proj.root).edit.designs[res.shots[0].id].focus[0], res.shots[0].focus[0]);
});

test('local speaker diarization separates two distinct voices offline and ASS tints speakers', {skip: !hasPy}, () => {
  const script = [
    'import json, sys, numpy as np',
    'sys.path.insert(0, sys.argv[1])',
    'from transcribe import diarize_words',
    'sr = 16000',
    't = np.linspace(0, 1.0, sr, endpoint=False, dtype=np.float32)',
    'v1 = (0.5*np.sin(2*np.pi*130*t) + 0.3*np.sin(2*np.pi*260*t) + 0.15*np.sin(2*np.pi*390*t)).astype(np.float32)',
    'v2 = (0.4*np.sin(2*np.pi*340*t) + 0.35*np.sin(2*np.pi*1400*t) + 0.25*np.sin(2*np.pi*2800*t)).astype(np.float32)',
    'sil = np.zeros(int(0.5*sr), dtype=np.float32)',
    'audio = np.concatenate([v1, sil, v2, sil, v1, sil, v2])',
    'words = [',
    '  {"text":"Hi","start":0.05,"end":0.45},{"text":"there","start":0.5,"end":0.95},',
    '  {"text":"Hello","start":1.55,"end":1.95},{"text":"back","start":2.0,"end":2.45},',
    '  {"text":"Again","start":3.05,"end":3.45},{"text":"one","start":3.5,"end":3.95},',
    '  {"text":"Second","start":4.55,"end":4.95},{"text":"voice","start":5.0,"end":5.45},',
    ']',
    'out_w, speakers = diarize_words(audio, words, sr=sr)',
    'print(json.dumps({"speakers": speakers, "labels": [w["speaker"] for w in out_w], "sklearn": "sklearn" in sys.modules}))',
  ].join('\n');
  const parsed = JSON.parse(run(py, ['-c', script, app], app));
  assert.deepEqual(parsed.speakers, ['S1', 'S2']);
  assert.deepEqual(parsed.labels, ['S1', 'S1', 'S2', 'S2', 'S1', 'S1', 'S2', 'S2']);
  assert.equal(parsed.sklearn, false, 'Smart App Control can block scikit-learn, so speaker separation must not load it');

  // Verify ASS speaker tinting for S2 vs default S1
  const ass = buildAss({
    w: 1080, h: 1920, s: defaults,
    captions: [
      {text: 'Speaker one', startMs: 0, endMs: 900, size: 42, speaker: 'S1'},
      {text: 'Speaker two', startMs: 1000, endMs: 1900, size: 42, speaker: 'S2'},
    ],
  });
  assert.match(ass, /\\1c&H00FCD37D/);
  assert.doesNotMatch(ass.split('\n').find(l => l.includes('Speaker one')), /\\1c/);
});

test('local visual B-roll index caches incrementally, supports EN/PT search, and respects MCP privacy', {skip: !(hasFF && hasPy)}, async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-p3-broll-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const darkVid = path.join(tmp, 'night_sky.mp4');
  const brightVid = path.join(tmp, 'sunny_vertical.mp4');
  await videoAsync(['-f', 'lavfi', '-i', 'color=c=0x0b1a3a:s=640x360:r=30:d=1.5', '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', darkVid]);
  await videoAsync(['-f', 'lavfi', '-i', 'color=c=0xf5d76e:s=360x640:r=30:d=1.5', '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', brightVid]);

  const col = createCollection(tmp, 'BrollTest');
  const darkItem = await importMedia(col, 'night_sky.mp4', fs.createReadStream(darkVid));
  const brightItem = await importMedia(col, 'sunny_vertical.mp4', fs.createReadStream(brightVid));

  const idx1 = indexBroll(col);
  assert.equal(idx1.total, 2);
  assert.equal(idx1.analyzed, 2);

  // Second call must hit cache 100%
  const idx2 = indexBroll(col);
  assert.equal(idx2.analyzed, 0);
  assert.equal(idx2.cached, 2);

  // English search for dark blue horizontal
  const resEn = findBroll(col, 'dark blue horizontal');
  assert.equal(resEn.matches[0].id, darkItem.id);

  // Portuguese search for bright warm vertical ("claro quente vertical")
  const resPt = findBroll(col, 'claro quente vertical');
  assert.equal(resPt.matches[0].id, brightItem.id);

  // MCP collection privacy: shareText=false must omit filenames
  const dispatch = bridge(col, false, {shareText: false});
  await dispatch({jsonrpc: '2.0', id: 1, method: 'initialize', params: {}});
  await dispatch({jsonrpc: '2.0', method: 'notifications/initialized'});
  const mcpRes = await dispatch({
    jsonrpc: '2.0', id: 2, method: 'tools/call',
    params: {name: 'nooncut_find_broll', arguments: {query: 'dark horizontal', limit: 3}},
  });
  assert.equal(mcpRes.result.isError, undefined, mcpRes.result.content[0].text);
  const body = JSON.parse(mcpRes.result.content[0].text);
  assert.equal(body.matches[0].id, darkItem.id);
  assert.equal(body.matches[0].name, undefined);
  assert.ok(!mcpRes.result.content[0].text.includes('night_sky.mp4'));

  // MCP project scope privacy: nooncut_find_broll must be gated behind shareText=true
  const proj = init(path.join(tmp, 'proj'), darkVid, {silent: true, fps: 30});
  fs.copyFileSync(brightVid, proj.f('B-roll', 'client_secret_clip.mp4'));
  const projPrivate = bridge(proj.root, false, {shareText: false});
  await projPrivate({jsonrpc: '2.0', id: 1, method: 'initialize', params: {}});
  await projPrivate({jsonrpc: '2.0', method: 'notifications/initialized'});
  const privTools = (await projPrivate({jsonrpc: '2.0', id: 2, method: 'tools/list'})).result.tools.map(x => x.name);
  assert.equal(privTools.includes('nooncut_find_broll'), false);
  assert.equal(privTools.includes('nooncut_reframe'), true);

  // Invalid --speakers fails upfront
  assert.throws(() => init(path.join(tmp, 'bad-sp'), darkVid, {silent: true, speakers: 0}), /speakers/i);
  assert.throws(() => init(path.join(tmp, 'bad-sp2'), darkVid, {silent: true, speakers: 'abc'}), /speakers/i);
});
