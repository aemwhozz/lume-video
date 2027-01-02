#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const cmd=process.argv[2];
if(cmd==='setup'||cmd==='install'){
 await import('./engine/install.mjs');
}else{
 const installed=path.join(os.homedir(),process.platform==='win32'?'AppData/Local/LumeVideo/app/nooncut.mjs':'.local/share/lume-video/app/nooncut.mjs');
 if(fs.existsSync(installed))await import(pathToFileURL(installed).href);
 else if(!cmd||['help','--help','version','--version'].includes(cmd))await import('./engine/nooncut.mjs');
 else{console.error('Run "nooncut setup" or Install.cmd in the extracted folder first.');process.exitCode=1}
}
