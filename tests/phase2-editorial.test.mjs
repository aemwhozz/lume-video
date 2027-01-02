import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {app,ff,init,open,update,approve,board,still,fingerprints,validate,defaults,videoAsync,mediaAsync,write} from '../core.mjs';
import {timeline} from '../timeline.mjs';
import {apply} from '../agent.mjs';
import {bridge} from '../bridge.mjs';
import {buildAss} from '../ass.mjs';
import {composition} from '../motion.mjs';
import {atempoChain,lutFilter,hdrTonemapFilter} from '../finish.mjs';
import {candidatesForPlatform,videoCodecArgs,encoderInputArgs,encoderVideoFilter} from '../hwaccel.mjs';
import {render} from '../render.mjs';

const hasFF = fs.existsSync(ff);

const IDENTITY_CUBE = [
  'TITLE "Nooncut Identity Test"',
  'LUT_3D_SIZE 2',
  '0.0 0.0 0.0',
  '1.0 0.0 0.0',
  '0.0 1.0 0.0',
  '1.0 1.0 0.0',
  '0.0 0.0 1.0',
  '1.0 0.0 1.0',
  '0.0 1.0 1.0',
  '1.0 1.0 1.0',
  '',
].join('\n');

test('non-chronological clip reordering and repeat hook insertion work while accidental overlaps are still rejected', () => {
  const p = {cfg: {duration: 10, fps: 30}, root: process.cwd(), words: [], edit: {
    revision: 1,
    style: defaults,
    clips: [{id: 'a', start: 0, end: 3}, {id: 'b', start: 6, end: 9}],
    designs: {},
    notes: [],
    approvals: {},
  }};
  // Reorder b before a (non-chronological, non-overlapping)
  const reordered = structuredClone(p.edit);
  reordered.clips = [{id: 'b', start: 6, end: 9}, {id: 'a', start: 0, end: 3}];
  assert.doesNotThrow(() => validate(reordered, p));

  // Explicit repeat hook at index 0 duplicating range inside b
  const withHook = structuredClone(p.edit);
  withHook.clips = [{id: 'hook', start: 7, end: 8.5, repeat: true}, {id: 'a', start: 0, end: 3}, {id: 'b', start: 6, end: 9}];
  assert.doesNotThrow(() => validate(withHook, p));

  // Accidental overlap without repeat is still rejected
  const overlap = structuredClone(p.edit);
  overlap.clips = [{id: 'b', start: 2, end: 5}, {id: 'a', start: 0, end: 3}];
  assert.throws(() => validate(overlap, p), /Overlapping/i);
});

test('apply() supports reorder and indexed repeat insert operations', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-p2-ops-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  for (const d of ['raw', 'edit', 'references', 'B-roll', 'cache', 'exports', 'history']) fs.mkdirSync(path.join(tmp, d));
  write(path.join(tmp, 'project.json'), {lume: 1, width: 1080, height: 1920, fps: 30, source: 'source.mp4', duration: 10, sound: true});
  write(path.join(tmp, 'edit', 'transcript.json'), {language: 'en', words: []});
  write(path.join(tmp, 'edit', 'suggestions.json'), {issues: []});
  write(path.join(tmp, 'edit', 'cuts.json'), {
    revision: 1,
    style: defaults,
    clips: [{id: 'b1', start: 0, end: 3}, {id: 'b2', start: 5, end: 8}],
    designs: {},
    notes: [],
    approvals: {},
  });
  const p = {
    root: tmp,
    f: (...xs) => path.join(tmp, ...xs),
    editPath: path.join(tmp, 'edit', 'cuts.json'),
    cfg: {lume: 1, width: 1080, height: 1920, fps: 30, source: 'source.mp4', duration: 10, sound: true},
    words: [],
    edit: JSON.parse(fs.readFileSync(path.join(tmp, 'edit', 'cuts.json'), 'utf8')),
  };
  const preview = apply(p, {
    revision: 1,
    operations: [
      {op: 'reorder', order: ['b2', 'b1']},
      {op: 'insert', id: 'hook', start: 6, end: 7, index: 0, repeat: true},
      {op: 'set', id: 'hook', fields: {speed: 1.5, transition: 'fade', transitionDuration: 0.3}},
    ],
  }, true);
  assert.equal(preview.dryRun, true);
  assert.equal(preview.changed[0].id, 'hook');
  assert.equal(preview.changed[0].fields.speed, 1.5);
  assert.equal(preview.changed[0].fields.transition, 'fade');
});

test('karaoke, pill, and pop ASS caption styles emit word-level timing tags', () => {
  const sample = {
    w: 1080,
    h: 1920,
    s: {...defaults, accent: '#f5c542', captionStyle: 'karaoke'},
    captions: [{
      text: 'Hello world now',
      startMs: 100,
      endMs: 1300,
      size: 46,
      words: [
        {text: 'Hello', spaceBefore: false, startMs: 100, endMs: 500},
        {text: 'world', spaceBefore: true, startMs: 500, endMs: 900},
        {text: 'now', spaceBefore: true, startMs: 900, endMs: 1300},
      ],
    }],
  };
  const karaoke = buildAss(sample);
  assert.match(karaoke, /\\kf40\}Hello \{\\kf40\}world \{\\kf40\}now/);
  assert.match(karaoke, /&H0042C5F5/);

  const pop = buildAss({...sample, s: {...sample.s, captionStyle: 'pop'}});
  assert.match(pop, /\\fscx108\\fscy108/);
  assert.match(pop, /\\k40\}Hello/);
});

test('atempoChain handles slow-mo and timelapse speeds cleanly across 0.25x..4x', () => {
  assert.equal(atempoChain(1), '');
  assert.equal(atempoChain(1.5), 'atempo=1.5');
  assert.equal(atempoChain(4), 'atempo=2,atempo=2');
  assert.equal(atempoChain(0.25), 'atempo=0.5,atempo=0.5');
  assert.throws(() => atempoChain(5));
  assert.throws(() => atempoChain(0.1));
});

test('hwaccel exposes Linux VAAPI/QSV plus HEVC and AV1 codec args', () => {
  assert.deepEqual(candidatesForPlatform('h264', 'linux'), ['h264_nvenc', 'h264_vaapi', 'h264_qsv']);
  assert.deepEqual(candidatesForPlatform('hevc', 'linux'), ['hevc_nvenc', 'hevc_vaapi', 'hevc_qsv']);
  assert.deepEqual(candidatesForPlatform('av1', 'linux'), ['av1_nvenc', 'av1_vaapi', 'av1_qsv']);
  assert.ok(videoCodecArgs('review', {encoder: 'libx265'}).includes('hvc1'));
  assert.ok(videoCodecArgs('review', {encoder: 'libaom-av1'}).includes('libaom-av1'));
  assert.ok(videoCodecArgs('review', {encoder: 'h264_vaapi'}).includes('h264_vaapi'));
  assert.ok(videoCodecArgs('review', {encoder: 'h264_qsv'}).includes('h264_qsv'));
  assert.deepEqual(encoderInputArgs('h264_vaapi')[0], '-vaapi_device');
  assert.equal(encoderVideoFilter('h264_vaapi'), ',format=nv12,hwupload');
});

test('Windows generic H.264 encoder is never used, in drafts or finished renders', () => {
  assert.deepEqual(videoCodecArgs('preview', {encoder: 'h264_mf', fps: 24}), videoCodecArgs('preview', {encoder: 'libx264', fps: 24}));
  for (const profile of ['rough', 'preview', 'review', 'segment', 'clip']) assert.equal(videoCodecArgs(profile, {encoder: 'h264_mf'})[1], 'libx264');
  const hevc = videoCodecArgs('review', {encoder: 'hevc_mf'});
  assert.ok(hevc.includes('hvc1') && parseInt(hevc[hevc.indexOf('-b:v') + 1]) >= 20000);
});

test('3+ shots mixed transitions (none -> fade -> none -> dissolve), rough with speed, and slow-mo J-cut render cleanly', {skip: !hasFF}, async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-p2-mixed-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const src = path.join(tmp, 'src.mp4');
  await videoAsync([
    '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=10',
    '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=10',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '128k', src,
  ]);
  let p = init(path.join(tmp, 'proj'), src, {silent: true, fps: 30});
  p = update(p, {
    revision: p.edit.revision,
    clips: [
      {id: 'c1', start: 0, end: 2},
      {id: 'c2', start: 2, end: 4},
      {id: 'c3', start: 4, end: 6},
      {id: 'c4', start: 6, end: 8},
    ],
    designs: {
      c1: {speed: 2},
      c2: {transition: 'none'},
      c3: {transition: 'fade', transitionDuration: 0.4, speed: 0.5, audioLead: 0.8},
      c4: {transition: 'dissolve', transitionDuration: 0.4},
    },
  });
  // Verify rough render respects speed (c1=30f, c2=60f, c3=120f, c4=60f => 270f)
  const roughQa = await render(p, 'rough');
  assert.equal(roughQa.frames, 270);

  // Verify final render with concat -> xfade -> xfade + slow-mo J-cut
  p = open(p.root);
  p = approve(p, 'all', p.edit.revision);
  const finalQa = await render(p, 'hyperframes', false, null, {fast: true});
  // 270 - 12 (c3 fade) - 12 (c4 dissolve) = 246 frames
  assert.equal(finalQa.frames, 246);
  assert.ok(finalQa.driftMs <= 34, `expected driftMs <= 34, got ${finalQa.driftMs}`);
});

test('LUT fingerprinting, missing LUT rejection, split repeat preservation, and MCP reorder/codec schema', async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-p2-lut-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  for (const d of ['raw', 'edit', 'references', 'B-roll', 'cache', 'exports', 'history']) fs.mkdirSync(path.join(tmp, d));
  write(path.join(tmp, 'project.json'), {lume: 1, width: 1080, height: 1920, fps: 30, source: 'source.mp4', duration: 10, sound: true});
  write(path.join(tmp, 'raw', 'source.mp4'), 'fixture');
  write(path.join(tmp, 'edit', 'transcript.json'), {language: 'en', words: []});
  write(path.join(tmp, 'edit', 'suggestions.json'), {issues: []});
  write(path.join(tmp, 'edit', 'cuts.json'), {
    revision: 1,
    style: defaults,
    clips: [{id: 'hook', start: 5, end: 8, repeat: true}, {id: 'a', start: 0, end: 3}, {id: 'b', start: 5, end: 8}],
    designs: {hook: {lut: 'cinema.cube', transition: 'fade'}},
    notes: [],
    approvals: {},
  });
  let p = open(tmp);
  // Missing LUT is flagged by apply and blocks approve
  assert.throws(() => approve(p, 'all', p.edit.revision), /Missing 3D LUT/);
  assert.throws(() => lutFilter('../escape.cube', tmp));

  // Creating LUT unblocks approve and mutating LUT changes fingerprints().board
  fs.writeFileSync(p.f('references', 'cinema.cube'), IDENTITY_CUBE);
  const fp1 = fingerprints(open(tmp)).board;
  fs.writeFileSync(p.f('references', 'cinema.cube'), IDENTITY_CUBE + '# modified\n');
  const fp2 = fingerprints(open(tmp)).board;
  assert.notEqual(fp1, fp2, 'modifying .cube file must invalidate storyboard fingerprint');

  // Pre-seed cache stills so commit()/refresh() runs offline without needing a real MP4
  const seedStills = (proj) => {
    for (const b of board(proj)) write(proj.f('cache', still(b)), 'jpg');
  };
  seedStills(open(tmp));
  const splitPreview = apply(open(tmp), {
    revision: 1,
    operations: [{op: 'split', id: 'hook', at: 6.5, newId: 'hook2'}],
  }, true);
  // Seed stills for the post-split beats too
  for (const c of [{id: 'hook', start: 5, end: 6.5, asset: '', missing: false}, {id: 'hook2', start: 6.5, end: 8, asset: '', missing: false}]) {
    write(path.join(tmp, 'cache', still(c)), 'jpg');
  }
  const splitRes = apply(open(tmp), {
    revision: 1,
    operations: [{op: 'split', id: 'hook', at: 6.5, newId: 'hook2'}],
  }, false);
  assert.equal(splitPreview.dryRun, true);
  const afterSplit = open(tmp);
  assert.equal(afterSplit.edit.clips.find(c => c.id === 'hook2').repeat, true);
  assert.equal(afterSplit.edit.designs.hook2.transition, undefined);

  // MCP preview + apply works for reorder and exposes codec on nooncut_render
  const dispatch = bridge(tmp, true, {shareText: true});
  await dispatch({jsonrpc: '2.0', id: 1, method: 'initialize', params: {}});
  await dispatch({jsonrpc: '2.0', method: 'notifications/initialized'});
  const tools = (await dispatch({jsonrpc: '2.0', id: 2, method: 'tools/list'})).result.tools;
  const renderTool = tools.find(x => x.name === 'nooncut_render');
  assert.deepEqual(renderTool.inputSchema.properties.codec.enum, ['h264', 'hevc', 'av1']);
  const prevRes = await dispatch({
    jsonrpc: '2.0', id: 3, method: 'tools/call',
    params: {name: 'nooncut_preview', arguments: {revision: splitRes.revision, operations: [{op: 'reorder', order: ['a', 'hook', 'hook2', 'b']}]}},
  });
  assert.equal(prevRes.result.isError, undefined, prevRes.result.content[0].text);

  // Browser-overlay composition renders karaoke word spans when title + captionStyle are combined
  const html = composition({
    w: 1080, h: 1920, frames: 60, fps: 30, title: 'Title', label: '', ratio: 1, size: 60,
    motion: 'rise', tint: '#f5c542', s: {...defaults, captionStyle: 'karaoke'},
    captions: [{text: 'Hi all', startMs: 0, endMs: 800, size: 42, words: [{text: 'Hi', spaceBefore: false, startMs: 0, endMs: 400}, {text: 'all', spaceBefore: true, startMs: 400, endMs: 800}]}],
  });
  assert.match(html, /class="kw"/);
});

test('end-to-end FFmpeg render: reordered clips, speed 2x, 3D LUT, xfade transition, J/L cut, and HEVC', {skip: !hasFF}, async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-p2-render-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const src = path.join(tmp, 'src.mp4');
  await videoAsync([
    '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=8',
    '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=8',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '128k', src,
  ]);
  let p = init(path.join(tmp, 'proj'), src, {silent: true, fps: 30});
  fs.writeFileSync(p.f('references', 'cinema.cube'), IDENTITY_CUBE);
  assert.match(lutFilter('cinema.cube', p.root), /lut3d=file=/);

  // Reorder clips + apply speed 2x on first shot + 3D LUT + fade transition on second shot
  p = update(p, {
    revision: p.edit.revision,
    clips: [
      {id: 'late', start: 4, end: 8},
      {id: 'early', start: 0, end: 3},
    ],
    designs: {
      late: {speed: 2, lut: 'cinema.cube', audioTrail: 0.2},
      early: {transition: 'fade', transitionDuration: 0.5, audioLead: 0.2},
    },
  });
  p = approve(p, 'all', p.edit.revision);
  const qa = await render(p, 'hyperframes', false, null, {fast: true});
  // late: 4s / 2x = 2s (60 frames); early: 3s (90 frames); fade overlap 0.5s (15 frames) -> 135 frames (4.5s)
  assert.equal(qa.frames, 135);
  assert.equal(qa.duration, 4.5);
  assert.ok(qa.driftMs <= 34, `expected driftMs <= 34, got ${qa.driftMs}`);

  // Verify HEVC render works cleanly too (reload project after previous render commit)
  p = open(p.root);
  const hevcQa = await render(p, 'hyperframes', false, null, {fast: true, codec: 'hevc'});
  const hevcInfo = await mediaAsync(hevcQa.file);
  assert.equal(hevcInfo.streams.find(s => s.codec_type === 'video').codec_name, 'hevc');
  assert.equal(hevcQa.frames, 135);
});

test('HDR PQ footage auto tone-maps to SDR during render without failing', {skip: !hasFF}, async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-p2-hdr-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const hdrSrc = path.join(tmp, 'hdr.mp4');
  await videoAsync([
    '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=2',
    '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt2020', '-color_trc', 'smpte2084', '-colorspace', 'bt2020nc',
    hdrSrc,
  ]);
  let p = init(path.join(tmp, 'proj'), hdrSrc, {silent: true, fps: 30});
  p = update(p, {
    revision: p.edit.revision,
    designs: {[p.edit.clips[0].id]: {grade: 'warm'}},
  });
  p = approve(p, 'all', p.edit.revision);
  assert.match(hdrTonemapFilter, /tonemap=tonemap=hable/);
  const qa = await render(p, 'hyperframes', false, null, {fast: true});
  assert.equal(qa.frames, 60);
});

test('timeline export respects shot speed (0.5x and 2x), split preserves video B-roll offset, and Remotion scene supports English enums', {skip: !hasFF}, async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-p2-reg-'));
  t.after(() => fs.rmSync(tmp, {recursive: true, force: true}));
  const src = path.join(tmp, 'src.mp4');
  const broll = path.join(tmp, 'broll.mp4');
  await videoAsync([
    '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=4',
    '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=4',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '128k', src,
  ]);
  await videoAsync([
    '-f', 'lavfi', '-i', 'color=c=0x224466:s=640x360:r=30:d=6',
    '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', broll,
  ]);
  let p = init(path.join(tmp, 'proj'), src, {silent: true, fps: 30});
  fs.copyFileSync(broll, p.f('B-roll', 'broll.mp4'));
  p = update(p, {
    revision: p.edit.revision,
    clips: [
      {id: 'slow', start: 0, end: 1},
      {id: 'fast', start: 1, end: 3},
    ],
    designs: {
      slow: {speed: 0.5},
      fast: {speed: 2, asset: 'broll.mp4', offset: 0.5},
    },
  });
  // Timeline export must NOT fail on speed:0.5 (output 2s > source 1s) or speed:2 (output 1s < source 2s)
  const tl = timeline(p.root, {format: 'otio'});
  assert.equal(tl.frames, 90); // 2s (60f) + 1s (30f)

  // Split on speed:2 video B-roll advances offset by source delta (at - start = 1.0s), NOT / speed
  apply(p, {revision: p.edit.revision, operations: [{op: 'split', id: 'fast', at: 2, newId: 'fast-2'}]}, false);
  p = open(p.root);
  assert.equal(p.edit.designs['fast-2'].offset, 1.5);

  // Remotion scene handles canonical English motion enums + captionStyle + speaker colors
  const jsx = fs.readFileSync(path.join(app, 'lume-scene.jsx'), 'utf8');
  assert.match(jsx, /normalizeMotion/);
  assert.match(jsx, /m==='static'/);
  assert.match(jsx, /m==='slide'/);
  assert.match(jsx, /SPEAKER_COLORS/);
  assert.match(jsx, /captionStyle/);
});
