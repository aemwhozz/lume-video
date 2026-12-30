import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {app,defaults,motions,effects,normalizeMotion,normalizeEffect,validStyle} from '../core.mjs';
import {treatment} from '../creative.mjs';
import {topics,guide,agentError} from '../agent.mjs';

test('canonical enums are English and legacy Portuguese values normalize seamlessly',()=>{
 assert.equal(defaults.motion,'rise');
 assert.deepEqual(motions,['rise','slide','dissolve','static']);
 assert.deepEqual(effects,['natural','zoom-in','zoom-out','contrast','mono']);
 assert.equal(normalizeMotion('subir'),'rise');
 assert.equal(normalizeMotion('deslizar'),'slide');
 assert.equal(normalizeMotion('dissolver'),'dissolve');
 assert.equal(normalizeMotion('fixo'),'static');
 assert.equal(normalizeEffect('aproximar'),'zoom-in');
 assert.equal(normalizeEffect('afastar'),'zoom-out');
 assert.equal(normalizeEffect('contraste'),'contrast');
 assert.equal(validStyle({...defaults,motion:'subir'}).motion,'rise');
 assert.equal(treatment({motion:'deslizar'}).motion,'slide');
});

test('English launchers, docs, and direction guide topic exist',()=>{
 for(const file of ['Open.cmd','open.mjs','Install.cmd','GUIDE.md','REFERENCES.md','tools/START-HERE.md']){
  assert.ok(fs.existsSync(path.join(app,file)),'missing '+file);
 }
 assert.ok(topics.includes('direction'));
 assert.match(guide('direction'),/brand|direction/i);
});

test('agentError classifies English and legacy error strings consistently',()=>{
 assert.equal(agentError(new Error('Stale revision. Run inspect.')).code,'STALE_REVISION');
 assert.equal(agentError(new Error('Approve cut first.')).code,'APPROVAL_REQUIRED');
 assert.equal(agentError(new Error('Anchor not found or ambiguous.')).code,'AMBIGUOUS_SELECTION');
 assert.equal(agentError(new Error('Missing B-roll media.')).code,'MEDIA_REQUIRED');
 assert.equal(agentError(new Error('Asset clip.mp4 is too short for b00001. Choose another range.')).code,'MEDIA_REQUIRED');
});

test('SKILL.md is lean and uses goal-based routing',()=>{
 const skill=fs.readFileSync(path.join(app,'lume-video','SKILL.md'),'utf8');
 assert.ok(skill.length<5500,'SKILL.md should stay lean (<5.5 KB), got '+skill.length);
 assert.match(skill,/Route by Objective/i);
 assert.match(skill,/--fast/);
});
