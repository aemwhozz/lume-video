// Draws several small pictures at once for a caller that has to wait for all of them.
// Started by refresh() in core.mjs with a list of FFmpeg arguments on stdin.
import fs from 'node:fs';
import {mapPool,videoAsync,workerCount} from './core.mjs';
const jobs=JSON.parse(fs.readFileSync(0,'utf8'));
await mapPool(jobs,workerCount,args=>videoAsync(args)).catch(err=>{console.error(err.message);process.exitCode=1});
