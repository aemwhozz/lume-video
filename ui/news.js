'use strict';
/** A small card when a newer Nooncut exists. The computer asks GitHub once a day, and this page only asks the computer. */
(async()=>{
 const news=await fetch('news').then(r=>r.ok?r.json():null).catch(()=>null);
 if(!news?.latest)return;
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
 const card=el('section',null,'news'),copy=el('button',T('Copy command')),close=el('button','×','shut'),more=el('a',T('What changed')),row=el('div');
 card.setAttribute('aria-label',T('New version'));close.setAttribute('aria-label',T('Close'));
 more.href=news.url;more.target='_blank';more.rel='noopener noreferrer';
 copy.type=close.type='button';close.onclick=()=>card.remove();
 copy.onclick=()=>navigator.clipboard.writeText(news.command).then(()=>{copy.textContent=T('Copied')},()=>{});
 row.append(copy,more);
 card.append(close,el('strong','Nooncut '+news.latest),el('p',T('There is a new version. Ask your agent to update, or run this in the terminal:')),el('code',news.command),row);
 document.body.append(card);
})();
