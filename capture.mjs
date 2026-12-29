import fs from 'node:fs';
import path from 'node:path';
import {hash,check,chrome,playwright,video,input,digest,media,sec} from './core.mjs';

export function address(value,allowWeb){
 let u;
 try{u=new URL(value)}catch{throw Error('Fornece um URL de demonstração válido.')}
 check(!u.username&&!u.password&&((['localhost','127.0.0.1','[::1]'].includes(u.hostname)&&['http:','https:'].includes(u.protocol))||(u.protocol==='https:'&&allowWeb)),'Usa localhost ou autoriza explicitamente uma origem HTTPS com --allow-web.');
 return u;
}
export function demoURL(key,opt){
 return address(/^env:LUME_DEMO_[A-Z0-9_]+$/.test(key)?process.env[key.slice(4)]:key,opt['allow-web']);
}
export function rectangle(a){
 return Array.isArray(a)&&a.length===4&&a.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&a[2]>0&&a[3]>0&&a[0]+a[2]<=1.00001&&a[1]+a[3]<=1.00001;
}
export function source(dir,name){
 check(typeof name==='string'&&/^[^\\/:*?"<>|\x00-\x1f]+\.(?:png|jpg|jpeg|webp|mp4|mov|webm|mkv|wav|flac|m4a|mp3|aac|ogg)$/i.test(name),'Usa um nome de ficheiro simples junto do plano.');
 const file=path.join(dir,name);
 check(fs.statSync(file).isFile()&&path.dirname(fs.realpathSync(file))===fs.realpathSync(dir),'O ficheiro deve pertencer à pasta do plano.');
 return file;
}
export function validateStep(step,duration,last){
 check(step&&Number.isFinite(step.at)&&step.at>=0&&step.at<duration&&step.at>last,'Ordena as ações por segundo dentro do plano.');
 check(['click','fill','type','select','hover','scroll','enter','wait'].includes(step.op)&&typeof step.selector==='string'&&step.selector.length>0,'Ação ou seletor em falta.');
 if(['fill','type','select'].includes(step.op))check(typeof step.value==='string'&&step.value.length<=300,'Valor em falta ou demasiado longo.');
 if(step.record!==undefined)check(Number.isFinite(step.record)&&step.record>0&&step.record<=duration-step.at,'Janela de gravação inválida.');
}
function captureMedia(scene,dir,out){
 const src=source(dir,scene.media),still=/\.(png|webp|jpe?g)$/i.test(src),fps=30;
 const m=media(src).streams.find(s=>s.codec_type==='video');
 check(m&&(!scene.offset||(!still&&Number.isFinite(scene.offset)&&scene.offset>=0)),'Imagem ou vídeo inválido.');
 const count=still?1:Math.round(fps*scene.duration);
 const prefix='m'+hash(scene.id).slice(0,20)+'-';
 video([...(still?[]:['-ss',scene.offset||0]),...input(src),'-vf','fps='+fps+',scale=iw*sar:ih,setsar=1','-frames:v',count,'-q:v',1,'-start_number',0,prefix+'%05d.jpg'],out);
 return Array.from({length:count},(_,i)=>{
  const file=prefix+String(i).padStart(5,'0')+'.jpg';
  check(fs.existsSync(path.join(out,file)),'Faltam imagens em '+scene.id+'. Verifica a duração do original.');
  return {at:sec(i/fps),file,sha:digest(path.join(out,file))};
 });
}
export async function capture(plan,dir,out,opt){
 const shots={};let browser,page,origin;
 const [width,height]=plan.viewport||[1440,960];
 try{
  for(const scene of plan.scenes){
   if(scene.media){shots[scene.id]=captureMedia(scene,dir,out);continue}
   if(scene.card)continue;
   if(!browser){
    browser=await playwright().launch({executablePath:chrome});
    const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:plan.scale||1.5,serviceWorkers:'block',acceptDownloads:false});
    await ctx.route('**/*',route=>{
     const r=route.request(),u=new URL(r.url());
     const same=u.origin===origin;
     if(r.isNavigationRequest()&&r.frame().parentFrame())return route.abort();
     if(!(same||(!r.isNavigationRequest()&&opt['allow-web']&&u.protocol==='https:'&&r.method()==='GET'&&['image','font','stylesheet','script'].includes(r.resourceType()))))return route.abort();
     if(!['GET','HEAD','OPTIONS'].includes(r.method())&&!(same&&opt['allow-writes']))return route.abort();
     return route.continue();
    });
    await ctx.routeWebSocket(/.*/,ws=>ws.close());
    page=await ctx.newPage();page.on('popup',p=>p.close());page.setDefaultTimeout(9000);
   }
   const frames=[],loc=s=>page.locator(s).first(),events=[];
   let cursor=null;
   const norm=b=>[b.x/width,b.y/height,b.width/width,b.height/height];
   async function visible(s,center=false){
    const l=loc(s);await l.waitFor({state:'visible'});
    if(center)await l.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
    if(await l.evaluate(el=>el instanceof HTMLImageElement))await l.evaluate(el=>el.decode());
    return l;
   }
   const mask=['input[type=password]','input[autocomplete*=cc-]','[data-private]',...(plan.mask||[]),...(scene.mask||[])].map(s=>page.locator(s));
   async function snap(at){
    check(new URL(page.url()).origin===origin,'O fluxo mudou de domínio.');
    const file=scene.id+'-'+String(frames.length).padStart(5,'0')+'.jpg';
    await page.screenshot({type:'jpeg',quality:97,mask,maskColor:'#313338',caret:'hide',path:path.join(out,file)});
    frames.push({at:sec(at),file,sha:digest(path.join(out,file))});
   }
   let n=0;
   try{
    if(scene.url||!origin){
     const u=demoURL(scene.url||plan.url,opt);origin=u.origin;
     await page.goto(u.href,{waitUntil:'domcontentloaded'});
    }
    if(scene.ready)await visible(scene.ready,scene.center===true);
    await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(scene.settle??200);await snap(0);
    for(const step of scene.steps||[]){
     n++;
     const l=await visible(step.selector);
     await l.scrollIntoViewIfNeeded();
     check(!(await l.evaluate(e=>!!e.closest('input[type=password],input[type=file],[data-private]'))),'Não se preenchem credenciais.');
     const b=norm(await l.boundingBox());
     cursor=[b[0]+b[2]/2,b[1]+b[3]/2];
     if(step.op!=='wait'&&step.op!=='scroll')events.push({at:step.at,point:cursor,op:step.op});
     switch(step.op){
      case 'click':await l.click();break;
      case 'type':{
       await l.fill('');
       const chars=[...step.value],next=scene.steps[n]?.at??scene.duration;
       for(let j=0;j<chars.length;j++){
        await l.pressSequentially(chars[j]);
        if(j<chars.length-1&&j%Math.max(1,Math.ceil(chars.length/18))===0)await snap(step.at+Math.min(.9,next-step.at)*j/chars.length);
       }break;
      }
      case 'fill':await l.fill(step.value);break;
      case 'select':await l.selectOption(step.value);break;
      case 'hover':await l.hover();break;
      case 'scroll':await visible(step.selector,true);break;
      case 'enter':await l.press('Enter');break;
     }
     if(step.expect)await visible(step.expect,step.center===true);
     if(step.text!==undefined)check((await loc(step.expect||step.selector).innerText()).includes(step.text),'Texto esperado ausente.');
     if(step.op==='select')check(await l.inputValue()===step.value,'Opção não aplicada.');
     await page.waitForTimeout(90);
     const start=performance.now();
     const stamp=step.at+(step.op==='type'?Math.min(.9,(scene.steps[n]?.at??scene.duration)-step.at)*.999:0);
     await snap(stamp);
     while(step.record){
      const dt=(performance.now()-start)/1000;
      if(dt>=step.record||dt+stamp>=(scene.steps[n]?.at??scene.duration))break;
      await snap(stamp+dt);
     }
    }
    let proof=null;
    if(scene.expect){
     const found=await visible(scene.expect);
     const result=norm(await found.boundingBox());
     check(result[0]+result[2]>0&&result[1]+result[3]>0&&result[0]<1&&result[1]<1,'Resultado fora da área visível.');
     const at=Math.min(scene.duration-1/30,Math.max(frames.at(-1).at,scene.duration-.75));
     while(frames.length>1&&frames.at(-1).at>=at)frames.pop();
     await snap(at);
     proof={at:sec(at),bounds:result,hold:sec(scene.duration-at),image:frames.at(-1).file};
    }
    const b=scene.focus&&typeof scene.focus==='string'?norm(await (await visible(scene.focus)).boundingBox()):null;
    shots[scene.id]={frames,events,focus:b,proof,verified:!!scene.expect,steps:n};
   }catch(e){throw Error('Captura de '+scene.id+' · ação '+n+' · '+(e.name==='TimeoutError'?'o elemento ou resultado esperado não ficou visível.':'confirma o URL, os seletores, os dados de teste e as permissões.')+(opt.debug?' '+e.message.split('\n')[0].replace(/https?:\/\/\S+/g,'[URL]'):''))}
  }
 }finally{await browser?.close()}
 return Object.fromEntries(Object.entries(shots).map(([id,s])=>[id,Array.isArray(s)?{frames:s,events:[],media:true}:s]));
}
