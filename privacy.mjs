import fs from 'node:fs';
import path from 'node:path';

// Child processes get operating-system settings, never a copy of the caller's environment.
const systemKeys=new Set(('PATH HOME USERPROFILE HOMEDRIVE HOMEPATH USER USERNAME TEMP TMP TMPDIR '+
 'SYSTEMROOT WINDIR COMSPEC PATHEXT PROGRAMFILES PROGRAMFILES(X86) PROGRAMW6432 PROGRAMDATA '+
 'LOCALAPPDATA APPDATA ALLUSERSPROFILE PUBLIC COMMONPROGRAMFILES COMMONPROGRAMFILES(X86) '+
 'NUMBER_OF_PROCESSORS PROCESSOR_ARCHITECTURE OS TZ LANG LANGUAGE LC_ALL LC_CTYPE LC_MESSAGES '+
 'DISPLAY WAYLAND_DISPLAY XDG_RUNTIME_DIR XDG_DATA_HOME XDG_CACHE_HOME XDG_CONFIG_HOME '+
 'DBUS_SESSION_BUS_ADDRESS XAUTHORITY FONTCONFIG_PATH SYSTEMDRIVE').split(' '));
export function childEnv(source=process.env,{engine=false}={}){
 const out={};
 for(const [key,value] of Object.entries(source)){
  const k=key.toUpperCase();
  if(systemKeys.has(k))out[k==='PATH'?'PATH':key]=value;
 }
 if(engine)for(const k of ['LUME_RUNTIME','LUME_CHROME','LUME_FONT_DIR'])if(source[k])out[k]=source[k];
 return {...out,HF_HUB_OFFLINE:'1',TRANSFORMERS_OFFLINE:'1',HF_HUB_DISABLE_TELEMETRY:'1',
  PYTHONNOUSERSITE:'1',PYTHONSAFEPATH:'1',PYTHONUTF8:'1',DO_NOT_TRACK:'1',LUME_NO_UPDATE_CHECK:'1',
  REMOTION_DISABLE_TELEMETRY:'1',HYPERFRAMES_NO_TELEMETRY:'1',HYPERFRAMES_NO_UPDATE_CHECK:'1'};
}
export function verifyRegistry(lock){
 if(!lock.packages||lock.lockfileVersion!==3)throw Error('Lockfile must use format version 3.');
 for(const [name,spec] of Object.entries(lock.packages)){
  if(!name)continue;
  const location=new URL(spec.resolved);
  if(location.origin!=='https://registry.npmjs.org'||location.username||location.password||
    !/^sha512-[A-Za-z0-9+/]{86}==$/.test(spec.integrity))throw Error('Unverified dependency origin or integrity.');
 }
}
export function privateDefaults(){
 if(process.platform!=='win32')process.umask(0o077);
}
export function scoped(root,...parts){
 // Containment also covers the nearest existing parent of a new output.
 let current=path.resolve(root);
 const check=(name,optional)=>{
  const stat=fs.lstatSync(name,{throwIfNoEntry:false});
  if(!stat&&optional)return false;
  if(!stat||stat.isSymbolicLink()||!(stat.isDirectory()||stat.isFile())||stat.isFile()&&stat.nlink!==1)
   throw Error('Use regular local files and folders without symlinks or hardlinks.');
  return true;
 };
 let exists=check(current,true);
 for(const item of parts){
  if(typeof item!=='string'||!item||item==='.'||item==='..'||/[\/\\:\x00-\x1f]/.test(item)||/[. ]$/.test(item))
   throw Error('Invalid project filename.');
  current=path.join(current,item);
  if(exists)exists=check(current,true);
 }
 return current;
}
export function requestAllowed(req,origin,prefix){
 const site=req.headers['sec-fetch-site'];
 // A top-level redirect from the desk to its editor stays on the loopback host.
 const navigation=req.headers['sec-fetch-mode']==='navigate'&&req.method==='GET';
 return !!origin&&req.socket.remoteAddress==='127.0.0.1'&&'http://'+req.headers.host===origin&&req.url.startsWith(prefix)
  &&(!req.headers.origin||req.headers.origin===origin)
  &&(!site||site==='same-origin'||site==='none'||(site==='same-site'&&navigation));
}
export function localHeaders(res){
 res.setHeader('Cache-Control','no-store');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('X-Frame-Options','DENY');
 res.setHeader('Cross-Origin-Resource-Policy','same-origin');
 res.setHeader('Cross-Origin-Opener-Policy','same-origin');
 res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=(), display-capture=(), usb=(), payment=()');
}
export function publicError(err){
 const msg=String(err?.message||'');
 if(err?.code==='ENOSPC')return 'Insufficient local disk space.';
 if(err?.code==='ENOENT')return 'File unavailable. Reopen the project.';
 const sensitive=/(?:[a-z]:[\\/]|\\\\|\/(?:home|Users|tmp|var|private|opt)\/)|https?:\/\/|(?:authorization|bearer|password|api[_-]?key|token)\b/i;
 if(err?.code||err instanceof SyntaxError||err instanceof TypeError||msg.length>400||/[\r\n]/.test(msg)||sensitive.test(msg))
  return 'Could not complete the operation. Check the project in local Nooncut.';
 return msg||'Operation unavailable.';
}
export const mediaFormats='mov,matroska,avi,mpegts,mpeg,mp3,aac,flac,ogg,wav,aiff,image2,jpeg_pipe,png_pipe,webp_pipe,tiff_pipe,bmp_pipe';
export const inputPolicy=['-protocol_whitelist','file','-format_whitelist',mediaFormats];
export const maxUpload=64*1024**3;
export function checkUploadSize(bytes){
 if(!Number.isSafeInteger(bytes)||bytes<0||bytes>maxUpload)throw Error('Maximum 64 GiB per file in the browser app. Use the CLI for larger originals.');
}
export function privacyInfo(checks=false){
 return {updates:checks?'daily':'manual',app:'127.0.0.1',mcp:{transport:'stdio',transports:['stdio','streamable-http'],default:'metadata',permissions:['--share-text','--share-media','--write']},
  handoff:{default:'chat',transcripts:'opt-in',local:'includes file names and local directory'},
  external:'The daily check asks GitHub for the latest version number and sends no project data. Installation, updates, web capture, remote reference analysis, authorized provider quotes and avatar services are separate choices.',
  retained:'Copies, previews, transcripts, notes and versions remain in the project. Excluding a clip does not erase it.',
  limitations:'This policy describes Nooncut. It cannot restrict a separate agent with shell or filesystem access, browser extensions, system sync or a compromised device.'};
}
