import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {ff,init,open,update,replaceSource,approve,board,outputTimes,outputBoard,summary,suggest,still,defaults,videoAsync,video,write,chrome,playwright} from '../core.mjs';
import {apply,inspect} from '../agent.mjs';
import {align} from '../extras.mjs';
import {indexBroll} from '../broll.mjs';
import {buildAss} from '../ass.mjs';
import {measure,preview} from '../preview.mjs';
import {shapes} from '../layouts.mjs';
import {working} from '../tidy.mjs';
import {render} from '../render.mjs';
import {audit} from '../audit.mjs';
import {serve, stream} from '../server.mjs';
import {timeline} from '../timeline.mjs';
import {otio, fcpxml, premiere} from '../interchange.mjs';

const hasFF = fs.existsSync(ff);
const needsBrowser = {skip: !hasFF || !chrome || !fs.existsSync(chrome)};
const temp = (t, name) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nooncut-reg-' + name + '-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  return dir;
};
// In-memory project: enough for planning code that never touches media.
const memory = (clips, designs = {}, more = {}) => ({
  root: process.cwd(), words: [], cfg: {duration: 20, fps: 30, width: 1080, height: 1920},
  edit: {revision: 1, style: defaults, clips, designs, notes: [], approvals: {}, ...more},
});
// Project on disk with placeholder media and pre-made stills.
function fixture(dir, clips, designs = {}, more = {}) {
  for (const d of ['raw', 'edit', 'references', 'B-roll', 'cache', 'exports', 'history']) fs.mkdirSync(path.join(dir, d));
  write(path.join(dir, 'project.json'), {lume: 1, width: 1080, height: 1920, fps: 30, source: 'source.mp4', duration: 20, sound: true});
  write(path.join(dir, 'raw', 'source.mp4'), 'fixture');
  write(path.join(dir, 'edit', 'transcript.json'), {language: 'en', words: []});
  write(path.join(dir, 'edit', 'suggestions.json'), {issues: []});
  write(path.join(dir, 'edit', 'cuts.json'), {revision: 1, style: defaults, clips, designs, notes: [], approvals: {}, ...more});
  return open(dir);
}
const footage = (file, size, seconds, color = null) => videoAsync([
  '-f', 'lavfi', '-i', color ? `color=c=${color}:s=${size}:r=30:d=${seconds}` : `testsrc2=s=${size}:r=30:d=${seconds}`,
  '-f', 'lavfi', '-i', `sine=frequency=440:sample_rate=48000:duration=${seconds}`,
  '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', file,
]);

test('silent footage never ends in an unusably short clip', () => {
  assert.deepEqual(suggest([], 7.02, []).clips, [{id: 'v0', start: 0, end: 7.02}]);
  assert.equal(suggest([], 14.5, []).clips.length, 3);
});

test('reported duration and shot times account for transition overlaps', t => {
  const clips = [{id: 'a', start: 0, end: 2}, {id: 'b', start: 2, end: 4}, {id: 'c', start: 4, end: 6}];
  const designs = {b: {transition: 'fade', transitionDuration: .5}, c: {transition: 'dissolve', transitionDuration: 1}};
  const p = fixture(temp(t, 'times'), clips, designs);
  const times = outputTimes(board(p), 30);
  assert.deepEqual(times.overlaps, [0, 15, 30]);
  assert.equal(times.frames, 135);
  assert.deepEqual(outputBoard(p).map(b => b.at), [0, 1.5, 2.5]);
  assert.deepEqual(board(p).map(b => b.frame), [0, 60, 120], 'rough cuts and NLE timelines stay contiguous');
  assert.equal(summary(p).seconds, 4.5);
  const seen = inspect(p);
  assert.equal(seen.seconds, 4.5);
  assert.deepEqual(seen.shots.map(b => b.at), [0, 1.5, 2.5]);
});

test('splitting a shot moves its L-cut tail to the second half', t => {
  const p = fixture(temp(t, 'split'), [{id: 'a', start: 0, end: 4}], {a: {audioLead: .2, audioTrail: .4}});
  const r = apply(p, {revision: 1, operations: [{op: 'split', id: 'a', at: 2, newId: 'z'}]}, true);
  const fields = Object.fromEntries(r.changed.map(b => [b.id, b.fields]));
  assert.equal(fields.a.audioTrail, undefined);
  assert.equal(fields.a.audioLead, .2);
  assert.equal(fields.z.audioTrail, .4);
  assert.equal(fields.z.audioLead, undefined);
});

test('music alignment follows shot speed and reordered sources', t => {
  // Shot a lasts 2 s on screen at 2x, so the beat at 2.1 s needs 0.2 s more source.
  const fast = fixture(temp(t, 'align'), [{id: 'a', start: 0, end: 4}, {id: 'b', start: 6, end: 9}], {a: {speed: 2}}, {
    score: {file: 'track-0123456789abcdef.mp3', gain: -16, offset: 0, beats: [2.1]},
  });
  fs.writeFileSync(fast.f('references', 'track-0123456789abcdef.mp3'), 'fixture');
  for (const c of [{id: 'a', start: 0, end: 4.2}, {id: 'b', start: 6, end: 9}]) write(fast.f('cache', still({...c, asset: '', missing: false})), 'jpg');
  const r = align(fast, 1);
  assert.deepEqual(r.changes, [{id: 'a', old: 4, end: 4.2}]);
  // The next shot in the edit is far away in the source, but the one it would run into is not.
  const moved = memory([{id: 'a', start: 0, end: 2}, {id: 'c', start: 8, end: 10}, {id: 'b', start: 2, end: 4}], {}, {score: {beats: [2.1]}});
  assert.deepEqual(align(moved, 1).changes, []);
});

test('ASS captions wrap inside the margins instead of running past them', () => {
  assert.match(buildAss({w: 1080, h: 1920, s: defaults, captions: []}), /WrapStyle: 0/);
});

test('media responses support suffix ranges and empty files', async t => {
  const dir = temp(t, 'range'), file = path.join(dir, 'a.mp4'), empty = path.join(dir, 'b.mp4');
  fs.writeFileSync(file, '0123456789'); fs.writeFileSync(empty, '');
  const server = http.createServer((req, res) => stream(req, res, req.url === '/empty' ? empty : file));
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(() => server.close());
  const get = async (url, range) => {
    const r = await fetch('http://127.0.0.1:' + server.address().port + url, {headers: {...(range ? {Range: range} : {}), Connection: 'close'}});
    return [r.status, await r.text(), r.headers.get('content-range')];
  };
  assert.deepEqual(await get('/', 'bytes=-3'), [206, '789', 'bytes 7-9/10']);
  assert.deepEqual(await get('/', 'bytes=-50'), [206, '0123456789', 'bytes 0-9/10']);
  assert.deepEqual(await get('/', 'bytes=2-4'), [206, '234', 'bytes 2-4/10']);
  assert.equal((await get('/', 'bytes=-'))[0], 416);
  assert.equal((await get('/', 'bytes=10-'))[0], 416);
  assert.deepEqual(await get('/empty'), [200, '', null]);
});

test('audio-only containers are refused with a readable message', {skip: !hasFF}, t => {
  const dir = temp(t, 'novideo'), file = path.join(dir, 'voice.mp4');
  video(['-f', 'lavfi', '-i', 'sine=d=1', '-c:a', 'aac', file]);
  assert.throws(() => init(path.join(dir, 'p'), file, {silent: true}), /no video track/);
});

test('safe-area check reserves the entry travel of a rising title', needsBrowser, async t => {
  const browser = await playwright().launch({executablePath: chrome});
  t.after(() => browser.close());
  const page = await browser.newPage();
  const p = memory([{id: 'a', start: 0, end: 2}]);
  // One line of title that rests just inside the lower edge of its box.
  const run = async (motion, top) => (await measure(page, p, {...board(p)[0], title: 'Eclipse', motion},
    {...shapes.reels, top, bottom: 40, shots: {a: {placement: 'top', focal: {x: .5, y: .5}}}})).includes('title');
  let edge = null;
  for (let top = 30; top < 58 && edge === null; top += .5) if (!await run('static', top) && await run('rise', top)) edge = top;
  assert.ok(edge !== null, 'a rising title needs more room than a static one');
});

test('still preview grades with the project LUT', needsBrowser, async t => {
  const dir = temp(t, 'lut'), src = path.join(dir, 'src.mp4');
  await footage(src, '1080x1920', 2);
  let p = init(path.join(dir, 'p'), src, {silent: true, fps: 30, target: 'instagram-reels'});
  fs.writeFileSync(p.f('references', 'x.cube'), 'LUT_3D_SIZE 2\n0 0 0\n1 0 0\n0 1 0\n1 1 0\n0 0 1\n1 0 1\n0 1 1\n1 1 1\n');
  const id = p.edit.clips[0].id;
  p = update(p, {revision: p.edit.revision, designs: {[id]: {lut: 'x.cube', speed: 2}}});
  const r = await preview(p, 'instagram-reels', id);
  assert.ok(fs.statSync(p.f('cache', r.filename)).size > 0);
});

test('rough cuts follow a new focal point', {skip: !hasFF}, async t => {
  const dir = temp(t, 'focus'), src = path.join(dir, 'src.mp4');
  await footage(src, '1280x720', 2);
  let p = init(path.join(dir, 'p'), src, {silent: true, fps: 30, target: 'instagram-reels', size: '1080x1920'});
  const id = p.edit.clips[0].id;
  p = update(p, {revision: p.edit.revision, designs: {[id]: {focus: [.2, .5]}}});
  const left = await render(p, 'rough');
  p = update(p, {revision: p.edit.revision, designs: {[id]: {focus: [.8, .5]}}});
  const right = await render(p, 'rough');
  assert.equal(right.rendered, 1);
  assert.notEqual(left.sha, right.sha);
});

test('loud mixes stay below the limiter ceiling, and review timing honours overlaps', {skip: !hasFF}, async t => {
  const dir = temp(t, 'mix'), src = path.join(dir, 'src.mp4'), loud = path.join(dir, 'loud.wav');
  await footage(src, '640x360', 4);
  await videoAsync(['-f', 'lavfi', '-i', 'sine=frequency=300:sample_rate=48000:duration=4', '-af', 'volume=8', loud]);
  let p = init(path.join(dir, 'p'), src, {silent: true, fps: 30});
  fs.copyFileSync(loud, p.f('references', 'loud.wav'));
  p = update(p, {
    revision: p.edit.revision,
    clips: [{id: 'a', start: 0, end: 2}, {id: 'b', start: 2, end: 4}],
    designs: {b: {transition: 'fade', transitionDuration: .5, audioLead: .2}},
    audioTracks: [{id: 'l', asset: 'loud.wav', at: 0}],
  });
  p = approve(p, 'all', p.edit.revision);
  // The mix before AAC is measured below, so the cache is held as it is.
  const release = working(p), qa = await render(p, 'hyperframes', false, null, {fast: true});
  release();
  assert.equal(qa.duration, summary(open(p.root)).seconds);
  assert.deepEqual(qa.joins.map(x => x.at), [0, 1.5]);
  const mixes = fs.readdirSync(p.f('cache')).filter(f => /^mt-audio-.*\.wav$/.test(f));
  assert.equal(mixes.length, 1);
  const pcm = video(['-i', p.f('cache', mixes[0]), '-f', 'f32le', 'pipe:1'], undefined, true);
  let peak = 0;
  for (let i = 0; i + 4 <= pcm.length; i += 4) peak = Math.max(peak, Math.abs(pcm.readFloatLE(i)));
  assert.ok(peak > .8 && peak <= .96, 'peak ' + peak);
  assert.equal(audit(open(p.root), 'review').seconds, 3.5);
});

test('B-roll keeps its offset in stills and its rotation in the index', {skip: !hasFF}, async t => {
  const dir = temp(t, 'broll'), src = path.join(dir, 'src.mp4');
  await footage(src, '640x360', 2);
  let p = init(path.join(dir, 'p'), src, {silent: true, fps: 30});
  await footage(p.f('B-roll', 'long.mp4'), '640x360', 4);
  const flat = path.join(dir, 'flat.mp4');
  await footage(flat, '640x360', 1);
  await videoAsync(['-display_rotation', '90', '-i', flat, '-c', 'copy', p.f('B-roll', 'phone.mp4')]);
  const id = p.edit.clips[0].id, shot = offset => {
    p = update(p, {revision: p.edit.revision, designs: {[id]: {asset: 'long.mp4', offset}}});
    return fs.readFileSync(p.f('cache', still(board(p)[0])));
  };
  assert.notDeepEqual(shot(0), shot(1.5));
  assert.ok(shot(90).length, 'an offset past the end still produces a picture');
  indexBroll(p.root);
  const index = JSON.parse(fs.readFileSync(p.f('cache', 'broll-index.json'), 'utf8'));
  assert.equal(index.entries['phone.mp4'].orientation, 'vertical');
});

test('timeline export tolerates an overlay longer than its media, as the render does', {skip: !hasFF}, async t => {
  const dir = temp(t, 'overlay'), src = path.join(dir, 'src.mp4');
  await footage(src, '640x360', 3);
  let p = init(path.join(dir, 'p'), src, {silent: true, fps: 30});
  await footage(p.f('B-roll', 'short.mp4'), '320x180', 1, 'red');
  p = update(p, {revision: p.edit.revision, overlays: [{id: 'o', asset: 'short.mp4', start: .5, end: 2.5}]});
  const r = timeline(p.root, {format: 'premiere'});
  const t0 = JSON.parse(fs.readFileSync(path.join(r.folder, 'timeline.json'), 'utf8'));
  assert.equal(t0.tracks.find(x => /Overlays/.test(x.name)).clips[0].frames, 30);
  assert.equal(t0.overlays[0].id, 'o');
  assert.ok(r.warnings.some(w => /Overlays keep their position/.test(w)));
});

// One RGB frame, small enough to compare by mean absolute difference.
const rgb = (args, vf) => video([...args, '-frames:v', '1', '-vf', (vf ? vf + ',' : '') + 'scale=160:90:flags=area,format=rgb24', '-f', 'rawvideo', 'pipe:1'], undefined, true);
const at = (file, frame) => ['-ss', Math.max(0, (frame - .25) / 30), '-i', file];
const distance = (a, b) => { assert.equal(a.length, b.length); let n = 0; for (let i = 0; i < a.length; i++) n += Math.abs(a[i] - b[i]); return n / a.length; };
const exported = r => {
  const t = JSON.parse(fs.readFileSync(path.join(r.folder, 'timeline.json'), 'utf8'));
  const track = name => t.tracks.find(x => x.name.endsWith(name))?.clips || [];
  // Where a clip shows a given sequence frame.
  const pick = (clip, frame) => at(path.join(r.folder, 'media', clip.file), clip.inPoint + frame - clip.at);
  return {t, track, pick};
};

test('timeline transitions and overlays match the Nooncut render', {skip: !hasFF}, async t => {
  const dir = temp(t, 'nle'), src = path.join(dir, 'src.mp4');
  await footage(src, '640x360', 8);
  let p = init(path.join(dir, 'p'), src, {silent: true, fps: 30});
  await footage(p.f('B-roll', 'red.mp4'), '320x180', 2, 'red');
  const still = {motion: 'static'};
  p = update(p, {
    revision: p.edit.revision,
    clips: [{id: 'a', start: 0, end: 2}, {id: 'b', start: 4, end: 6}, {id: 'c', start: 2, end: 4}],
    designs: {a: still, b: {...still, transition: 'fade', transitionDuration: .5}, c: {...still, transition: 'wipeleft', transitionDuration: .5}},
    overlays: [{id: 'o', asset: 'red.mp4', start: .2, end: 1.2, x: .8, y: .1, width: .4, height: .3, opacity: .5}],
  });
  p = approve(p, 'all', p.edit.revision);
  const review = await render(p, 'hyperframes', false, null, {fast: true});
  const file = fs.readdirSync(p.f('exports')).filter(f => /^review-.*\.mp4$/.test(f)).map(f => p.f('exports', f))[0];
  const out = exported(timeline(p.root, {format: 'all', handles: .5}));
  assert.equal(out.t.frames, 150);
  assert.equal(out.t.seconds, review.duration);
  assert.deepEqual(out.t.transitions.map(x => [x.id, x.frame, x.frames, x.rendered]), [['b', 45, 15, false], ['c', 90, 15, true]]);
  const [a, b, c] = out.track('Picture');
  assert.deepEqual([a, b, c].map(x => [x.at, x.frames]), [[0, 52], [52, 45], [97, 53]]);
  // Plain picture on both sides of the joins.
  for (const [clip, frame] of [[a, 42], [b, 70], [c, 120]]) {
    const d = distance(rgb(out.pick(clip, frame)), rgb(at(file, frame)));
    assert.ok(d < 6, 'frame ' + frame + ' differs by ' + d);
  }
  // The wipe is rendered with the same progress as the film.
  const [wipe] = out.track('Transitions');
  for (const frame of [90, 97, 104]) {
    const d = distance(rgb(out.pick(wipe, frame)), rgb(at(file, frame)));
    assert.ok(d < 6, 'wipe frame ' + frame + ' differs by ' + d);
  }
  // The overlay sits in its box, cropped by the canvas and half transparent.
  const [pip] = out.track('Overlays'), frame = 15;
  const mixed = video([...out.pick(a, frame), ...out.pick(pip, frame), '-filter_complex', '[0:v][1:v]overlay,scale=160:90:flags=area,format=rgb24', '-frames:v', '1', '-f', 'rawvideo', 'pipe:1'], undefined, true);
  const real = rgb(at(file, frame)), bare = rgb(out.pick(a, frame));
  assert.ok(distance(mixed, real) < 6, 'overlay differs by ' + distance(mixed, real));
  assert.ok(distance(bare, real) > 6, 'the comparison notices a missing overlay');
  // A media file carries the frames a native dissolve needs on each side.
  const [, dissolve] = otio(out.t, null).tracks.children[0].children;
  assert.equal(dissolve.OTIO_SCHEMA, 'Transition.1');
  assert.deepEqual([dissolve.in_offset.value, dissolve.out_offset.value], [7, 8]);
  assert.match(fcpxml(out.t, dir), /<transition name="Cross Dissolve" offset="45\/30s" duration="15\/30s"\/>\n<asset-clip [^>]*offset="52\/30s"/);
  const xml = premiere(out.t, dir);
  assert.match(xml, /<start>0<\/start><end>-1<\/end>/);
  assert.match(xml, /<transitionitem><start>45<\/start><end>60<\/end><alignment>center<\/alignment>/);
  assert.match(xml, /<start>-1<\/start><end>97<\/end>/);
  assert.equal((xml.match(/<transitionitem>/g) || []).length, 1);
});

test('timeline dialogue keeps J-cuts, L-cuts and crossfades on free tracks', {skip: !hasFF}, async t => {
  const dir = temp(t, 'jl'), src = path.join(dir, 'src.mp4');
  await footage(src, '320x240', 8);
  let p = init(path.join(dir, 'p'), src, {silent: true, fps: 30});
  await footage(p.f('B-roll', 'blue.mp4'), '320x240', 3, 'blue');
  p = update(p, {
    revision: p.edit.revision,
    clips: [{id: 'a', start: 0, end: 2}, {id: 'b', start: 2, end: 4}, {id: 'c', start: 4, end: 6}],
    designs: {a: {audioTrail: .5}, b: {audioLead: .2, asset: 'blue.mp4'}, c: {transition: 'fade', transitionDuration: 1}},
  });
  const {t: out, track} = exported(timeline(p.root, {format: 'premiere'}));
  const voices = out.tracks.filter(x => /Dialogue/.test(x.name)).flatMap(x => x.clips.map(c => [x.name.at(-1), c.id, c.at, c.frames, c.sourceStart]));
  assert.deepEqual(voices, [['d', 'a', 0, 75, 0], ['d', 'c', 90, 60, 4], ['2', 'b', 54, 66, 1.8]]);
  // B-roll on one side only: the join is rendered from what is on screen.
  assert.equal(out.transitions[0].rendered, true);
  assert.equal(track('Transitions')[0].frames, 30);
  assert.deepEqual(track('B-roll').map(c => [c.at, c.frames]), [[60, 45]]);
});

test('timeline notes follow the shot that contains them', t => {
  const p = fixture(temp(t, 'notes'), [{id: 'a', start: 0, end: 2}, {id: 'b', start: 2, end: 4}], {}, {
    notes: [{source: 3, beat: 'a', text: 'moved'}, {source: 1, beat: 'a', text: 'kept'}, {source: 9, beat: 'b', text: 'cut out'}],
  });
  assert.deepEqual(timeline(p.root, {format: 'otio', notes: true, 'dry-run': true}).markers, [{frame: 30, text: 'kept'}, {frame: 90, text: 'moved'}]);
});

test('a request still uploading cannot change the project while another one works', {skip: !hasFF}, async t => {
  const dir = temp(t, 'busy'), src = path.join(dir, 'src.mp4');
  await footage(src, '320x240', 2);
  const p = init(path.join(dir, 'p'), src, {silent: true, fps: 30}), revision = p.edit.revision;
  const server = serve(p, {quiet: true});
  await new Promise(r => server.on('listening', r));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const url = server.localURL, headers = {Origin: new URL(url).origin, 'Content-Type': 'application/json'};
  const {clips, notes, designs, style} = p.edit;
  const slow = JSON.stringify({revision, clips, notes: [{source: 0, beat: clips[0].id, text: 'late'}], designs, style});
  let req;
  const late = new Promise((resolve, reject) => {
    req = http.request(url + 'save', {method: 'POST', headers}, res => {
      let body = ''; res.on('data', x => body += x); res.on('end', () => resolve([res.statusCode, body]));
    });
    req.on('error', reject);
  });
  // The first half arrives while the server is idle.
  await new Promise(r => req.write(slow.slice(0, 20), r));
  await new Promise(r => setTimeout(r, 150));
  const work = fetch(url + 'timeline', {method: 'POST', headers, body: JSON.stringify({revision, format: 'otio', handles: 0})});
  while (!server.isBusy()) await new Promise(r => setTimeout(r, 5));
  req.end(slow.slice(20));
  const [status, body] = await late;
  assert.equal(status, 409);
  assert.match(body, /A renderizar/);
  assert.equal((await work).status, 200);
  assert.equal(open(p.root).edit.revision, revision);
});

test('editor trims, word cuts and splits keep B-roll in sync', needsBrowser, async t => {
  const dir = temp(t, 'editor'), src = path.join(dir, 'src.mp4'), words = path.join(dir, 'words.json');
  await footage(src, '640x360', 8);
  write(words, {language: 'en', words: [['One', .2, .8], ['two', 1.5, 2], ['three.', 3, 3.6]].map(([text, start, end]) => ({text, start, end}))});
  let p = init(path.join(dir, 'p'), src, {words, fps: 30});
  await footage(p.f('B-roll', 'b.mp4'), '320x180', 8, 'blue');
  p = update(p, {revision: p.edit.revision, clips: [{id: 'a', start: 0, end: 4}, {id: 'z', start: 6, end: 8}], designs: {a: {asset: 'b.mp4', offset: 1, tint: '#112233'}}, notes: [{beat: 'a', source: 3, text: 'n'}]});
  const server = serve(p, {quiet: true});
  await new Promise(r => server.on('listening', r));
  const browser = await playwright().launch({executablePath: chrome});
  t.after(async () => { await browser.close(); server.closeAllConnections(); server.close(); });
  const page = await browser.newPage({viewport: {width: 1440, height: 920}}), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(server.localURL);
  await page.locator('[data-tab=cut]').click();
  await page.waitForSelector('.word');
  const state = () => page.evaluate(() => ({clips: e.clips, designs: e.designs, notes: e.notes}));
  // Remove the word in the middle: the second half keeps the look and moves on in the B-roll.
  await page.evaluate(() => toggle(data.words[1]));
  let s = await state();
  const half = s.clips.find(c => c.start === 2);
  assert.deepEqual([s.designs[half.id].offset, s.designs[half.id].tint, s.notes[0].beat], [3, '#112233', half.id]);
  await page.locator('#undo').click();
  // Drag the left edge out and back in.
  const box = await page.locator('.handle.left').first().boundingBox(), track = await page.locator('#track').boundingBox();
  const y = box.y + 10, x = box.x + 3, second = track.width / 8;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + second, y, {steps: 4});
  s = await state();
  assert.ok(s.clips[0].start > .5);
  assert.ok(Math.abs(s.designs.a.offset - 1 - s.clips[0].start) < .002, 'offset ' + s.designs.a.offset + ' start ' + s.clips[0].start);
  await page.mouse.move(track.x, y, {steps: 4}); await page.mouse.up();
  s = await state();
  assert.deepEqual([s.clips[0].start, s.designs.a.offset], [0, 1]);
  assert.deepEqual(errors, []);
});

test('a new take replaces the footage inside the same project', {skip: !hasFF}, async t => {
  const dir = temp(t, 'take'), one = path.join(dir, 'one.mp4'), two = path.join(dir, 'two.mp4'), short = path.join(dir, 'short.mp4');
  await footage(one, '640x360', 4); await footage(two, '640x360', 4, 'blue'); await footage(short, '640x360', 1);
  const root = path.join(dir, 'p');
  init(root, one, {fps: 30, size: '640x360'});
  let p = open(root);
  p = apply(p, {revision: p.edit.revision, operations: [{op: 'set', id: p.edit.clips[0].id, fields: {captionStyle: 'pop', title: 'Kept'}}]}, false);
  p = open(root);
  const before = p.edit, old = p.cfg.sha;
  assert.throws(() => apply(open(root), {revision: before.revision, operations: [{op: 'set', id: before.clips[0].id, fields: {captionStyle: 'neon'}}]}, false), /captionStyle/);
  assert.throws(() => replaceSource(open(root), short), /Shorten the edit/);
  assert.equal(open(root).cfg.sha, old, 'a refused take changes nothing');
  replaceSource(open(root), two, before.revision);
  const now = open(root);
  assert.notEqual(now.cfg.sha, old);
  assert.equal(now.edit.revision, before.revision + 1);
  assert.deepEqual(now.edit.clips, before.clips);
  assert.equal(now.edit.designs[before.clips[0].id].captionStyle, 'pop');
  assert.ok(fs.readdirSync(now.f('raw')).some(f => f.startsWith('previous-001.')), 'the old take is kept');
  assert.throws(() => replaceSource(open(root), one, before.revision), /Stale/);
});
