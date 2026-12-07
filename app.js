'use strict';
/* ================= language ================= */
const LANGS={bg:'Български',en:'English',ru:'Русский'};
let LANG=(()=>{try{const l=localStorage.getItem('lang');if(l&&LANGS[l])return l}catch(e){}const n=(navigator.language||'en').slice(0,2).toLowerCase();return n==='bg'?'bg':n==='ru'||n==='uk'||n==='be'?'ru':'en'})();
const LOC={bg:'bg-BG',en:'en-GB',ru:'ru-RU'}[LANG];
function _t(s){const d=window.I18N&&window.I18N[LANG];return d&&d[s]!=null?d[s]:s}
function trDom(root){
 const d=window.I18N&&window.I18N[LANG];if(!d)return;
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentNode&&/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
 const nodes=[];while(w.nextNode())nodes.push(w.currentNode);
 for(const n of nodes){const k=n.nodeValue.trim();if(k&&d[k]!=null)n.nodeValue=n.nodeValue.replace(k,d[k])}
 root.querySelectorAll('[aria-label],[placeholder],[title]').forEach(el=>{for(const a of['aria-label','placeholder','title']){const v=el.getAttribute(a);if(v&&d[v]!=null)el.setAttribute(a,d[v])}});
}
document.documentElement.lang=LANG;trDom(document.body);
{
/* ================= core helpers ================= */
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DEV=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)?'Телефон':'Компютър';
const MOBILE=DEV==='Телефон';
const MB=1048576;
const safe=async(f,d=null)=>{try{return await f()}catch(e){return d}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lsSet(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,String(v))}catch(e){}}

const CDN={
 pdf:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
 pdfw:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
 pdflib:'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',
 xlsx:'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
 mammoth:'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js',
 jszip:'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
 heic:'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js',
 tess:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
 gsi:'https://accounts.google.com/gsi/client'
};
const loaded={};
function script(u){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=u;s.onload=res;s.onerror=()=>rej(new Error(_t('Не може да се зареди модул. Провери интернета (нужен е само първия път).')));document.head.appendChild(s)})}
function lib(k){if(!loaded[k])loaded[k]=script(CDN[k]).then(()=>k==='pdf'?(pdfjsLib.GlobalWorkerOptions.workerSrc=CDN.pdfw):null).catch(e=>{loaded[k]=null;throw e});return loaded[k]}

/* ================= UI primitives ================= */
let toastT;
function toast(t,ms=3200){const el=$('#toast');const top=!$('#scan').hidden;el.style.top=top?'70px':'';el.style.bottom=top?'auto':'';el.textContent=t;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>el.hidden=true,ms)}
function modal({title,text='',input=null,area=false,ok=_t('Добре'),cancel=_t('Отказ'),type='text'}){
 return new Promise(res=>{
  $('#mT').textContent=title;$('#mP').textContent=text;$('#mP').hidden=!text;
  const box=$('#mI');box.innerHTML='';let f=null;
  if(input!==null){f=document.createElement(area?'textarea':'input');if(!area)f.type=type;f.value=input;if(area)f.rows=3;box.appendChild(f)}
  $('#mO').textContent=ok;$('#mC').textContent=cancel||'';$('#mC').hidden=!cancel;
  const m=$('#modal');m.hidden=false;setTimeout(()=>(f||$('#mO')).focus(),30);
  const end=v=>{m.hidden=true;$('#mO').onclick=$('#mC').onclick=null;document.removeEventListener('keydown',k);res(v)};
  const k=e=>{if(e.key==='Escape')end(null);if(e.key==='Enter'&&!(area&&!e.ctrlKey)){e.preventDefault();end(f?f.value:true)}};
  document.addEventListener('keydown',k);
  $('#mO').onclick=()=>end(f?f.value:true);$('#mC').onclick=()=>end(null);
 });
}
let sheetEnd=null;
function sheet(html,onMount){
 return new Promise(res=>{
  $('#shBody').innerHTML=html;const s=$('#sheet');s.hidden=false;
  sheetEnd=v=>{s.hidden=true;sheetEnd=null;res(v)};
  onMount&&onMount($('#shBody'),v=>sheetEnd&&sheetEnd(v));
 });
}
function closeSheet(v){if(sheetEnd)sheetEnd(v)}
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet(null)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden)closeSheet(null);else if(e.key==='Escape'&&selMode&&$('#modal').hidden){exitSel();layersClosed()}});
function menu(title,items){
 return sheet('<h3>'+esc(title)+'</h3>'+items.map((it,i)=>'<button class="mi" data-i="'+i+'">'+(it.icon||'')+esc(it.label)+'</button>').join(''),(b,done)=>{b.onclick=e=>{const x=e.target.closest('[data-i]');if(x)done(+x.dataset.i)}});
}
function loading(t,det){$('#stage').innerHTML='<div class="load"><div id="ldT">'+esc(t)+'</div><div class="prog'+(det?' det':'')+'"><i id="ldB"></i></div></div>'}
function setProg(p,t){const b=$('#ldB');if(b)b.style.width=Math.round(p*100)+'%';if(t&&$('#ldT'))$('#ldT').textContent=t}
const IC={
 edit:'<svg class="ic" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/></svg>',
 sign:'<svg class="ic" viewBox="0 0 24 24"><path d="M3 17c3-1 4-8 7-8s1 7 4 7 3-3 5-3M3 21h18"/></svg>',
 pages:'<svg class="ic" viewBox="0 0 24 24"><path d="M4 3h7v9H4zM13 3h7v9h-7zM4 14h7v7H4zM13 14h7v7h-7z"/></svg>',
 small:'<svg class="ic" viewBox="0 0 24 24"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>',
 save:'<svg class="ic" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 21h16"/></svg>',
 share:'<svg class="ic" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
 pen:'<svg class="ic" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
 mark:'<svg class="ic" viewBox="0 0 24 24"><path d="m9 11-5 5v4h4l5-5M14 6l4 4-6 6-4-4zM4 20h16"/></svg>',
 text:'<svg class="ic" viewBox="0 0 24 24"><path d="M4 7V4h16v3M9 20h6M12 4v16"/></svg>',
 hand:'<svg class="ic" viewBox="0 0 24 24"><path d="M8 13V5a1.5 1.5 0 0 1 3 0v6m0-1V4a1.5 1.5 0 0 1 3 0v7m0-5a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2.5-4.5a1.5 1.5 0 0 1 2.6-1.5L8 15"/></svg>',
 undo:'<svg class="ic" viewBox="0 0 24 24"><path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
 ok:'<svg class="ic" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
 pdf:'<svg class="ic" viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5"/></svg>',
 ocr:'<svg class="ic" viewBox="0 0 24 24"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 10h8M8 14h5"/></svg>',
 moon:'<svg class="ic" viewBox="0 0 24 24"><path d="M20 15A8 8 0 1 1 9 4a6.5 6.5 0 0 0 11 11z"/></svg>',
 print:'<svg class="ic" viewBox="0 0 24 24"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/></svg>',
 info:'<svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
 trash:'<svg class="ic" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
 star:'<svg class="ic" viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
 retext:'<svg class="ic" viewBox="0 0 24 24"><path d="M3 19 8 5l5 14M5 14h6M15 19h6M18 9v10"/></svg>',
 crop:'<svg class="ic" viewBox="0 0 24 24"><path d="M6 2v16h16M2 6h16v16"/></svg>',
 check:'<svg class="ic" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
 open:'<svg class="ic" viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>'
};

/* ================= file kinds ================= */
const extOf=n=>((String(n).match(/\.([^.\/]+)$/)||[])[1]||'').toLowerCase();
const base=n=>String(n).replace(/\.[^.]+$/,'');
const EXT={
 pdf:['pdf'],img:['jpg','jpeg','png','gif','webp','bmp','svg','avif','ico','jfif'],heic:['heic','heif'],
 docx:['docx','docm','dotx'],doc:['doc','dot','wps'],odt:['odt'],rtf:['rtf'],
 sheet:['xlsx','xls','xlsm','xlsb','ods','csv','tsv','numbers'],pptx:['pptx','ppsx','potx','odp'],ppt:['ppt','pps'],
 text:['txt','md','json','xml','html','htm','log','ini','js','css','yml','yaml','srt','vtt','ics','vcf','sql','py','java','c','cpp','cs','ts','sh','bat','cfg','conf','properties','tex'],
 audio:['mp3','m4a','aac','ogg','oga','opus','wav','flac','amr','3ga','weba'],video:['mp4','m4v','webm','mov','3gp','mkv'],
 zip:['zip','cbz','apk','jar'],rar:['rar','7z','tar','gz','tgz','bz2','xz'],
 eml:['eml'],epub:['epub'],p7:['p7s','p7m'],msg:['msg']
};
function kindOf(name,type=''){
 let e=extOf(name);
 if(e==='p7m'||e==='p7s'){return'p7'}
 for(const [k,list] of Object.entries(EXT))if(list.includes(e))return k;
 if(type==='application/pdf')return'pdf';
 if(/heic|heif/.test(type))return'heic';
 if(type.startsWith('image/'))return'img';
 if(type.startsWith('audio/'))return'audio';
 if(type.startsWith('video/'))return'video';
 if(type.startsWith('text/'))return'text';
 if(/zip/.test(type))return'zip';
 return'other';
}
const KC={pdf:['PDF','#D93A3A'],img:['IMG','#7C3AED'],heic:['HEIC','#7C3AED'],docx:['DOCX','#2B5FD9'],doc:['DOC','#2B5FD9'],odt:['ODT','#2B5FD9'],rtf:['RTF','#2B5FD9'],sheet:['XLS','#1E7B45'],pptx:['PPT','#C2410C'],ppt:['PPT','#C2410C'],text:['TXT','#4B5563'],audio:['AUDIO','#BE185D'],video:['VIDEO','#4338CA'],zip:['ZIP','#57534E'],rar:['RAR','#57534E'],eml:['EML','#0369A1'],epub:['EPUB','#9A3412'],p7:['P7S','#155E75'],msg:['MSG','#0369A1'],other:['FILE','#4B5563']};
function tag(kind,name){const k=KC[kind]||KC.other;const e=extOf(name||'').toUpperCase();return{t:e&&e.length<=4?e:k[0],c:k[1]}}
const MIME={pdf:'application/pdf',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',xls:'application/vnd.ms-excel',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',doc:'application/msword',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',txt:'text/plain',csv:'text/csv',md:'text/plain',json:'application/json',mp3:'audio/mpeg',m4a:'audio/mp4',ogg:'audio/ogg',opus:'audio/ogg',wav:'audio/wav',mp4:'video/mp4',webm:'video/webm',zip:'application/zip',heic:'image/heic',svg:'image/svg+xml'};
function fmtSize(n){n=n||0;return n>=MB?(n/MB).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB'}
function dayStart(x){return new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime()}
function fmtTime(ms){const d=new Date(ms),n=new Date();const hm=d.toLocaleTimeString(LOC,{hour:'2-digit',minute:'2-digit'});const diff=(dayStart(n)-dayStart(d))/864e5;if(diff===0)return _t('днес, ')+hm;if(diff===1)return _t('вчера, ')+hm;return d.toLocaleDateString(LOC,{day:'numeric',month:'short'})+(d.getFullYear()!==n.getFullYear()?' '+d.getFullYear():'')}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)}
const keyOf=(name,size)=>'f'+hash(name+'|'+size);

/* ================= local storage (IndexedDB) ================= */
const idb=(()=>{let p;
 const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('otvori-vsichko',2);r.onupgradeneeded=()=>{const d=r.result;for(const s of['files','hist','thumbs'])if(!d.objectStoreNames.contains(s))d.createObjectStore(s)};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
 const tx=async(st,mode,fn)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction(st,mode);const r=fn(t.objectStore(st));t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)})};
 return{get:(s,k)=>tx(s,'readonly',o=>o.get(k)),put:(s,k,v)=>tx(s,'readwrite',o=>o.put(v,k)),del:(s,k)=>tx(s,'readwrite',o=>o.delete(k)),all:s=>tx(s,'readonly',o=>o.getAll()),keys:s=>tx(s,'readonly',o=>o.getAllKeys()),clear:s=>tx(s,'readwrite',o=>o.clear())};
})();

/* ================= theme ================= */
function applyTheme(){const t=lsGet('theme')||'auto';if(t==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',t)}
applyTheme();

/* ================= Google Drive sync (hidden appDataFolder in the user's own Drive) ================= */
const clientId=()=>((window.OTVORI_CONFIG&&window.OTVORI_CONFIG.googleClientId)||lsGet('gcid')||'').trim();
let copyOn=lsGet('copy')!=='0';
let H=[],localKeys=new Set(),thumbs={};
let deleted={};try{deleted=JSON.parse(lsGet('deleted')||'{}')}catch(e){}
const SCOPE='https://www.googleapis.com/auth/drive.appdata';
const DAPI='https://www.googleapis.com/drive/v3/files',UAPI='https://www.googleapis.com/upload/drive/v3/files';
let tok=lsGet('gtok'),tokExp=+(lsGet('gexp')||0),histFileId=lsGet('hfid'),syncState='off';
const tokenOk=()=>!!tok&&Date.now()<tokExp-60000;
const gsi=()=>lib('gsi');
function setSync(s){
 syncState=s;
 const p=$('#sync');p.className='sync '+s;
 p.lastChild.textContent={on:_t('Синхронизирано · телефон и компютър'),busy:_t('Синхронизиране…'),auth:_t('Натисни, за да свържеш Google'),off:_t('Само на това устройство'),err:_t('Няма връзка с Google — натисни за нов опит'),setup:_t('Синхронизирането не е настроено — натисни')}[s];
 const a=$('#acct');a.classList.toggle('on',s==='on'||s==='busy');a.classList.toggle('off',s==='auth'||s==='err');
}
function connect(){
 const id=clientId();
 if(!id){openSettings();toast(_t('Постави Google Client ID в настройките'));return Promise.resolve(false)}
 if(!window.google||!google.accounts){gsi().then(()=>toast(_t('Готово — натисни още веднъж')),()=>toast(_t('Google не може да се зареди — провери интернета')));return Promise.resolve(false)}
 return new Promise(res=>{
  const tc=google.accounts.oauth2.initTokenClient({client_id:id,scope:SCOPE,prompt:lsGet('gok')?'':'consent',
   callback:r=>{if(r&&r.access_token){tok=r.access_token;tokExp=Date.now()+(+r.expires_in||3600)*1000;lsSet('gtok',tok);lsSet('gexp',tokExp);lsSet('gok','1');setSync('on');res(true);sync()}else{setSync('auth');res(false)}},
   error_callback:()=>{setSync('auth');res(false)}});
  tc.requestAccessToken();
 });
}
function disconnect(){if(tok&&window.google&&google.accounts)try{google.accounts.oauth2.revoke(tok,()=>{})}catch(e){}tok=null;tokExp=0;lsSet('gtok',null);lsSet('gexp',null);lsSet('gok',null);setSync(clientId()?'auth':'setup')}
async function api(url,opt={}){
 if(!tokenOk()){setSync('auth');throw{code:'auth'}}
 const r=await fetch(url,Object.assign({},opt,{headers:Object.assign({Authorization:'Bearer '+tok},opt.headers||{})}));
 if(r.status===401){tok=null;lsSet('gtok',null);setSync('auth');throw{code:'auth'}}
 if(!r.ok)throw new Error('Google Drive '+r.status);
 return r;
}
async function upload(name,blob,id){
 if(id){await api(UAPI+'/'+id+'?uploadType=media',{method:'PATCH',body:blob});return id}
 const fd=new FormData();fd.append('metadata',new Blob([JSON.stringify({name,parents:['appDataFolder']})],{type:'application/json'}));fd.append('file',blob);
 const r=await api(UAPI+'?uploadType=multipart&fields=id',{method:'POST',body:fd});return(await r.json()).id;
}
async function findHist(){const q=encodeURIComponent("name='history.json'");const r=await api(DAPI+'?spaces=appDataFolder&fields=files(id)&q='+q);const f=(await r.json()).files[0];return f?f.id:null}
function merge(a,b,del){
 const m=new Map();
 for(const h of[...a,...b]){
  const o=m.get(h.key);
  if(!o){m.set(h.key,Object.assign({},h));continue}
  const n=h.at>o.at?Object.assign({},o,h):Object.assign({},h,o);
  n.fileId=o.fileId||h.fileId;
  const fo=o.ft||0,fh=h.ft||0;n.fav=fh>fo?!!h.fav:!!o.fav;n.ft=Math.max(fo,fh);
  m.set(h.key,n);
 }
 return[...m.values()].filter(h=>!(del[h.key]>=h.at)).sort((x,y)=>y.at-x.at).slice(0,400);
}
let chain=Promise.resolve();
const queue=fn=>(chain=chain.then(fn,fn));
function sync(){return queue(async()=>{
 if(!tokenOk())return;
 try{
  setSync('busy');
  if(copyOn)for(const h of H){if(h.fileId||!localKeys.has(h.key)||(h.size||0)>50*MB||deleted[h.key]>=h.at)continue;const b=await safe(()=>idb.get('files',h.key));if(b){h.fileId=await upload('f_'+h.key,b);await safe(()=>idb.put('hist',h.key,h))}}
  if(!histFileId){histFileId=await findHist();lsSet('hfid',histFileId)}
  let remote={items:[],deleted:{}};
  if(histFileId){try{remote=await(await api(DAPI+'/'+histFileId+'?alt=media')).json()}catch(e){if(e.code==='auth')throw e;histFileId=await findHist();lsSet('hfid',histFileId);if(histFileId)remote=await(await api(DAPI+'/'+histFileId+'?alt=media')).json()}}
  const del=Object.assign({},remote.deleted||{});for(const[k,v]of Object.entries(deleted))del[k]=Math.max(del[k]||0,v);
  const keep=Date.now()-90*864e5;for(const k of Object.keys(del))if(del[k]<keep)delete del[k];
  const items=merge(remote.items||[],H,del);
  for(const h of[...(remote.items||[]),...H])if(h.fileId&&del[h.key]>=h.at&&!items.find(x=>x.key===h.key&&x.fileId===h.fileId))await safe(()=>api(DAPI+'/'+h.fileId,{method:'DELETE'}));
  const body=JSON.stringify({items,deleted:del});
  if(body!==JSON.stringify({items:remote.items||[],deleted:remote.deleted||{}})){histFileId=await upload('history.json',new Blob([body],{type:'application/json'}),histFileId);lsSet('hfid',histFileId)}
  deleted=del;lsSet('deleted',JSON.stringify(del));
  H=items;await safe(async()=>{await idb.clear('hist');for(const h of items)await idb.put('hist',h.key,h)});
  setSync('on');renderAll();
 }catch(e){if(e&&e.code!=='auth')setSync('err')}
})}

/* ================= save to device / share ================= */
async function saveOut(name,data){
 const blob=data instanceof Blob?data:new Blob([data]);
 if(window.showSaveFilePicker&&!MOBILE){
  try{const h=await showSaveFilePicker({suggestedName:name});const w=await h.createWritable();await w.write(blob);await w.close();toast(_t('Запазено'));return true}
  catch(e){if(e&&e.name==='AbortError')return false}
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
 setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},8000);toast(_t('Запазено в „Изтеглени“'));return true;
}
async function shareFile(blob,name){
 const f=new File([blob],name,{type:blob.type||MIME[extOf(name)]||'application/octet-stream'});
 if(!navigator.share){if(await modal({title:_t('Споделянето не е налично'),text:_t('Този браузър не може да споделя файлове. Запази файла и го прикачи ръчно.'),ok:_t('Запази'),cancel:_t('Затвори')}))saveOut(name,blob);return}
 if(navigator.canShare&&!navigator.canShare({files:[f]})){
  if(await modal({title:_t('Този тип файл не може да се сподели директно'),text:_t('Браузърът позволява директно споделяне само на PDF, снимки, аудио, видео и текст. Запази файла; после във Viber, Messenger, WhatsApp или имейла натисни „Прикачи“ и го избери от „Изтеглени“.'),ok:_t('Запази'),cancel:_t('Затвори')}))saveOut(name,blob);
  return}
 const go=()=>navigator.share({files:[f],title:name});
 try{await go()}
 catch(e){
  if(e&&e.name==='AbortError')return;
  if(e&&e.name==='NotAllowedError'){if(await modal({title:_t('Файлът е готов'),text:name,ok:_t('Сподели')}))try{await go()}catch(x){}return}
  toast(_t('Файлът не може да се сподели'));
 }
}

/* ================= history & home rendering ================= */
const FILTERS=[['all',_t('Всички')],['fav',_t('★ Любими')],['pdf','PDF'],['doc',_t('Документи')],['sheet',_t('Таблици')],['img',_t('Снимки')],['media',_t('Аудио и видео')],['other',_t('Други')]];
let filt='all';
$('#chips').innerHTML=FILTERS.map(([k,l])=>'<button data-f="'+k+'" aria-pressed="'+(k==='all')+'">'+l+'</button>').join('');
$('#chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;filt=b.dataset.f;for(const x of $('#chips').children)x.setAttribute('aria-pressed',x===b);renderHist()};
$('#q').oninput=()=>renderHist();
function inFilter(h){const k=h.kind;switch(filt){case'all':return true;case'fav':return!!h.fav;case'doc':return['docx','doc','odt','rtf','text','pptx','ppt','eml','epub','p7'].includes(k);case'img':return k==='img'||k==='heic';case'media':return k==='audio'||k==='video';case'other':return['zip','rar','other','msg'].includes(k);default:return k===filt}}
function whereOf(h){return localKeys.has(h.key)?_t('на това устройство'):h.fileId?_t('в Google Drive'):_t('на ')+(h.dev==='Телефон'?_t('телефона'):_t('компютъра'))}
function rowHTML(h){
 const t=tag(h.kind,h.name);const pk=sel.has(h.key);
 return '<li class="'+(pk?'picked':'')+'">'+(selMode?'<span class="ck'+(pk?' on':'')+'" aria-hidden="true">'+IC.check+'</span>':'<span class="ft" style="background:'+t.c+'">'+esc(t.t)+'</span>')+'<button class="fn" data-k="'+esc(h.key)+'"><b>'+esc(h.name)+'</b><small>'+esc(fmtTime(h.at))+' · '+esc(fmtSize(h.size))+' · '+esc(whereOf(h))+'</small></button><span class="ra"><button class="star'+(h.fav?' on':'')+'" data-fav="'+esc(h.key)+'" aria-label="'+(h.fav?_t('Махни от любими'):_t('Добави в любими'))+'">'+IC.star+'</button><button data-more="'+esc(h.key)+_t('" aria-label="Още за файла"><svg class="ic" viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg></button></span></li>');
}
function renderHist(){
 const q=$('#q').value.trim().toLowerCase();
 const rows=H.filter(h=>inFilter(h)&&(!q||String(h.name).toLowerCase().includes(q)));
 $('#hEmpty').hidden=H.length>0;
 const now=new Date(),t0=dayStart(now),t1=t0-864e5,t7=t0-6*864e5;
 const groups=[[_t('Днес'),h=>h.at>=t0],[_t('Вчера'),h=>h.at>=t1&&h.at<t0],[_t('Тази седмица'),h=>h.at>=t7&&h.at<t1],[_t('По-рано'),h=>h.at<t7]];
 let html='';for(const[g,f]of groups){const r=rows.filter(f);if(r.length)html+='<h2 class="s">'+g+'</h2><ul class="fl">'+r.map(rowHTML).join('')+'</ul>'}
 if(H.length&&!rows.length)html=_t('<div class="empty">Няма съвпадения.</div>');
 $('#hlist').innerHTML=html;
}
function renderHome(){
 const q=$('#hq').value.trim().toLowerCase();
 const list=q?H.filter(h=>String(h.name).toLowerCase().includes(q)):H;
 $('#homeEmpty').hidden=H.length>0;$('#recentBox').hidden=!list.length;
 $('#recent').innerHTML=list.slice(0,q?30:12).map(h=>{const t=tag(h.kind,h.name);const th=thumbs[h.key];
  return '<button class="card'+(sel.has(h.key)?' picked':'')+'" data-k="'+esc(h.key)+'"><div class="thumb">'+(selMode?'<span class="ck'+(sel.has(h.key)?' on':'')+'" aria-hidden="true">'+IC.check+'</span>':'')+(th?'<img alt="" src="'+th+'">':'<div class="ph"><i></i><i></i><i></i><i></i><i></i></div>')+'<span class="tg" style="background:'+t.c+'">'+esc(t.t)+'</span></div><b>'+esc(h.name)+'</b><small>'+esc(fmtTime(h.at))+'</small></button>'}).join('');
 const favs=H.filter(h=>h.fav);$('#favBox').hidden=!favs.length||!!q;$('#favs').innerHTML=favs.map(rowHTML).join('');
}
function renderAll(){renderHist();renderHome();updSel()}
/* ---------- multi-select (long press) ---------- */
let selMode=false;const sel=new Set();
function enterSel(k){if(!selMode){selMode=true;layerOpened()}if(k)sel.has(k)?sel.delete(k):sel.add(k);if(navigator.vibrate)try{navigator.vibrate(15)}catch(e){}renderAll()}
function exitSel(){selMode=false;sel.clear();renderAll()}
function updSel(){document.body.classList.toggle('selmode',selMode);$('#selBar').hidden=!selMode;$('#selN').textContent=sel.size+(sel.size===1?_t(' избран'):_t(' избрани'));$('#fab').style.display=selMode?'none':''}
function visibleKeys(){if(!$('#v-hist').hidden){const q=$('#q').value.trim().toLowerCase();return H.filter(h=>inFilter(h)&&(!q||String(h.name).toLowerCase().includes(q))).map(h=>h.key)}return H.map(h=>h.key)}
{let t=null,sx=0,sy=0,fired=false;
 document.addEventListener('pointerdown',e=>{const k=e.target.closest('main [data-k]');if(!k||e.button>0)return;sx=e.clientX;sy=e.clientY;fired=false;clearTimeout(t);t=setTimeout(()=>{fired=true;enterSel(k.dataset.k)},450)});
 document.addEventListener('pointermove',e=>{if(t&&Math.hypot(e.clientX-sx,e.clientY-sy)>10){clearTimeout(t);t=null}});
 ['pointerup','pointercancel'].forEach(ev=>document.addEventListener(ev,()=>{clearTimeout(t);t=null}));
 document.addEventListener('click',e=>{if(fired&&e.target.closest('main [data-k]')){e.stopImmediatePropagation();e.preventDefault();fired=false;return}
  if(selMode){const k=e.target.closest('main [data-k],main [data-fav],main [data-more]');if(k){e.stopImmediatePropagation();e.preventDefault();const key=k.dataset.k||k.dataset.fav||k.dataset.more;enterSel(key);if(!sel.size)exitSel()}}},true);
 document.addEventListener('contextmenu',e=>{const k=e.target.closest('main [data-k]');if(k){e.preventDefault();clearTimeout(t);enterSel(k.dataset.k)}});
}
$('#selX').onclick=()=>{exitSel();layersClosed()};
$('#selAll').onclick=()=>{const ks=visibleKeys();const all=ks.every(k=>sel.has(k));ks.forEach(k=>all?sel.delete(k):sel.add(k));renderAll()};
$('#selFav').onclick=async()=>{if(!sel.size)return;const items=H.filter(h=>sel.has(h.key));const on=!items.every(h=>h.fav);for(const h of items){h.fav=on;h.ft=Date.now();await safe(()=>idb.put('hist',h.key,h))}toast(on?_t('Добавени в любими'):_t('Премахнати от любими'));exitSel();layersClosed();if(tokenOk())sync()};
$('#selShare').onclick=async()=>{if(!sel.size)return;const fs=[];for(const h of H.filter(h=>sel.has(h.key))){const b=await blobFor(h);if(b)fs.push(new File([b],h.name,{type:b.type||MIME[extOf(h.name)]||'application/octet-stream'}))}
 if(!fs.length)return;if(!navigator.share||(navigator.canShare&&!navigator.canShare({files:fs}))){toast(_t('Някои от файловете не могат да се споделят наведнъж — опитай по един'));return}
 try{await navigator.share({files:fs})}catch(e){if(e&&e.name==='NotAllowedError'){if(await modal({title:fs.length+_t(' файла са готови'),ok:_t('Сподели')}))try{await navigator.share({files:fs})}catch(x){}}}};
$('#selDel').onclick=async()=>{if(!sel.size)return;const n=sel.size;
 if(!await modal({title:_t('Да изтрия ли ')+n+(n===1?_t(' файл'):_t(' файла'))+_t(' от историята?'),text:_t('Ще изчезнат от историята на двете устройства и от копията в Google Drive. Файловете в паметта на телефона ти не се трият.'),ok:_t('Изтрий')}))return;
 for(const k of[...sel])await removeEntry(k,true);toast(n+(n===1?_t(' файл е изтрит'):_t(' файла са изтрити')));exitSel();layersClosed();if(tokenOk())sync()};
$('#hq').oninput=renderHome;
async function loadLocal(){
 H=((await safe(()=>idb.all('hist'),[]))||[]).sort((a,b)=>b.at-a.at);
 localKeys=new Set((await safe(()=>idb.keys('files'),[]))||[]);
 const tk=(await safe(()=>idb.keys('thumbs'),[]))||[];for(const k of tk){if(thumbs[k])continue;const v=await safe(()=>idb.get('thumbs',k));if(v)thumbs[k]=v}
 renderAll();
}
async function record(blob,name,extra){
 const kind=kindOf(name,blob.type),key=keyOf(name,blob.size);
 const old=H.find(h=>h.key===key);
 const entry=Object.assign({key,name,kind,size:blob.size,at:Date.now(),dev:DEV},old?{fileId:old.fileId,fav:old.fav,ft:old.ft}:{},extra||{});
 if(blob.size<200*MB){await safe(()=>idb.put('files',key,blob));localKeys.add(key)}
 await safe(()=>idb.put('hist',key,entry));
 H=[entry,...H.filter(h=>h.key!==key)];
 safe(async()=>{for(const h of H.slice(50)){if(localKeys.has(h.key)){await idb.del('files',h.key);localKeys.delete(h.key)}}});
 renderAll();
 if(tokenOk())sync();
 return key;
}
async function setThumb(key,dataUrl){thumbs[key]=dataUrl;await safe(()=>idb.put('thumbs',key,dataUrl));renderHome()}
async function toggleFav(key){
 const h=H.find(x=>x.key===key);if(!h)return;h.fav=!h.fav;h.ft=Date.now();
 await safe(()=>idb.put('hist',key,h));renderAll();if(tokenOk())sync();
 toast(h.fav?_t('Добавено в любими'):_t('Премахнато от любими'));return h.fav;
}
async function removeEntry(key,noSync){
 deleted[key]=Date.now();lsSet('deleted',JSON.stringify(deleted));
 await safe(()=>idb.del('hist',key));await safe(()=>idb.del('files',key));await safe(()=>idb.del('thumbs',key));
 localKeys.delete(key);delete thumbs[key];sel.delete(key);H=H.filter(x=>x.key!==key);renderAll();if(!noSync&&tokenOk())sync();
}
async function blobFor(h){
 let blob=await safe(()=>idb.get('files',h.key));
 if(blob)return blob;
 if(h.fileId){
  if(!tokenOk()){if(await modal({title:_t('Свържи Google'),text:_t('Файлът е в Google Drive. Свържи акаунта си, за да го изтеглиш.'),ok:_t('Свържи')}))await connect();if(!tokenOk())return null}
  toast(_t('Изтегляне от Google Drive…'),8000);
  blob=await safe(async()=>(await api(DAPI+'/'+h.fileId+'?alt=media')).blob());
  if(blob)return new File([blob],h.name,{type:blob.type||MIME[extOf(h.name)]||''});
 }
 await modal({title:_t('Файлът е на другото устройство'),text:'„'+h.name+_t('“ е отворен на ')+(h.dev==='Телефон'?_t('телефона'):_t('компютъра'))+_t(' и още няма копие в Google Drive. Отвори приложението там, докато си свързан с Google, и файлът ще се качи.'),cancel:''});
 return null;
}
async function openEntry(key){const h=H.find(x=>x.key===key);if(!h)return;const b=await blobFor(h);if(b)openBlob(b,h.name)}
async function entryMenu(key){
 const h=H.find(x=>x.key===key);if(!h)return;
 const i=await menu(h.name,[{label:_t('Отвори'),icon:IC.open},{label:_t('Сподели'),icon:IC.share},{label:_t('Запази на устройството'),icon:IC.save},{label:h.fav?_t('Махни от любими'):_t('Добави в любими'),icon:IC.star},{label:_t('Премахни от историята'),icon:IC.trash}]);
 if(i===0)openEntry(key);
 if(i===1||i===2){const b=await blobFor(h);if(b)i===1?shareFile(b,h.name):saveOut(h.name,b)}
 if(i===3)toggleFav(key);
 if(i===4)removeEntry(key);
}
document.addEventListener('click',e=>{
 const f=e.target.closest('[data-fav]');if(f){toggleFav(f.dataset.fav);return}
 const m=e.target.closest('[data-more]');if(m){entryMenu(m.dataset.more);return}
 const k=e.target.closest('main [data-k]');if(k){openEntry(k.dataset.k);return}
});
$('#clearH').onclick=async()=>{
 if(!await modal({title:_t('Изчисти историята?'),text:_t('Списъкът ще се изчисти и на двете устройства, заедно с копията в Google Drive. Файловете на устройствата ти остават.'),ok:_t('Изчисти')}))return;
 const now=Date.now();for(const h of H)deleted[h.key]=now;lsSet('deleted',JSON.stringify(deleted));
 await safe(()=>idb.clear('hist'));await safe(()=>idb.clear('files'));await safe(()=>idb.clear('thumbs'));H=[];localKeys=new Set();thumbs={};renderAll();
 if(tokenOk())sync();
};
$('#sync').onclick=()=>{if(syncState==='auth')connect();else if(syncState==='err')sync();else if(syncState==='setup'||syncState==='off')openSettings();else if(syncState==='on')sync()};

/* ================= navigation ================= */
function go(v){
 for(const id of['home','hist','tools'])$('#v-'+id).hidden=id!==v;$('#fab').hidden=v!=='home';
 $$('nav.bn button').forEach(b=>b.setAttribute('aria-current',b.dataset.go===v?'page':'false'));
 window.scrollTo(0,0);
}
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g)go(g.dataset.go)});

/* ================= settings ================= */
function openSettings(){
 const th=lsGet('theme')||'auto';
 sheet(_t('<h3>Настройки</h3>')+
  _t('<div style="display:flex;align-items:center;gap:12px;padding:8px 0;flex-wrap:wrap"><span style="flex:1 1 200px"><b>Google акаунт:</b> <span id="gS">')+(tokenOk()?_t('свързан'):clientId()?_t('не е свързан'):_t('не е настроен'))+_t('</span><small style="display:block;color:var(--mut)">Историята и копията се пазят в скрита папка на приложението в твоя Google Drive. Никой друг няма достъп.</small></span><button class="b2" id="gB">')+(tokenOk()?_t('Изключи'):_t('Свържи Google'))+'</button></div>'+
  '<label class="tgl"><input type="checkbox" id="cpy"'+(copyOn?' checked':'')+_t('><span>Качвай копие на всеки отворен файл в Google Drive<small>За да го отваряш и от другото устройство. До 50 MB на файл.</small></span></label>')+
  '<div style="padding:8px 0"><b>'+_t('Език')+'</b><div class="seg" style="margin-top:8px" id="lgSeg">'+Object.entries(LANGS).map(([k,l])=>'<button data-l="'+k+'" aria-pressed="'+(LANG===k)+'">'+l+'</button>').join('')+'</div></div>'+
  _t('<div style="padding:8px 0"><b>Тема</b><div class="seg" style="margin-top:8px" id="thSeg"><button data-t="auto" aria-pressed="')+(th==='auto')+_t('">Автоматично</button><button data-t="light" aria-pressed="')+(th==='light')+_t('">Светла</button><button data-t="dark" aria-pressed="')+(th==='dark')+_t('">Тъмна</button></div></div>')+
  _t('<div style="padding:8px 0"><b>Подпис</b><small style="display:block;color:var(--mut)">')+(lsGet('sig')?_t('Имаш запазен подпис.'):_t('Още нямаш запазен подпис.'))+'</small><button class="b3" id="sigB" style="margin-top:8px">'+(lsGet('sig')?_t('Смени подписа'):_t('Нарисувай подпис'))+'</button></div>'+
  ((window.OTVORI_CONFIG&&window.OTVORI_CONFIG.googleClientId)?'':_t('<label style="display:block;padding:8px 0"><b>Google Client ID</b><small style="display:block;color:var(--mut)">Поставя се веднъж — виж ръководството.</small><input id="gcid" value="')+esc(lsGet('gcid')||'')+'" placeholder="….apps.googleusercontent.com" style="width:100%;min-height:46px;border:1px solid var(--line);border-radius:12px;padding:0 12px;margin-top:6px;background:var(--bg)"></label>')+
  _t('<p style="color:var(--mut);font-size:13px;margin:14px 0 0">All You Can File · версия 2.1 · без реклами</p>'),
 (b)=>{
  b.querySelector('#gB').onclick=()=>{closeSheet();tokenOk()?disconnect():connect()};
  b.querySelector('#cpy').onchange=e=>{copyOn=e.target.checked;lsSet('copy',copyOn?'1':'0');if(copyOn&&tokenOk())sync()};
  b.querySelector('#lgSeg').onclick=e=>{const x=e.target.closest('[data-l]');if(!x||x.dataset.l===LANG)return;lsSet('lang',x.dataset.l);location.reload()};
  b.querySelector('#thSeg').onclick=e=>{const x=e.target.closest('[data-t]');if(!x)return;lsSet('theme',x.dataset.t);applyTheme();b.querySelectorAll('#thSeg button').forEach(y=>y.setAttribute('aria-pressed',y===x))};
  b.querySelector('#sigB').onclick=async()=>{closeSheet();await drawSignature()};
  const g=b.querySelector('#gcid');if(g)g.onchange=()=>{lsSet('gcid',g.value.trim()||null);if(clientId()){gsi().catch(()=>{});setSync(tokenOk()?'on':'auth')}};
 });
}
$('#acct').onclick=openSettings;

/* ================= signature pad ================= */
function drawSignature(){
 return sheet(_t('<h3>Нарисувай подписа си</h3><p style="margin:0 0 10px;color:var(--mut);font-size:14px">Подпиши се с пръст или мишка. Запазва се на това устройство.</p><canvas class="sig" id="sigC"></canvas><div class="row" style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="b3" id="sigX">Изчисти</button><button class="b1" id="sigOk">Запази подписа</button></div>'),(b,done)=>{
  const c=b.querySelector('#sigC');const r=c.getBoundingClientRect();const dpr=Math.min(devicePixelRatio||1,2);c.width=r.width*dpr;c.height=r.height*dpr;
  const x=c.getContext('2d');x.lineCap=x.lineJoin='round';x.lineWidth=3.2*dpr;x.strokeStyle='#1F3FA0';let d=false,any=false,last;
  const pt=e=>{const rr=c.getBoundingClientRect();return[(e.clientX-rr.left)*dpr,(e.clientY-rr.top)*dpr]};
  c.onpointerdown=e=>{d=true;any=true;c.setPointerCapture(e.pointerId);last=pt(e);x.beginPath();x.arc(last[0],last[1],x.lineWidth/2,0,7);x.fillStyle=x.strokeStyle;x.fill()};
  c.onpointermove=e=>{if(!d)return;const p=pt(e);x.beginPath();x.moveTo(last[0],last[1]);x.lineTo(p[0],p[1]);x.stroke();last=p};
  c.onpointerup=c.onpointercancel=()=>{d=false};
  b.querySelector('#sigX').onclick=()=>{x.clearRect(0,0,c.width,c.height);any=false};
  b.querySelector('#sigOk').onclick=()=>{
   if(!any){toast(_t('Първо се подпиши'));return}
   const id=x.getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=0,y1=0;
   for(let yy=0;yy<c.height;yy++)for(let xx=0;xx<c.width;xx++)if(id[(yy*c.width+xx)*4+3]>10){if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(yy<y0)y0=yy;if(yy>y1)y1=yy}
   const pad=8,w=x1-x0+pad*2,hh=y1-y0+pad*2;const o=document.createElement('canvas');o.width=w;o.height=hh;o.getContext('2d').drawImage(c,x0-pad,y0-pad,w,hh,0,0,w,hh);
   lsSet('sig',o.toDataURL('image/png'));sigImg=null;toast(_t('Подписът е запазен'));done(true);
  };
 });
}
let sigImg=null;
function getSigImg(){if(sigImg)return Promise.resolve(sigImg);const u=lsGet('sig');if(!u)return Promise.resolve(null);return new Promise(r=>{const im=new Image();im.onload=()=>{sigImg=im;r(im)};im.onerror=()=>r(null);im.src=u})}

/* ================= viewer ================= */
let cur=null;
function showViewer(name,meta){$('#viewer').hidden=false;$('#vName').textContent=name;$('#vMeta').textContent=meta||'';document.body.style.overflow='hidden';$('#stage').className='';$('#pcount').hidden=true;$('#sbar').hidden=true;$('#sres').hidden=true;$('#vSearch').hidden=true;$('#vbar').innerHTML='';layerOpened()}
async function closeViewer(force){
 if(!force&&cur&&cur.dirty&&!await modal({title:_t('Незапазени промени'),text:_t('Ако излезеш сега, промените ще се загубят.'),ok:_t('Излез без запазване'),cancel:_t('Остани')}))return false;
 if(cur){if(cur.obs)cur.obs.disconnect();if(cur.pdf)safe(()=>cur.pdf.destroy());if(cur.url)URL.revokeObjectURL(cur.url)}
 const parent=cur&&cur.parent;cur=null;$('#viewer').hidden=true;$('#stage').innerHTML='';document.body.style.overflow='';
 if(!force&&parent)openBlob(parent.blob,parent.name,{rec:false});
 return true;
}
function msg(t,p,btns=''){$('#stage').innerHTML='<div class="msg"><h2>'+esc(t)+'</h2><p>'+esc(p)+'</p>'+btns+'</div>'}
function setBar(items){
 $('#vbar').innerHTML=items.map((it,i)=>it.sw?'<button class="sw" data-b="'+i+'" style="background:'+it.sw+'" aria-pressed="'+!!it.on+'" aria-label="'+esc(it.label)+'"></button>':'<button data-b="'+i+'" class="'+(it.pri?'pri':'')+(it.io?' io':'')+'"'+(it.on!=null?' aria-pressed="'+!!it.on+'"':'')+(it.io?' aria-label="'+esc(it.label)+'" title="'+esc(it.label)+'">'+(it.icon||''):'>'+(it.icon||'')+esc(it.label))+'</button>').join('');
 $('#vbar').onclick=e=>{const b=e.target.closest('[data-b]');if(b)items[+b.dataset.b].fn(b)};
 $('#vbar').hidden=!items.length;
}

async function openBlob(blob,name,opt={}){
 const rec=opt.rec!==false;
 if(cur)await closeViewer(true);
 let kind=kindOf(name,blob.type);
 cur={name,kind,blob,zoom:1,edit:false,dirty:false,parent:opt.parent||null};
 cur.key=keyOf(name,blob.size);cur.isNew=!!opt.isNew;
 showViewer(name,fmtSize(blob.size));
 const h=H.find(x=>x.key===cur.key);$('#vStar').classList.toggle('on',!!(h&&h.fav));
 if(rec)record(blob,name);
 try{
  switch(kind){
   case'pdf':await viewPdf();break;
   case'img':await viewImg();break;
   case'heic':await viewHeic();break;
   case'docx':await viewDocx();break;
   case'sheet':await viewSheet();break;
   case'pptx':case'odt':await viewZipText();break;
   case'text':await viewText();break;
   case'audio':case'video':viewMedia();break;
   case'zip':await viewZip();break;
   case'eml':await viewEml();break;
   case'p7':await viewP7();break;
   case'rtf':await viewRtf();break;
   case'epub':await viewEpub();break;
   default:await viewUnknown();
  }
 }catch(e){console.error(e);msg(_t('Файлът не можа да се отвори'),(e&&e.message)||_t('Възможно е файлът да е повреден или в неподдържан формат.'));setBar(commonBar())}
}
function commonBar(){return[{label:_t('Сподели'),icon:IC.share,fn:()=>shareCurrent()},{label:_t('Запази'),icon:IC.save,fn:()=>saveCurrent()}]}
$('#vShare').onclick=()=>shareCurrent();
$('#vStar').onclick=async()=>{if(!cur)return;if(!H.find(x=>x.key===cur.key))await record(cur.blob,cur.name);const on=await toggleFav(cur.key);$('#vStar').classList.toggle('on',!!on)};

/* ---------- PDF ---------- */
async function viewPdf(){
 loading(_t('Отваряне на PDF…'));
 await lib('pdf');
 const buf=new Uint8Array(await cur.blob.arrayBuffer());cur.bytes=buf;
 const task=pdfjsLib.getDocument({data:buf.slice(),isEvalSupported:false});
 task.onPassword=async(cb,reason)=>{const p=await modal({title:_t('Защитен PDF'),text:reason===2?_t('Грешна парола, опитай пак.'):_t('Въведи паролата за този файл.'),input:'',type:'password'});if(p===null){closeViewer(true);return}cur.password=p;cb(p)};
 const doc=await task.promise;if(!cur)return;
 cur.pdf=doc;cur.n=doc.numPages;cur.ops={};cur.undo=[];cur.gen=0;cur.vis=new Set();
 $('#vMeta').textContent=cur.n+(cur.n===1?_t(' страница'):_t(' страници'))+' · '+fmtSize(cur.blob.size);
 const p1=await doc.getPage(1);const v=p1.getViewport({scale:1});cur.ratio0=v.height/v.width;cur.ratios={1:cur.ratio0};
 const st=$('#stage');st.innerHTML='';
 for(let i=1;i<=cur.n;i++){const d=document.createElement('div');d.className='pg';d.dataset.i=i;st.appendChild(d)}
 layoutPdf();
 cur.obs=new IntersectionObserver(es=>{for(const e of es){const i=+e.target.dataset.i;if(e.isIntersecting){cur.vis.add(i);renderPage(i)}else{cur.vis.delete(i);const c=e.target.querySelector('canvas.base');if(c){c.remove();e.target.dataset.r=''}}}},{root:st,rootMargin:'900px 0px'});
 st.querySelectorAll('.pg').forEach(p=>cur.obs.observe(p));
 st.onscroll=updCount;$('#pcount').hidden=cur.n<2;updCount();
 $('#vSearch').hidden=false;
 if(lsGet('night')==='1')st.classList.add('night');
 pdfBar();
 if(!thumbs[cur.key])safe(async()=>{const vp=p1.getViewport({scale:240/v.width});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;await p1.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;setThumb(cur.key,c.toDataURL('image/jpeg',.7))});
 if(cur.startEdit){cur.startEdit=false;startPdfEdit(cur.startTool||'pen')}
}
function pdfBar(){setBar([
 {label:_t('Редактирай'),icon:IC.edit,pri:true,fn:()=>startPdfEdit('edit')},
 {label:_t('Подпиши'),icon:IC.sign,fn:()=>startPdfEdit('sig')},
 {label:_t('Страници'),icon:IC.pages,fn:()=>pagesFromCurrent()},
 {label:_t('Намали'),icon:IC.small,fn:()=>compressCurrent()},
 {label:_t('Запази'),icon:IC.save,fn:()=>saveCurrent()}
])}
function fitW(){return Math.min($('#stage').clientWidth-20,980)}
function layoutPdf(){
 const w=Math.round(fitW()*cur.zoom);
 $('#stage').querySelectorAll('.pg').forEach(p=>{const r=cur.ratios[p.dataset.i]||cur.ratio0;p.style.width=w+'px';p.style.height=Math.round(w*r)+'px';p.style.marginLeft=p.style.marginRight=cur.zoom>1?'0':'auto'});
}
let pcT;
function updCount(){if(!cur||!cur.n)return;const st=$('#stage'),top=st.getBoundingClientRect().top;let best=1;for(const p of st.children){if(!p.dataset.i)continue;const r=p.getBoundingClientRect();if(r.bottom>top+60){best=+p.dataset.i;break}}const pc=$('#pcount');pc.textContent=best+' / '+cur.n;pc.style.opacity=1;clearTimeout(pcT);pcT=setTimeout(()=>pc.style.opacity=0,1500)}
async function renderPage(i){
 const el=$('#stage').querySelector('.pg[data-i="'+i+'"]');if(!el||el.dataset.r==String(cur.gen))return;
 el.dataset.r=cur.gen;const gen=cur.gen;
 try{
  const page=await cur.pdf.getPage(i);if(!cur||gen!==cur.gen)return;
  const v1=page.getViewport({scale:1});const r=v1.height/v1.width;
  if(Math.abs((cur.ratios[i]||cur.ratio0)-r)>.001){cur.ratios[i]=r;el.style.height=Math.round(el.clientWidth*r)+'px'}
  const dpr=Math.min(window.devicePixelRatio||1,2);const vp=page.getViewport({scale:el.clientWidth/v1.width*dpr});
  const c=document.createElement('canvas');c.className='base';c.width=Math.floor(vp.width);c.height=Math.floor(vp.height);
  await page.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
  if(!cur||gen!==cur.gen||!el.isConnected)return;
  el.querySelector('canvas.base')?.remove();el.prepend(c);
  if(cur.ops[i]&&cur.ops[i].length)drawOps(i);
  if(cur.edit&&tool==='edit')linesFor(i).then(()=>{if(cur&&cur.edit&&tool==='edit')drawOps(i)}).catch(()=>{});
 }catch(e){el.dataset.r=''}
}
function rerender(){cur.gen++;layoutPdf();$('#stage').querySelectorAll('.pg').forEach(p=>{if(p.querySelector('.ov'))drawOps(+p.dataset.i)});for(const i of cur.vis)renderPage(i)}
function zoomBy(f){if(!cur)return;cur.zoom=Math.min(Math.max(cur.zoom*f,.5),4);if(cur.kind==='pdf'&&cur.pdf)rerender();else zoomImg()}
let rzT;window.addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{if(cur&&cur.kind==='pdf'&&cur.pdf)rerender();else if(cur)zoomImg()},250)});
/* pinch-to-zoom (two fingers) and ctrl+wheel */
{let d0=0,z0=1;const st=$('#stage');
 st.addEventListener('touchstart',e=>{if(e.touches.length===2&&cur&&!cur.edit){d0=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);z0=cur.zoom}},{passive:true});
 st.addEventListener('touchmove',e=>{if(d0&&e.touches.length===2){e.preventDefault();const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);const z=Math.min(Math.max(z0*d/d0,.5),4);st.style.transformOrigin='center top';st.style.transform='scale('+(z/cur.zoom)+')'}},{passive:false});
 st.addEventListener('touchend',e=>{if(d0&&e.touches.length<2){const s=parseFloat((st.style.transform.match(/scale\(([\d.]+)\)/)||[])[1]||1);st.style.transform='';d0=0;if(s!==1)zoomBy(s)}});
 st.addEventListener('wheel',e=>{if(e.ctrlKey&&cur){e.preventDefault();zoomBy(e.deltaY<0?1.15:1/1.15)}},{passive:false});
}
$('#vMore').onclick=async()=>{
 if(!cur)return;const items=[];
 if(cur.kind==='pdf'||cur.kind==='img'){items.push({label:_t('Увеличи'),icon:'<svg class="ic" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6M11 8v6"/></svg>',fn:()=>zoomBy(1.3)});items.push({label:_t('Намали мащаба'),icon:'<svg class="ic" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6"/></svg>',fn:()=>zoomBy(1/1.3)})}
 if(cur.kind==='pdf'){items.push({label:_t('Преобразувай в Word'),icon:IC.edit,fn:()=>pdfToWord()});items.push({label:_t('Изрежи тази страница'),icon:IC.crop,fn:()=>cropPdfPageCurrent()});items.push({label:_t('Направи PDF с търсене'),icon:IC.ocr,fn:()=>searchableCurrent()});items.push({label:$('#stage').classList.contains('night')?_t('Изключи нощния режим'):_t('Нощен режим'),icon:IC.moon,fn:()=>{const on=$('#stage').classList.toggle('night');lsSet('night',on?'1':'0')}});items.push({label:_t('Разпознай текста на страницата'),icon:IC.ocr,fn:()=>ocrPdfPage()})}
 if(cur.kind==='img'||cur.kind==='heic'){items.push({label:_t('Разпознай текст'),icon:IC.ocr,fn:()=>ocrBlob(cur.viewBlob||cur.blob)});items.push({label:_t('Направи PDF'),icon:IC.pdf,fn:()=>startOrg([new File([cur.viewBlob||cur.blob],base(cur.name)+'.jpg',{type:(cur.viewBlob||cur.blob).type||'image/jpeg'})],base(cur.name))})}
 if(!MOBILE&&cur.kind==='pdf')items.push({label:_t('Печат'),icon:IC.print,fn:()=>{const u=URL.createObjectURL(cur.blob);const w=window.open(u,'_blank');if(!w)toast(_t('Разреши изскачащи прозорци за печат'));setTimeout(()=>URL.revokeObjectURL(u),60000)}});
 items.push({label:_t('Запази на устройството'),icon:IC.save,fn:()=>saveCurrent()});
 items.push({label:_t('Информация за файла'),icon:IC.info,fn:()=>modal({title:cur.name,text:_t('Тип: ')+(extOf(cur.name).toUpperCase()||_t('неизвестен'))+_t('\nРазмер: ')+fmtSize(cur.blob.size)+(cur.n?_t('\nСтраници: ')+cur.n:''),cancel:''})});
 const i=await menu(cur.name,items);if(i!=null&&items[i])items[i].fn();
};

/* search in PDF */
$('#vSearch').onclick=()=>{const s=$('#sbar');s.hidden=!s.hidden;$('#sres').hidden=true;if(!s.hidden)$('#sIn').focus()};
$('#sIn').onkeydown=e=>{if(e.key==='Enter')$('#sGo').click()};
$('#sGo').onclick=async()=>{
 const q=$('#sIn').value.trim().toLowerCase();if(!q||!cur||!cur.pdf)return;
 const box=$('#sres');box.hidden=false;box.innerHTML=_t('<div style="padding:10px 14px;color:var(--mut)">Търсене…</div>');
 cur.texts=cur.texts||{};const hits=[];
 for(let i=1;i<=cur.n;i++){
  if(cur.texts[i]==null){const pg=await cur.pdf.getPage(i);const tc=await pg.getTextContent();cur.texts[i]=tc.items.map(t=>t.str).join(' ')}
  const t=cur.texts[i],tl=t.toLowerCase();let at=tl.indexOf(q);
  while(at>=0&&hits.length<200){hits.push({i,s:t.slice(Math.max(0,at-40),at),m:t.slice(at,at+q.length),e:t.slice(at+q.length,at+q.length+50)});at=tl.indexOf(q,at+q.length)}
 }
 box.innerHTML=hits.length?'<div style="padding:8px 14px;color:var(--mut);font-size:13px">'+hits.length+_t(' съвпадения</div>')+hits.map(h=>'<button data-p="'+h.i+_t('"><b>стр. ')+h.i+'</b> · …'+esc(h.s)+'<mark>'+esc(h.m)+'</mark>'+esc(h.e)+'…</button>').join(''):_t('<div style="padding:10px 14px;color:var(--mut)">Няма намерен текст. Ако PDF-ът е сканиран, използвай „Разпознай текста на страницата“ от менюто ⋮.</div>');
 box.onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;const el=$('#stage').querySelector('.pg[data-i="'+b.dataset.p+'"]');if(el)el.scrollIntoView({block:'start'});box.hidden=true};
};

/* PDF annotations: vector ops per page, normalized 0..1 */
let tool='pen',color='#1a1a1a',thick=.0035;
function ovOf(i){const el=$('#stage').querySelector('.pg[data-i="'+i+'"]');let c=el.querySelector('canvas.ov');if(!c){c=document.createElement('canvas');c.className='ov';el.appendChild(c)}const dpr=Math.min(window.devicePixelRatio||1,2);const w=Math.round(el.clientWidth*dpr),h=Math.round(el.clientHeight*dpr);if(c.width!==w||c.height!==h){c.width=w;c.height=h}return c}
function paint(ctx,ops,W,H2){
 ctx.clearRect(0,0,W,H2);ctx.lineCap=ctx.lineJoin='round';
 for(const o of ops){
  if(o.t==='line'){ctx.save();if(o.hl){ctx.globalAlpha=.38;ctx.lineCap='butt'}ctx.strokeStyle=o.c;ctx.lineWidth=o.w*W;ctx.beginPath();o.p.forEach(([x,y],k)=>k?ctx.lineTo(x*W,y*H2):ctx.moveTo(x*W,y*H2));if(o.p.length===1)ctx.lineTo(o.p[0][0]*W+.1,o.p[0][1]*H2);ctx.stroke();ctx.restore()}
  else if(o.t==='text'){ctx.fillStyle=o.c;const fs=o.s*W;ctx.font='600 '+fs+'px Manrope, Arial, sans-serif';ctx.textBaseline='top';String(o.v).split('\n').forEach((ln,k)=>ctx.fillText(ln,o.x*W,o.y*H2+k*fs*1.25))}
  else if(o.t==='repl'){const px=o.x*W-2,py=o.y*H2-1,pw=o.w*W+4,ph=o.h*H2+2;ctx.fillStyle='#fff';ctx.fillRect(px,py,pw,ph);if(o.v){const fs=o.h*H2*.78;ctx.fillStyle='#111';ctx.font=fs+'px '+(o.serif?'"Times New Roman",Georgia,serif':'Arial,Helvetica,sans-serif');ctx.textBaseline='alphabetic';const tw=ctx.measureText(o.v).width;const k=tw>pw?Math.max(.6,pw/tw):1;ctx.save();ctx.translate(o.x*W,o.y*H2+o.h*H2*.8);ctx.scale(k,1);ctx.fillText(o.v,0,0);ctx.restore()}}
  else if(o.t==='img'&&sigImg){const w=o.w*W,h=w*sigImg.height/sigImg.width;ctx.drawImage(sigImg,o.x*W-w/2,o.y*H2-h/2,w,h)}
 }
}
function drawOps(i){const c=ovOf(i);const x=c.getContext('2d');paint(x,cur.ops[i]||[],c.width,c.height);
 if(cur.edit&&tool==='edit'&&cur.lines&&cur.lines[i]){x.save();x.strokeStyle='rgba(11,110,121,.55)';x.lineWidth=Math.max(1,c.width/700);x.setLineDash([6,4]);for(const l of cur.lines[i])x.strokeRect(l.x*c.width-2,l.y*c.height-1,l.w*c.width+4,l.h*c.height+2);x.restore()}}
async function linesFor(i){
 cur.lines=cur.lines||{};if(cur.lines[i])return cur.lines[i];
 const pg=await cur.pdf.getPage(i);const vp=pg.getViewport({scale:1});const tc=await pg.getTextContent();const items=[];
 for(const it of tc.items){if(!it.str||!it.str.trim())continue;const m=pdfjsLib.Util.transform(vp.transform,it.transform);if(Math.abs(m[1])>Math.abs(m[0])*.2)continue;const fh=Math.hypot(m[2],m[3])||10;
  const fam=((tc.styles||{})[it.fontName]||{}).fontFamily||'';items.push({x:m[4],y:m[5]-fh*.88,w:Math.max(it.width,fh*.4),h:fh*1.18,s:it.str,serif:/serif/i.test(fam)&&!/sans/i.test(fam)})}
 items.sort((a,b)=>a.y-b.y||a.x-b.x);const L=[];
 for(const it of items){const l=L.find(l=>Math.abs(l.y-it.y)<l.h*.45&&it.x-(l.x+l.w)<l.h*1.6&&it.x>=l.x-l.h*.5);if(l){const gap=it.x-(l.x+l.w);l.s+=(gap>l.h*.15&&!/\s$/.test(l.s)&&!/^\s/.test(it.s)?' ':'')+it.s;const r=Math.max(l.x+l.w,it.x+it.w);l.w=r-l.x;l.h=Math.max(l.h,it.h)}else L.push(Object.assign({},it))}
 let lines=L.map(l=>({x:l.x/vp.width,y:l.y/vp.height,w:l.w/vp.width,h:l.h/vp.height,s:l.s.trim(),serif:l.serif}));
 if(!lines.length){toast(_t('Сканирана страница — разпознавам текста…'),6000);const v2=pg.getViewport({scale:2.2});const c=document.createElement('canvas');c.width=v2.width;c.height=v2.height;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:v2}).promise;
  const data=await recognize(c);lines=linesOfData(data).filter(l=>(l.text||'').trim()).map(l=>({x:l.bbox.x0/c.width,y:l.bbox.y0/c.height,w:(l.bbox.x1-l.bbox.x0)/c.width,h:(l.bbox.y1-l.bbox.y0)/c.height,s:l.text.trim(),serif:false}));toast(lines.length?_t('Готово — докосни ред, за да го промениш'):_t('Не е открит текст на тази страница'),2500)}
 cur.lines[i]=lines;return lines;
}
async function prepEditLines(){for(const i of[...cur.vis])try{await linesFor(i);if(cur&&cur.edit&&tool==='edit')drawOps(i)}catch(e){}}
async function startPdfEdit(t){
 if(!cur||!cur.pdf)return;
 if(t==='sig'&&!lsGet('sig')){const ok=await drawSignature();if(!ok)return}
 if(t==='sig')await getSigImg();
 cur.edit=true;tool=t;editBar();$('#stage').classList.toggle('drawing',tool==='pen'||tool==='mark');
 toast(t==='sig'?_t('Докосни мястото, където да е подписът'):t==='edit'?_t('Докосни ред от текста, за да го промениш или изтриеш'):t==='text'?_t('Докосни мястото за текста'):_t('Пиши или рисувай върху страницата'),2600);if(t==='edit')prepEditLines();
}
function editBar(){
 const T=(k,l,ic)=>({label:l,icon:ic,on:tool===k,fn:()=>{tool=k;if(k==='sig')getSigImg();editBar();$('#stage').classList.toggle('drawing',k==='pen'||k==='mark');for(const i of cur.vis)if($('#stage').querySelector('.pg[data-i="'+i+'"] .ov')||k==='edit')drawOps(i);if(k==='edit'){toast(_t('Докосни ред от текста, за да го промениш или изтриеш'),2600);prepEditLines()}}});
 const C=c=>({sw:c,label:_t('Цвят'),on:color===c,fn:()=>{color=c;editBar()}});
 setBar([T('edit',_t('Промени текст'),IC.retext),T('pen',_t('Писалка'),IC.pen),T('mark',_t('Маркер'),IC.mark),T('text',_t('Текст'),IC.text),T('sig',_t('Подпис'),IC.sign),T('hand',_t('Превърти'),IC.hand),C('#1a1a1a'),C('#1F4FD1'),C('#D8301B'),
  {label:_t('Отмени'),icon:IC.undo,fn:()=>{const i=cur.undo.pop();if(i){cur.ops[i].pop();drawOps(i);cur.dirty=cur.undo.length>0}}},
  {label:_t('Готово'),icon:IC.ok,pri:true,fn:()=>{cur.edit=false;$('#stage').classList.remove('drawing');for(const i of cur.vis)if($('#stage').querySelector('.pg[data-i="'+i+'"] .ov'))drawOps(i);pdfBar();if(cur.dirty)toast(_t('Натисни „Запази“, за да запишеш промените'))}}]);
}
let stroke=null;
$('#stage').addEventListener('click',e=>{
 if(!cur||cur.kind!=='pdf'||!cur.edit||!['text','sig','edit'].includes(tool))return;
 const pg=e.target.closest('.pg');if(!pg)return;e.preventDefault();
 const i=+pg.dataset.i,r=pg.getBoundingClientRect();const pt=[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];
 const add=o=>{(cur.ops[i]=cur.ops[i]||[]).push(o);cur.undo.push(i);cur.dirty=true;drawOps(i)};
 if(tool==='text'){modal({title:_t('Добави текст'),input:'',area:true,ok:_t('Добави')}).then(t=>{if(t&&t.trim())add({t:'text',x:pt[0],y:pt[1],s:.026,c:color,v:t})});return}
 if(tool==='sig'){if(sigImg)add({t:'img',x:pt[0],y:pt[1],w:.3});return}
 if(tool==='edit'){(async()=>{let ls;try{ls=await linesFor(i)}catch(x){toast(_t('Текстът не може да се прочете'));return}drawOps(i);
  const pad=.006,l=ls.filter(l=>pt[0]>=l.x-pad&&pt[0]<=l.x+l.w+pad&&pt[1]>=l.y-pad&&pt[1]<=l.y+l.h+pad).sort((a,b)=>a.h-b.h)[0];
  if(!l){toast(_t('Докосни точно върху текст'),1800);return}
  const v=await modal({title:_t('Промени текста'),text:_t('Изтрий всичко, за да махнеш реда. Новият текст не измества текста около него.'),input:l.s,area:true,ok:_t('Промени')});
  if(v===null||v===l.s)return;add({t:'repl',x:l.x,y:l.y,w:l.w,h:l.h,v:v.replace(/\n/g,' '),serif:l.serif})})();return}
});
$('#stage').addEventListener('pointerdown',e=>{
 if(!cur||cur.kind!=='pdf'||!cur.edit||!(tool==='pen'||tool==='mark'))return;
 const pg=e.target.closest('.pg');if(!pg)return;e.preventDefault();
 const i=+pg.dataset.i,r=pg.getBoundingClientRect();const pt=[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];
 const add=o=>{(cur.ops[i]=cur.ops[i]||[]).push(o);cur.undo.push(i);cur.dirty=true;drawOps(i)};
 try{pg.setPointerCapture(e.pointerId)}catch(x){}
 stroke={i,r,o:tool==='mark'?{t:'line',c:'#FFD400',w:.022,hl:true,p:[pt]}:{t:'line',c:color,w:thick,p:[pt]}};add(stroke.o);
});
$('#stage').addEventListener('pointermove',e=>{if(!stroke)return;const r=stroke.r;stroke.o.p.push([(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]);
 if(stroke.o.hl){drawOps(stroke.i);return}
 const c=ovOf(stroke.i),x=c.getContext('2d'),p=stroke.o.p,W=c.width,H2=c.height;x.strokeStyle=stroke.o.c;x.lineWidth=stroke.o.w*W;x.lineCap='round';x.beginPath();x.moveTo(p[p.length-2][0]*W,p[p.length-2][1]*H2);x.lineTo(p[p.length-1][0]*W,p[p.length-1][1]*H2);x.stroke()});
['pointerup','pointercancel'].forEach(ev=>$('#stage').addEventListener(ev,()=>{if(stroke){const i=stroke.i;stroke=null;drawOps(i)}}));

function rotCanvas(src,cw){if(!cw)return src;const c=document.createElement('canvas');const s=cw%180!==0;c.width=s?src.height:src.width;c.height=s?src.width:src.height;const x=c.getContext('2d');if(cw===90)x.translate(c.width,0);else if(cw===180)x.translate(c.width,c.height);else x.translate(0,c.height);x.rotate(cw*Math.PI/180);x.drawImage(src,0,0);return c}
async function bakePdf(redact){
 await lib('pdflib');await getSigImg();const{PDFDocument}=PDFLib;
 const doc=await PDFDocument.load(cur.bytes,{ignoreEncryption:true});
 for(const[k,ops]of Object.entries(cur.ops)){
  if(!ops.length)continue;const page=doc.getPage(+k-1);const rot=((page.getRotation().angle%360)+360)%360;
  const ratio=cur.ratios[k]||cur.ratio0;const W=1600,H2=Math.round(W*ratio);
  const c=document.createElement('canvas');c.width=W;c.height=H2;paint(c.getContext('2d'),ops,W,H2);
  const u=rotCanvas(c,(360-rot)%360);
  const png=await doc.embedPng(u.toDataURL('image/png'));const b=page.getCropBox();
  page.drawImage(png,{x:b.x,y:b.y,width:b.width,height:b.height});
 }
 const baked=await doc.save();
 if(!redact)return baked;
 const red=Object.keys(cur.ops).filter(k=>cur.ops[k].some(o=>o.t==='repl')).map(Number);if(!red.length)return baked;
 const src=await PDFDocument.load(baked,{ignoreEncryption:true});const out=await PDFDocument.create();
 for(let i=1;i<=src.getPageCount();i++){
  if(!red.includes(i)){const[p]=await out.copyPages(src,[i-1]);out.addPage(p);continue}
  const pg=await cur.pdf.getPage(i);const v1=pg.getViewport({scale:1});const vp=pg.getViewport({scale:200/72});const c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
  await pg.render({canvasContext:x,viewport:vp}).promise;const oc=document.createElement('canvas');oc.width=c.width;oc.height=c.height;paint(oc.getContext('2d'),cur.ops[i],oc.width,oc.height);x.drawImage(oc,0,0);
  const jb=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));const im=await out.embedJpg(new Uint8Array(await jb.arrayBuffer()));const p=out.addPage([v1.width,v1.height]);p.drawImage(im,{x:0,y:0,width:v1.width,height:v1.height});
 }
 return out.save();
}
async function pagesFromCurrent(){
 let blob=cur.blob;
 if(cur.dirty){toast(_t('Прилагане на промените…'));blob=new Blob([await bakePdf()],{type:'application/pdf'})}
 const name=cur.name;await closeViewer(true);
 startOrg([new File([blob],name,{type:'application/pdf'})],name);
}
async function compressCurrent(){
 if(!cur||!cur.pdf)return;
 const lv=await menu(_t('Колко да се намали?'),[{label:_t('Силно (за имейл и Viber, по-ниско качество)')},{label:_t('Средно (препоръчително)')},{label:_t('Леко (почти без загуба)')}]);
 if(lv==null)return;
 const dpi=[90,130,170][lv],q=[.55,.7,.82][lv];
 const keep=$('#stage').innerHTML;const doc=cur.pdf,n=cur.n,name=cur.name,orig=cur.blob.size;
 loading(_t('Намаляване… 0 / ')+n,true);
 try{
  await lib('pdflib');const out=await PDFLib.PDFDocument.create();
  for(let i=1;i<=n;i++){
   const pg=await doc.getPage(i);const v=pg.getViewport({scale:1});const vp=pg.getViewport({scale:dpi/72});
   const c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
   await pg.render({canvasContext:x,viewport:vp}).promise;
   const jb=await new Promise(r=>c.toBlob(r,'image/jpeg',q));const im=await out.embedJpg(new Uint8Array(await jb.arrayBuffer()));
   const p=out.addPage([v.width,v.height]);p.drawImage(im,{x:0,y:0,width:v.width,height:v.height});
   setProg(i/n,_t('Намаляване… ')+i+' / '+n);
  }
  const bytes=await out.save();const blob=new Blob([bytes],{type:'application/pdf'});
  if(blob.size>=orig){$('#stage').innerHTML=keep;rerender();toast(_t('Файлът вече е достатъчно малък — не може да се намали повече'));return}
  const nm=base(name)+_t(' (намален).pdf');
  const ok=await modal({title:_t('Готово: ')+fmtSize(orig)+' → '+fmtSize(blob.size),text:_t('Текстът в намаления PDF вече не може да се маркира и търси.'),ok:_t('Отвори'),cancel:''});
  await record(blob,nm);openBlob(blob,nm,{rec:false});
 }catch(e){toast(_t('Неуспешно намаляване: ')+((e&&e.message)||''));$('#stage').innerHTML=keep;rerender()}
}

/* ---------- images ---------- */
async function viewImg(src){
 const b=src||cur.blob;cur.viewBlob=b;cur.url=URL.createObjectURL(b);
 $('#stage').innerHTML='<img class="imgv" id="imgv" alt="">';
 const im=$('#imgv');
 await new Promise((res,rej)=>{im.onload=res;im.onerror=()=>rej(new Error(_t('Браузърът не може да покаже тази снимка.')));im.src=cur.url});
 zoomImg();
 setBar([{label:_t('Изрежи'),icon:IC.crop,pri:true,fn:()=>cropImageCurrent()},{label:_t('В PDF'),icon:IC.pdf,fn:()=>startOrg([new File([b],base(cur.name)+'.jpg',{type:b.type||'image/jpeg'})],base(cur.name))},{label:_t('Текст'),icon:IC.ocr,fn:()=>ocrBlob(b)},{label:_t('Сподели'),icon:IC.share,fn:()=>shareCurrent()},{label:_t('Запази'),icon:IC.save,fn:()=>saveCurrent()}]);
 if(!thumbs[cur.key])safe(async()=>{const c=document.createElement('canvas');const s=240/im.naturalWidth;c.width=240;c.height=Math.round(im.naturalHeight*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);setThumb(cur.key,c.toDataURL('image/jpeg',.7))});
}
function zoomImg(){const im=$('#imgv');if(!im||!im.naturalWidth)return;im.style.width=Math.round(Math.min(fitW(),im.naturalWidth)*cur.zoom)+'px'}
async function heicToJpeg(blob){
 try{const bm=await createImageBitmap(blob);const c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;c.getContext('2d').drawImage(bm,0,0);return await new Promise(r=>c.toBlob(r,'image/jpeg',.92))}catch(e){}
 await lib('heic');const r=await heic2any({blob,toType:'image/jpeg',quality:.92});return Array.isArray(r)?r[0]:r;
}
async function viewHeic(){
 loading(_t('Преобразуване на снимката от iPhone…'));
 const jpg=await heicToJpeg(cur.blob);if(!cur)return;
 cur.jpg=jpg;await viewImg(jpg);
 setBar([{label:_t('Изрежи'),icon:IC.crop,fn:()=>cropImageCurrent()},{label:_t('Запази JPG'),icon:IC.save,pri:true,fn:()=>saveOut(base(cur.name)+'.jpg',cur.jpg)},{label:_t('Сподели JPG'),icon:IC.share,fn:()=>shareFile(cur.jpg,base(cur.name)+'.jpg')},{label:_t('В PDF'),icon:IC.pdf,fn:()=>startOrg([new File([cur.jpg],base(cur.name)+'.jpg',{type:'image/jpeg'})],base(cur.name))},{label:_t('Текст'),icon:IC.ocr,fn:()=>ocrBlob(cur.jpg)}]);
}

/* ---------- audio / video ---------- */
function viewMedia(){
 cur.url=URL.createObjectURL(cur.blob);const v=cur.kind==='video';
 $('#stage').innerHTML='<div class="media">'+(v?'<video controls playsinline src="'+cur.url+'"></video>':'<div class="disc"><svg class="ic" viewBox="0 0 24 24" style="width:80px;height:80px"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></div><audio controls src="'+cur.url+'"></audio>')+'</div>';
 const m=$('#stage').querySelector('video,audio');m.onerror=()=>msg(_t('Този формат не може да се пусне тук'),_t('Браузърът не поддържа кодека на файла. Запази го и го пусни с плейъра на телефона.'),);
 m.onloadedmetadata=()=>{if(isFinite(m.duration))$('#vMeta').textContent=Math.floor(m.duration/60)+':'+String(Math.round(m.duration%60)).padStart(2,'0')+_t(' мин · ')+fmtSize(cur.blob.size)};
 setBar(commonBar());
}

/* ---------- Word ---------- */
function clean(root){root.querySelectorAll('script,style,iframe,object,embed,link,meta,base,form').forEach(n=>n.remove());root.querySelectorAll('*').forEach(n=>{for(const a of[...n.attributes]){if(/^on/i.test(a.name)||(/^(href|src|action|xlink:href)$/i.test(a.name)&&/^\s*javascript:/i.test(a.value)))n.removeAttribute(a.name)}});root.querySelectorAll('a[href]').forEach(a=>{if(!/^https?:\/\//i.test(a.getAttribute('href')))a.removeAttribute('href');else{a.target='_blank';a.rel='noopener'}})}
async function viewDocx(){
 loading(_t('Отваряне на Word документ…'));await lib('mammoth');
 const r=await mammoth.convertToHtml({arrayBuffer:await cur.blob.arrayBuffer()});if(!cur)return;
 const d=document.createElement('div');d.className='paper';d.id='paper';d.innerHTML=r.value||_t('<p><i>Документът е празен.</i></p>');clean(d);
 $('#stage').innerHTML='';$('#stage').appendChild(d);d.addEventListener('input',()=>{cur.dirty=true});
 docBar();
}
function fmt(cmd,arg){document.execCommand(cmd,false,arg);cur.dirty=true;$('#paper')&&$('#paper').focus()}
function docBar(){
 if(cur.edit&&cur.kind==='docx'){setBar([
  {label:_t('Удебели'),io:true,icon:'<b style="font-size:19px;line-height:22px">B</b>',fn:()=>fmt('bold')},
  {label:_t('Курсив'),io:true,icon:'<i style="font-size:19px;line-height:22px;font-family:Georgia,serif">I</i>',fn:()=>fmt('italic')},
  {label:_t('Подчертай'),io:true,icon:'<u style="font-size:19px;line-height:22px">U</u>',fn:()=>fmt('underline')},
  {label:_t('Заглавие'),io:true,icon:'<b style="font-size:17px;line-height:22px">H</b>',fn:()=>{const b=document.queryCommandValue('formatBlock');fmt('formatBlock',/h2/i.test(b)?'p':'h2')}},
  {label:_t('Списък'),io:true,icon:'<svg class="ic" viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="12" r="1" fill="currentColor"/><circle cx="4.5" cy="18" r="1" fill="currentColor"/></svg>',fn:()=>fmt('insertUnorderedList')},
  {label:_t('Номера'),io:true,icon:'<b style="font-size:15px;line-height:22px">1.</b>',fn:()=>fmt('insertOrderedList')},
  {label:_t('Запази'),icon:IC.save,pri:true,fn:()=>saveCurrent()}]);
  $('#vbar').onpointerdown=e=>{if(e.target.closest('button'))e.preventDefault()};return}
 $('#vbar').onpointerdown=null;
 const extra=cur.edit&&cur.kind==='sheet'?[{label:_t('+ Редове'),icon:'<svg class="ic" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M12 15v6M9 18h6"/></svg>',fn:()=>{const ws=cur.wb.Sheets[cur.sheet];const R=XLSX.utils.decode_range(ws['!ref']||'A1:J1');R.e.r+=20;ws['!ref']=XLSX.utils.encode_range(R);drawSheet();cur.dirty=true}},{label:_t('+ Колона'),icon:'<svg class="ic" viewBox="0 0 24 24"><path d="M6 4v16M12 4v16M15 12h6M18 9v6"/></svg>',fn:()=>{const ws=cur.wb.Sheets[cur.sheet];const R=XLSX.utils.decode_range(ws['!ref']||'A1:A1');R.e.c+=1;ws['!ref']=XLSX.utils.encode_range(R);drawSheet();cur.dirty=true}}]:[];
setBar([{label:cur.edit?_t('Готово'):_t('Редактирай'),icon:cur.edit?IC.ok:IC.edit,pri:true,fn:()=>toggleEdit()},...extra,{label:_t('Сподели'),icon:IC.share,fn:()=>shareCurrent()},{label:_t('Запази'),icon:IC.save,fn:()=>saveCurrent()}])}
const xe=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function runs(node,st,out){for(const n of node.childNodes){if(n.nodeType===3){if(n.nodeValue)out.push('<w:r><w:rPr>'+(st.b?'<w:b/>':'')+(st.i?'<w:i/>':'')+(st.u?'<w:u w:val="single"/>':'')+(st.sz?'<w:sz w:val="'+st.sz+'"/>':'')+'</w:rPr><w:t xml:space="preserve">'+xe(n.nodeValue)+'</w:t></w:r>');continue}if(n.nodeType!==1)continue;const t=n.tagName;if(t==='BR'){out.push('<w:r><w:br/></w:r>');continue}runs(n,Object.assign({},st,{b:st.b||t==='B'||t==='STRONG',i:st.i||t==='I'||t==='EM',u:st.u||t==='U'}),out)}}
function para(el,st,pre=''){const o=[];if(pre)o.push('<w:r><w:t xml:space="preserve">'+xe(pre)+'</w:t></w:r>');runs(el,st,o);return'<w:p>'+o.join('')+'</w:p>'}
function blocks(root,out){for(const n of root.childNodes){if(n.nodeType===3){if(n.nodeValue.trim())out.push('<w:p><w:r><w:t xml:space="preserve">'+xe(n.nodeValue)+'</w:t></w:r></w:p>');continue}if(n.nodeType!==1)continue;const t=n.tagName;
 if(/^H[1-6]$/.test(t))out.push(para(n,{b:true,sz:[0,40,32,28,26,24,24][+t[1]]}));
 else if(t==='UL'||t==='OL'){let k=0;for(const li of n.children)if(li.tagName==='LI')out.push(para(li,{},t==='OL'?(++k)+'. ':'• '))}
 else if(t==='TABLE'){const rs=[...n.rows].map(r=>'<w:tr>'+[...r.cells].map(c=>'<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr>'+para(c,{})+'</w:tc>').join('')+'</w:tr>').join('');out.push('<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders><w:top w:val="single" w:sz="4"/><w:left w:val="single" w:sz="4"/><w:bottom w:val="single" w:sz="4"/><w:right w:val="single" w:sz="4"/><w:insideH w:val="single" w:sz="4"/><w:insideV w:val="single" w:sz="4"/></w:tblBorders></w:tblPr>'+rs+'</w:tbl><w:p/>')}
 else if(t==='HR')out.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
 else if(t==='P'||t==='LI')out.push(para(n,{}));else if(['DIV','SECTION','ARTICLE','BLOCKQUOTE'].includes(t))blocks(n,out);else out.push(para(n,{}))}}
async function buildDocx(root){
 await lib('jszip');const z=new JSZip();const body=[];blocks(root,body);
 z.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
 z.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
 z.file('word/document.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+(body.join('')||'<w:p/>')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>');
 return z.generateAsync({type:'blob',mimeType:MIME.docx});
}

/* ---------- Excel / CSV ---------- */
function decodeText(buf){let t=new TextDecoder('utf-8').decode(buf);if((t.match(/�/g)||[]).length>3){try{t=new TextDecoder('windows-1251').decode(buf)}catch(e){}}return t.replace(/^﻿/,'')}
async function viewSheet(){
 loading(_t('Отваряне на таблицата…'));await lib('xlsx');
 const buf=await cur.blob.arrayBuffer();const e=extOf(cur.name);
 cur.wb=(e==='csv'||e==='tsv')?XLSX.read(decodeText(buf),{type:'string',raw:false}):XLSX.read(buf,{type:'array',cellDates:true});
 if(!cur)return;cur.sheet=cur.wb.SheetNames[0];cur.edits={};drawSheet();docBar();
}
const MAXR=3000;
function drawSheet(){
 const wb=cur.wb,ws=wb.Sheets[cur.sheet];const st=$('#stage');
 const tabs=wb.SheetNames.length>1?'<div class="tabs">'+wb.SheetNames.map(n=>'<button data-s="'+esc(n)+'" aria-pressed="'+(n===cur.sheet)+'">'+esc(n)+'</button>').join('')+'</div>':'';
 if(!ws||!ws['!ref']){st.innerHTML=tabs+_t('<div class="msg"><p>Листът е празен.</p></div>');bindTabs();return}
 const R=XLSX.utils.decode_range(ws['!ref']);const last=Math.min(R.e.r,R.s.r+MAXR-1);
 let h='<table><thead><tr><th></th>';for(let c=R.s.c;c<=R.e.c;c++)h+='<th>'+XLSX.utils.encode_col(c)+'</th>';h+='</tr></thead><tbody>';
 for(let r=R.s.r;r<=last;r++){h+='<tr><td class="rn">'+(r+1)+'</td>';for(let c=R.s.c;c<=R.e.c;c++){const a=XLSX.utils.encode_cell({r,c}),cell=ws[a];const v=cell?(cell.w!=null?cell.w:cell.v instanceof Date?cell.v.toLocaleDateString(LOC):cell.v):'';h+='<td data-a="'+a+'"'+(cell&&cell.t==='n'?' class="n"':'')+(cur.edit?' contenteditable="true"':'')+'>'+esc(v)+'</td>'}h+='</tr>'}
 st.innerHTML=tabs+'<div class="grid">'+h+'</tbody></table></div>'+(last<R.e.r?_t('<p style="text-align:center;color:var(--mut)">Показани са първите ')+MAXR+_t(' реда от ')+(R.e.r-R.s.r+1)+'.</p>':'');
 for(const[a,v]of Object.entries(cur.edits[cur.sheet]||{})){const td=st.querySelector('td[data-a="'+a+'"]');if(td){td.textContent=v;td.classList.add('ed')}}
 bindTabs();
}
function bindTabs(){const t=$('#stage .tabs');if(t)t.onclick=e=>{const b=e.target.closest('[data-s]');if(b){cur.sheet=b.dataset.s;drawSheet()}}}
$('#stage').addEventListener('input',e=>{const td=e.target.closest&&e.target.closest('td[data-a]');if(!td||!cur||cur.kind!=='sheet')return;(cur.edits[cur.sheet]=cur.edits[cur.sheet]||{})[td.dataset.a]=td.textContent;td.classList.add('ed');cur.dirty=true});
function applyEdits(){for(const[sn,m]of Object.entries(cur.edits)){const ws=cur.wb.Sheets[sn];for(const[a,v]of Object.entries(m)){const s=v.trim();const num=s!==''&&/^-?[\d\s]*[.,]?\d+$/.test(s)?Number(s.replace(/\s/g,'').replace(',','.')):NaN;ws[a]=s[0]==='='&&s.length>1?{t:'n',f:s.slice(1)}:isNaN(num)?{t:'s',v:s}:{t:'n',v:num};const R=XLSX.utils.decode_range(ws['!ref']||a+':'+a),c=XLSX.utils.decode_cell(a);R.e.r=Math.max(R.e.r,c.r);R.e.c=Math.max(R.e.c,c.c);ws['!ref']=XLSX.utils.encode_range(R)}}}

/* ---------- text-based ---------- */
async function viewText(){
 const t=decodeText(await cur.blob.arrayBuffer());cur.text=t;
 const e=extOf(cur.name);let pretty=t;
 if(e==='json')try{pretty=JSON.stringify(JSON.parse(t),null,2)}catch(x){}
 if(e==='vcf')pretty=t.replace(/\r/g,'').split('\n').filter(l=>/^(FN|TEL|EMAIL|ORG|ADR|TITLE|NOTE)/i.test(l)).map(l=>l.replace(/^([A-Z]+)[^:]*:/i,(m,k)=>({FN:_t('Име'),TEL:'Телефон',EMAIL:_t('Имейл'),ORG:_t('Фирма'),ADR:_t('Адрес'),TITLE:_t('Длъжност'),NOTE:_t('Бележка')}[k.toUpperCase()]||k)+': ').replace(/;+/g,' ').trim()).join('\n')||t;
 if(e==='ics'){const ev=[...t.replace(/\r/g,'').replace(/\n[ \t]/g,'').matchAll(/BEGIN:VEVENT([\s\S]*?)END:VEVENT/g)].map(m=>{const g=k=>((m[1].match(new RegExp('^'+k+'[^:]*:(.*)$','m'))||[])[1]||'').replace(/\\n/g,'\n').replace(/\\,/g,',');const d=s=>s?s.replace(/^(\d{4})(\d{2})(\d{2})(T(\d{2})(\d{2}))?.*/,(x,y,mo,da,tt,hh,mi)=>da+'.'+mo+'.'+y+(tt?' '+hh+':'+mi:'')):'';return g('SUMMARY')+_t('\nКога: ')+d(g('DTSTART'))+(g('DTEND')?' – '+d(g('DTEND')):'')+(g('LOCATION')?_t('\nКъде: ')+g('LOCATION'):'')+(g('DESCRIPTION')?'\n'+g('DESCRIPTION'):'')});if(ev.length)pretty=ev.join('\n\n')}
 $('#stage').innerHTML='<div class="paper txt" id="tv"></div>';$('#tv').textContent=pretty;
 setBar([{label:cur.edit?_t('Готово'):_t('Редактирай'),icon:cur.edit?IC.ok:IC.edit,pri:true,fn:()=>toggleEdit()},{label:_t('Копирай'),icon:IC.text,fn:()=>navigator.clipboard.writeText(cur.text).then(()=>toast(_t('Копирано')),()=>toast(_t('Не може да се копира')))},{label:_t('Сподели'),icon:IC.share,fn:()=>shareCurrent()},{label:_t('Запази'),icon:IC.save,fn:()=>saveCurrent()}]);
}
async function viewRtf(){
 const t=decodeText(await cur.blob.arrayBuffer());
 let s=t.replace(/\\par[d]?/g,'\n').replace(/\{\\\*[^{}]*\}/g,'').replace(/\\'([0-9a-f]{2})/gi,(m,h)=>new TextDecoder('windows-1251').decode(new Uint8Array([parseInt(h,16)]))).replace(/\\u(-?\d+)\??/g,(m,n)=>String.fromCharCode(n<0?65536+ +n:+n)).replace(/\\[a-z]+-?\d* ?/gi,'').replace(/[{}]/g,'');
 $('#stage').innerHTML='<div class="paper" id="tv" style="white-space:pre-wrap"></div>';$('#tv').textContent=s.trim();setBar(commonBar());
}
async function viewZipText(){
 loading(_t('Отваряне…'));await lib('jszip');const z=await JSZip.loadAsync(await cur.blob.arrayBuffer());const P=new DOMParser();const st=$('#stage');
 if(z.file('content.xml')&&!z.file('ppt/presentation.xml')){const x=P.parseFromString(await z.file('content.xml').async('string'),'application/xml');const out=[];const walk=n=>{for(const c of n.childNodes){if(c.nodeType!==1)continue;if(c.tagName==='text:h')out.push('<h2>'+esc(c.textContent)+'</h2>');else if(c.tagName==='text:p')out.push('<p>'+esc(c.textContent)+'</p>');else walk(c)}};walk(x.documentElement);st.innerHTML='<div class="paper">'+(out.join('')||_t('<p>Няма текст.</p>'))+'</div>';setBar(commonBar());return}
 const files=Object.keys(z.files).filter(f=>/^ppt\/slides\/slide\d+\.xml$/.test(f)).sort((a,b)=>+a.match(/(\d+)\.xml/)[1]-+b.match(/(\d+)\.xml/)[1]);
 let h=_t('<div class="msg" style="margin-top:0"><p>Показва се текстът от слайдовете — без оформление.</p></div>');
 for(let k=0;k<files.length;k++){const x=P.parseFromString(await z.file(files[k]).async('string'),'application/xml');const ps=[...x.getElementsByTagName('a:p')].map(p=>[...p.getElementsByTagName('a:t')].map(t=>t.textContent).join('')).filter(Boolean);h+=_t('<div class="slide"><h3>Слайд ')+(k+1)+'</h3>'+ps.map(p=>'<p>'+esc(p)+'</p>').join('')+'</div>'}
 st.innerHTML=h;$('#vMeta').textContent=files.length+_t(' слайда · ')+fmtSize(cur.blob.size);setBar(commonBar());
}
async function viewEpub(){
 loading(_t('Отваряне на книгата…'));await lib('jszip');const z=await JSZip.loadAsync(await cur.blob.arrayBuffer());const P=new DOMParser();
 const cont=P.parseFromString(await z.file('META-INF/container.xml').async('string'),'application/xml');const opfPath=cont.querySelector('rootfile').getAttribute('full-path');const dir=opfPath.includes('/')?opfPath.replace(/[^/]+$/,''):'';
 const opf=P.parseFromString(await z.file(opfPath).async('string'),'application/xml');const man={};opf.querySelectorAll('manifest item').forEach(i=>man[i.getAttribute('id')]=i.getAttribute('href'));
 const ids=[...opf.querySelectorAll('spine itemref')].map(i=>i.getAttribute('idref'));let html='';
 for(const id of ids){const f=z.file(dir+decodeURIComponent(man[id]||''));if(!f)continue;const d=P.parseFromString(await f.async('string'),'text/html');d.querySelectorAll('img,image,svg').forEach(n=>n.remove());html+=d.body?d.body.innerHTML:''}
 const d=document.createElement('div');d.className='paper';d.innerHTML=html||_t('<p>Няма текст.</p>');clean(d);$('#stage').innerHTML='';$('#stage').appendChild(d);setBar(commonBar());
}

/* ---------- archives ---------- */
async function viewZip(){
 loading(_t('Отваряне на архива…'));await lib('jszip');
 let z;try{z=await JSZip.loadAsync(await cur.blob.arrayBuffer())}catch(e){throw new Error(_t('Архивът е повреден или защитен с парола.'))}
 cur.zip=z;const files=Object.values(z.files).filter(f=>!f.dir&&!/(^|\/)(__MACOSX|\.DS_Store)/.test(f.name));
 $('#vMeta').textContent=files.length+_t(' файла · ')+fmtSize(cur.blob.size);
 $('#stage').innerHTML='<div class="zl"><ul class="fl" id="zl">'+files.map((f,i)=>{const k=kindOf(f.name);const t=tag(k,f.name);const nm=f.name.split('/').pop();const dir=f.name.includes('/')?f.name.replace(/[^/]+$/,''):'';return'<li style="grid-template-columns:40px minmax(0,1fr) auto"><span class="ft" style="background:'+t.c+'">'+esc(t.t)+'</span><button class="fn" data-z="'+i+'"><b>'+esc(nm)+'</b><small>'+esc(dir||'')+(f._data&&f._data.uncompressedSize?fmtSize(f._data.uncompressedSize):'')+'</small></button><span class="ra"><button data-zs="'+i+_t('" aria-label="Запази">')+IC.save+'</button></span></li>'}).join('')+'</ul></div>';
 const blobOf=async f=>{const b=await f.async('blob');const nm=f.name.split('/').pop();return new File([b],nm,{type:MIME[extOf(nm)]||''})};
 $('#zl').onclick=async e=>{const o=e.target.closest('[data-z]'),s=e.target.closest('[data-zs]');const f=files[+(o||s||{dataset:{}}).dataset[o?'z':'zs']];if(!f)return;const b=await blobOf(f);if(s)saveOut(b.name,b);else openBlob(b,b.name,{rec:false,parent:{blob:cur.blob,name:cur.name}})};
 setBar([{label:_t('Извлечи всички'),icon:IC.save,pri:true,fn:async()=>{if(files.length>20&&!await modal({title:_t('Да запазя ли ')+files.length+_t(' файла?'),text:_t('Всеки ще се запише поотделно в „Изтеглени“.'),ok:_t('Запази всички')}))return;for(const f of files){await saveOut(f.name.split('/').pop(),await blobOf(f));await sleep(350)}}},...commonBar()]);
}

/* ---------- e-mail (.eml) ---------- */
function bytesFrom(s){return Uint8Array.from(s,c=>c.charCodeAt(0)&255)}
function decodeWords(s){return String(s||'').replace(/=\?([^?]+)\?([BQ])\?([^?]*)\?=/gi,(m,cs,enc,txt)=>{try{const by=enc.toUpperCase()==='B'?bytesFrom(atob(txt)):bytesFrom(txt.replace(/_/g,' ').replace(/=([0-9A-F]{2})/gi,(x,h)=>String.fromCharCode(parseInt(h,16))));return new TextDecoder(cs).decode(by)}catch(e){return txt}})}
function parseMime(raw){
 const i=raw.search(/\r?\n\r?\n/);const head=i<0?raw:raw.slice(0,i),body=i<0?'':raw.slice(i).replace(/^\r?\n\r?\n/,'');
 const hd={};head.replace(/\r?\n[ \t]+/g,' ').split(/\r?\n/).forEach(l=>{const m=l.match(/^([\w-]+):\s*(.*)$/);if(m)hd[m[1].toLowerCase()]=m[2]});
 const ct=hd['content-type']||'text/plain';const bd=(ct.match(/boundary="?([^";]+)"?/i)||[])[1];
 if(/^multipart\//i.test(ct)&&bd){const parts=body.split('--'+bd).slice(1).filter(p=>!/^--/.test(p)).map(p=>parseMime(p.replace(/^\r?\n/,'')));return{hd,ct,parts}}
 return{hd,ct,body};
}
function partBytes(p){const enc=(p.hd['content-transfer-encoding']||'').toLowerCase();if(enc==='base64'){try{return bytesFrom(atob(p.body.replace(/\s+/g,'')))}catch(e){return new Uint8Array()}}if(enc==='quoted-printable'){const s=p.body.replace(/=\r?\n/g,'').replace(/=([0-9A-F]{2})/gi,(x,h)=>String.fromCharCode(parseInt(h,16)));return bytesFrom(s)}return bytesFrom(p.body)}
function partText(p){const cs=(p.ct.match(/charset="?([^";]+)"?/i)||[])[1]||'utf-8';try{return new TextDecoder(cs).decode(partBytes(p))}catch(e){return new TextDecoder().decode(partBytes(p))}}
async function viewEml(){
 const buf=new Uint8Array(await cur.blob.arrayBuffer());let raw='';for(let i=0;i<buf.length;i+=8192)raw+=String.fromCharCode.apply(null,buf.subarray(i,i+8192));
 const root=parseMime(raw);let text=null,html=null;const att=[];
 const walk=p=>{if(p.parts){p.parts.forEach(walk);return}const disp=p.hd['content-disposition']||'';const fn=decodeWords((disp.match(/filename\*?="?([^";]+)"?/i)||p.ct.match(/name="?([^";]+)"?/i)||[])[1]||'');
  if(fn||/attachment/i.test(disp))att.push({name:fn||_t('прикачен файл'),p});else if(/text\/html/i.test(p.ct)&&html==null)html=partText(p);else if(/text\/plain/i.test(p.ct)&&text==null)text=partText(p)};
 walk(root);const h=root.hd;
 const d=document.createElement('div');d.className='paper';
 d.innerHTML=_t('<div style="border-bottom:1px solid #ddd;padding-bottom:12px;margin-bottom:16px;font-size:14px"><h2 style="margin:0 0 8px;font-size:20px" id="eS"></h2><div><b>От:</b> <span id="eF"></span></div><div><b>До:</b> <span id="eT"></span></div><div style="color:#666" id="eD"></div></div><div id="eB"></div>')+(att.length?_t('<h3 style="font-size:15px;margin-top:20px">Прикачени файлове</h3><ul class="fl" id="eA"></ul>'):'');
 $('#stage').innerHTML='';$('#stage').appendChild(d);
 $('#eS').textContent=decodeWords(h.subject)||_t('(без тема)');$('#eF').textContent=decodeWords(h.from);$('#eT').textContent=decodeWords(h.to);$('#eD').textContent=h.date||'';
 if(html){const b=document.createElement('div');b.innerHTML=html;clean(b);b.querySelectorAll('img').forEach(i=>{if(!/^data:/i.test(i.getAttribute('src')||''))i.remove()});$('#eB').appendChild(b)}else{const b=$('#eB');b.style.whiteSpace='pre-wrap';b.textContent=text||''}
 if(att.length){$('#eA').innerHTML=att.map((a,i)=>{const t=tag(kindOf(a.name),a.name);return'<li style="color:#111"><span class="ft" style="background:'+t.c+'">'+esc(t.t)+'</span><button class="fn" data-ea="'+i+'"><b>'+esc(a.name)+'</b></button><span></span></li>'}).join('');
  $('#eA').onclick=e=>{const b=e.target.closest('[data-ea]');if(!b)return;const a=att[+b.dataset.ea];const f=new File([partBytes(a.p)],a.name,{type:(a.p.ct.split(';')[0]||'').trim()});openBlob(f,a.name,{rec:false,parent:{blob:cur.blob,name:cur.name}})}}
 setBar(commonBar());
}

/* ---------- electronically signed (.p7s/.p7m) ---------- */
function derLen(b,i){let l=b[i++];if(l&0x80){const n=l&0x7f;l=0;for(let k=0;k<n;k++)l=l*256+b[i++]}return[l,i]}
function findContent(b){
 // walk PKCS#7 SignedData looking for the eContent OCTET STRING (largest octet string inside [0] of encapContentInfo)
 let best=null;
 const walk=(s,e,depth)=>{let i=s;while(i<e&&depth<12){const t=b[i];const[l,j]=derLen(b,i+1);const end=j+l;if(end>e||l<0)return;
  if(t===0x04&&(!best||l>best[1]-best[0]))best=[j,end];
  if(t===0x24){let k=j,parts=[];while(k<end){const[l2,j2]=derLen(b,k+1);parts.push(b.subarray(j2,j2+l2));k=j2+l2}const tot=parts.reduce((a,p)=>a+p.length,0);if(!best||tot>best[1]-best[0]){const m=new Uint8Array(tot);let o=0;for(const p of parts){m.set(p,o);o+=p.length}best=[0,tot,m]}}
  if(t&0x20)walk(j,end,depth+1);i=end}};
 walk(0,b.length,0);if(!best)return null;return best[2]||b.subarray(best[0],best[1]);
}
function signerNames(b){const names=new Set();
 for(let i=0;i<b.length-6;i++){if(b[i]===0x06&&b[i+1]===0x03&&b[i+2]===0x55&&b[i+3]===0x04&&b[i+4]===0x03){const t=b[i+5],l=b[i+6];if([0x0c,0x13,0x14,0x16].includes(t)&&l<128){names.add(new TextDecoder().decode(b.subarray(i+7,i+7+l)))}}}
 return[...names];
}
async function viewP7(){
 let b=new Uint8Array(await cur.blob.arrayBuffer());
 const txt=new TextDecoder().decode(b.subarray(0,64));
 if(/-----BEGIN/.test(txt)){const s=new TextDecoder().decode(b).replace(/-----[^-]+-----/g,'').replace(/\s+/g,'');b=bytesFrom(atob(s))}
 else if(/^[A-Za-z0-9+/=\s]+$/.test(txt)){try{b=bytesFrom(atob(new TextDecoder().decode(b).replace(/\s+/g,'')))}catch(e){}}
 const inner=findContent(b);const names=signerNames(b).filter(n=>!/(CA|Root|Certification|Authority|Qualified)/i.test(n)).slice(0,4);
 const innerName=cur.name.replace(/\.p7[sm]$/i,'');
 if(inner&&inner.length>64){
  const f=new File([inner],innerName||_t('документ'),{type:MIME[extOf(innerName)]||''});
  await modal({title:_t('Документ с електронен подпис'),text:(names.length?_t('Подписан от: ')+names.join(', ')+'\n\n':'')+_t('Показва се документът отвътре. Подписът не се проверява за валидност.'),ok:_t('Покажи документа'),cancel:''});
  openBlob(f,innerName||_t('документ.pdf'),{rec:false,parent:null});return;
 }
 msg(_t('Отделен файл с подпис'),_t('Това е само електронният подпис (без документа вътре). Документът обикновено е изпратен като отделен файл със същото име без „.p7s“.')+(names.length?_t(' Подписан от: ')+names.join(', ')+'.':''));setBar(commonBar());
}

/* ---------- unknown ---------- */
async function viewUnknown(){
 const e=extOf(cur.name);
 const buf=new Uint8Array(await cur.blob.slice(0,4096).arrayBuffer());
 if(buf[0]===0x25&&buf[1]===0x50&&buf[2]===0x44&&buf[3]===0x46){cur.kind='pdf';return viewPdf()}
 if(buf[0]===0x50&&buf[1]===0x4b){cur.kind='zip';return viewZip()}
 let bin=0;for(const x of buf)if(x===0||x<9)bin++;
 if(buf.length&&bin/buf.length<.02){cur.kind='text';return viewText()}
 const why={doc:_t('Старият формат на Word (.doc, 97–2003) не може да се покаже напълно в браузър.'),ppt:_t('Старият формат на PowerPoint (.ppt) не може да се покаже в браузър.'),rar:_t('RAR и 7z архиви идват в следващата версия. Засега ги отвори с друго приложение.'),msg:_t('Писмата от Outlook (.msg) не могат да се покажат тук. Запази ги като .eml от Outlook.')}[kindOf(cur.name)]||'„'+cur.name+_t('“ е в формат, който не може да се покаже в браузър.');
 msg(_t('Не може да се покаже тук'),why+_t(' Можеш да го споделиш към друго приложение или да го запазиш.'));
 setBar([{label:_t('Отвори с…'),icon:IC.open,pri:true,fn:()=>shareCurrent()},...commonBar()]);
}

/* ---------- edit toggle / save / share ---------- */
async function toggleEdit(){
 if(!cur)return;
 if(cur.edit){cur.edit=false;
  if(cur.kind==='docx'){$('#paper').contentEditable='false';docBar()}
  if(cur.kind==='sheet'){drawSheet();docBar()}
  if(cur.kind==='text'){const ta=$('#ta');if(ta){cur.text=ta.value}viewTextAfterEdit()}
  return}
 cur.edit=true;
 if(cur.kind==='docx'){$('#paper').contentEditable='true';$('#paper').dataset.ph=_t('Започни да пишеш тук…');$('#paper').focus();if(!cur.isNew)toast(_t('Пиши директно в документа. Снимките и сложното оформление може да не се запазят.'),4000);docBar()}
 else if(cur.kind==='sheet'){drawSheet();docBar();toast(_t('Докосни клетка и пиши'),2500)}
 else if(cur.kind==='text'){$('#stage').innerHTML='<div class="paper" style="padding:0"><textarea class="txt" id="ta" spellcheck="false"></textarea></div>';const ta=$('#ta');ta.value=cur.text;ta.oninput=()=>{cur.dirty=true};ta.focus();setBar([{label:_t('Готово'),icon:IC.ok,pri:true,fn:()=>toggleEdit()},{label:_t('Запази'),icon:IC.save,fn:()=>saveCurrent()}])}
}
function viewTextAfterEdit(){$('#stage').innerHTML='<div class="paper txt" id="tv"></div>';$('#tv').textContent=cur.text;setBar([{label:_t('Редактирай'),icon:IC.edit,pri:true,fn:()=>toggleEdit()},{label:_t('Сподели'),icon:IC.share,fn:()=>shareCurrent()},{label:_t('Запази'),icon:IC.save,fn:()=>saveCurrent()}])}
async function buildOut(){
 if(cur.kind==='pdf'){let red=false;if(Object.values(cur.ops).some(a=>a.some(o=>o.t==='repl'))){const c=await menu(_t('Как да запазя промените в текста?'),[{label:_t('Обикновено (бързо, текстът остава търсим)')},{label:_t('Поверително – заличи старото напълно')}]);if(c==null)throw{cancel:1};red=c===1}
  toast(_t('Подготвяне…'));return[new Blob([await bakePdf(red)],{type:'application/pdf'}),base(cur.name)+_t(' (редактиран).pdf')]}
 if(cur.isNew&&(cur.kind==='docx'||cur.kind==='sheet')){const nm=await modal({title:_t('Име на файла'),input:base(cur.name),ok:_t('Запази')});if(nm===null)throw{cancel:1};cur.newName=(nm.trim()||base(cur.name)).replace(/[\\/:*?"<>|]/g,'')}
 if(cur.kind==='docx')return[await buildDocx($('#paper')),cur.isNew?cur.newName+'.docx':base(cur.name)+_t(' (редактиран).docx')];
 if(cur.kind==='sheet'){applyEdits();return[new Blob([XLSX.write(cur.wb,{type:'array',bookType:'xlsx'})],{type:MIME.xlsx}),cur.isNew?cur.newName+'.xlsx':base(cur.name)+_t(' (редактиран).xlsx')]}
 const ta=$('#ta');if(ta)cur.text=ta.value;return[new Blob([cur.text],{type:'text/plain'}),base(cur.name)+_t(' (редактиран).')+(extOf(cur.name)||'txt')];
}
async function saveCurrent(){
 if(!cur)return;
 try{
  if(!cur.dirty){if(cur.kind==='heic'&&cur.jpg)return saveOut(base(cur.name)+'.jpg',cur.jpg);return saveOut(cur.name,cur.blob)}
  const[out,name]=await buildOut();
  const ok=await saveOut(name,out);
  if(ok){cur.dirty=false;await record(out,name);if(cur.isNew){cur.isNew=false;cur.name=name;$('#vName').textContent=name}if(cur.kind==='pdf'){await closeViewer(true);openBlob(out,name,{rec:false})}}
 }catch(e){if(e&&e.cancel)return;toast(_t('Грешка при запазване: ')+((e&&e.message)||''))}
}
async function shareCurrent(){
 if(!cur)return;
 try{if(cur.dirty){const[out,name]=await buildOut();await shareFile(out,name)}else if(cur.kind==='heic'&&cur.jpg)await shareFile(cur.jpg,base(cur.name)+'.jpg');else await shareFile(cur.blob,cur.name)}
 catch(e){if(e&&e.cancel)return;toast(_t('Грешка: ')+((e&&e.message)||''))}
}

/* ================= PDF builder / page organizer ================= */
let org=null;
async function readSrc(f,name){
 let kind=kindOf(name||f.name,f.type);
 if(kind==='heic'){f=new File([await heicToJpeg(f)],base(f.name)+'.jpg',{type:'image/jpeg'});kind='img'}
 if(kind!=='pdf'&&kind!=='img')return null;
 const s={name:name||f.name,kind,blob:f};
 if(kind==='pdf'){await lib('pdf');s.bytes=new Uint8Array(await f.arrayBuffer());s.doc=await pdfjsLib.getDocument({data:s.bytes.slice(),isEvalSupported:false}).promise;s.n=s.doc.numPages}else s.url=URL.createObjectURL(f);
 return s;
}
async function addSources(files){
 const bad=[];
 for(const f of files){let s=null;try{s=await readSrc(f)}catch(e){}if(!s){bad.push(f.name);continue}
  const si=org.src.push(s)-1;if(s.kind==='pdf')for(let p=0;p<s.n;p++)org.items.push({si,p,rot:0});else org.items.push({si,p:-1,rot:0})}
 if(bad.length)toast(_t('Пропуснати (не са PDF или снимка): ')+bad.join(', '));
 drawOrg();
}
async function startOrg(files,title){
 org={src:[],items:[],title:title||_t('Нов PDF')};
 $('#org').hidden=false;layerOpened();document.body.style.overflow='hidden';$('#oTitle').textContent=org.title;$('#og').innerHTML=_t('<div class="load">Зареждане…<div class="prog"><i></i></div></div>');
 await addSources(files);
}
function closeOrg(){if(org){org.src.forEach(s=>{if(s.url)URL.revokeObjectURL(s.url);if(s.doc)safe(()=>s.doc.destroy())});if(org.obs)org.obs.disconnect()}org=null;$('#org').hidden=true;$('#og').innerHTML='';if($('#viewer').hidden)document.body.style.overflow=''}
$('#oBack').onclick=()=>{closeOrg();layersClosed()};
$('#oAddB').onclick=()=>$('#oAdd').click();
$('#oAdd').onchange=e=>{const fs=[...e.target.files];e.target.value='';if(fs.length&&org)addSources(fs)};
function drawOrg(){
 $('#oInfo').textContent=org.items.length+_t(' страници · подреди със стрелките');
 $('#og').innerHTML=org.items.map((it,k)=>{const s=org.src[it.si];return'<div class="tile" data-k="'+k+'"><div class="th">'+(s.kind==='img'?'<img alt="" src="'+s.url+'" style="transform:rotate('+it.rot+'deg)">':'<canvas data-k="'+k+'" style="transform:rotate('+it.rot+'deg)"></canvas>')+'</div><div class="tl2">'+(k+1)+'. '+esc(s.name)+(s.kind==='pdf'?_t(' · стр. ')+(it.p+1):'')+_t('</div><div class="tb"><button data-a="l" aria-label="Премести наляво">←</button><button data-a="r" aria-label="Завърти">↻</button><button data-a="x" aria-label="Премахни">✕</button><button data-a="n" aria-label="Премести надясно">→</button></div></div>')}).join('')||_t('<div class="empty">Добави PDF файлове или снимки.</div>');
 if(org.obs)org.obs.disconnect();
 org.obs=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){org.obs.unobserve(e.target);thumb(e.target)}},{root:$('#og'),rootMargin:'400px'});
 $('#og').querySelectorAll('canvas[data-k]').forEach(c=>org.obs.observe(c));
}
async function thumb(c){const it=org&&org.items[+c.dataset.k];if(!it)return;try{const pg=await org.src[it.si].doc.getPage(it.p+1);const v=pg.getViewport({scale:1});const vp=pg.getViewport({scale:260/Math.max(v.width,v.height)});c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise}catch(e){}}
$('#og').onclick=e=>{const b=e.target.closest('button[data-a]');if(!b)return;const k=+b.closest('.tile').dataset.k,a=b.dataset.a,I=org.items;
 if(a==='x')I.splice(k,1);if(a==='r')I[k].rot=(I[k].rot+90)%360;if(a==='l'&&k>0)[I[k-1],I[k]]=[I[k],I[k-1]];if(a==='n'&&k<I.length-1)[I[k+1],I[k]]=[I[k],I[k+1]];
 drawOrg();const t=$('#og').querySelector('.tile[data-k="'+(a==='l'?Math.max(0,k-1):a==='n'?Math.min(I.length-1,k+1):k)+'"]');t&&t.querySelector('button[data-a="'+a+'"]')?.focus();
};
async function imgJpeg(blob,max=2200,q=.86){const bm=await createImageBitmap(blob);const s=Math.min(1,max/Math.max(bm.width,bm.height));const c=document.createElement('canvas');c.width=Math.round(bm.width*s);c.height=Math.round(bm.height*s);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',q))}
$('#oSave').onclick=async()=>{
 if(!org||!org.items.length){toast(_t('Няма страници'));return}
 const nm=await modal({title:_t('Име на файла'),input:org.title===_t('Нов PDF')?_t('Документ ')+new Date().toLocaleDateString(LOC):base(org.title),ok:_t('Създай')});if(nm===null)return;
 const b=$('#oSave');b.disabled=true;b.textContent=_t('Създаване…');
 try{
  await lib('pdflib');const{PDFDocument,degrees}=PDFLib;const out=await PDFDocument.create();const docs={};
  for(const it of org.items){const s=org.src[it.si];
   if(s.kind==='pdf'){if(!docs[it.si])docs[it.si]=await PDFDocument.load(s.bytes,{ignoreEncryption:true});const[pg]=await out.copyPages(docs[it.si],[it.p]);pg.setRotation(degrees((pg.getRotation().angle+it.rot)%360));out.addPage(pg)}
   else{const jb=await imgJpeg(s.blob);const im=await out.embedJpg(new Uint8Array(await jb.arrayBuffer()));const land=im.width>im.height;const W=land?842:595,H2=land?595:842,M=20;const sc=Math.min((W-2*M)/im.width,(H2-2*M)/im.height);const w=im.width*sc,h=im.height*sc;const pg=out.addPage([W,H2]);pg.drawImage(im,{x:(W-w)/2,y:(H2-h)/2,width:w,height:h});if(it.rot)pg.setRotation(degrees(it.rot))}
  }
  const blob=new Blob([await out.save()],{type:'application/pdf'});const name=(nm.trim()||_t('Документ')).replace(/[\\/:*?"<>|]/g,'')+'.pdf';
  closeOrg();await record(blob,name);openBlob(blob,name,{rec:false});toast(_t('PDF е създаден · „Запази“ или „Сподели“'),3500);
 }catch(e){toast(_t('Неуспешно създаване: ')+((e&&e.message)||''))}
 finally{b.disabled=false;b.textContent=_t('Запази PDF')}
};

/* ================= scanner: camera (auto-capture) → crop (loupe) → perspective → filter ================= */
let sc=null;// {mode:'doc'|'text', pages:[{src,quad,filter,rot,out}], stream, auto, queue}
let autoOn=lsGet('autoShot')!=='0';
function scanSession(mode){return{mode,pages:[],filter:lsGet('scanFilter')||'doc',queue:[]}}
async function openScanner(mode='doc'){
 sc=scanSession(mode);
 $('#scan').hidden=false;layerOpened();document.body.style.overflow='hidden';
 $('#scTitle').textContent=mode==='text'?_t('Снимай текста'):_t('Сканиране');
 $('#scStack').hidden=$('#scDone').hidden=mode==='text';
 $('#scAuto').hidden=mode==='text';updAutoBtn();
 showCam();
}
function updAutoBtn(){const b=$('#scAuto');b.textContent=autoOn?_t('АВТО'):_t('РЪЧНО');b.classList.toggle('on',autoOn);b.setAttribute('aria-label',autoOn?_t('Автоматично снимане е включено'):_t('Автоматично снимане е изключено'))}
$('#scAuto').onclick=()=>{autoOn=!autoOn;lsSet('autoShot',autoOn?'1':'0');updAutoBtn();toast(autoOn?_t('Автоматично снимане: включено'):_t('Автоматично снимане: изключено'),1800);clearOv()};
async function showCam(){
 $('#scCam').hidden=false;$('#scCrop').hidden=true;updStack();
 $('#scHint').textContent=sc.mode==='text'?_t('Снимай страницата, после огради текста'):autoOn?_t('Насочи камерата към документа — ще снимам сам'):_t('Насочи камерата към документа');
 if(sc.stream){startLive();return}
 try{
  sc.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:3840},height:{ideal:2160}},audio:false});
  const v=$('#scVideo');v.srcObject=sc.stream;await v.play().catch(()=>{});
  const tr=sc.stream.getVideoTracks()[0];const caps=tr.getCapabilities?tr.getCapabilities():{};if(caps.focusMode&&caps.focusMode.includes('continuous'))tr.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(()=>{});$('#scTorch').hidden=!caps.torch;
  startLive();
 }catch(e){
  $('#scHint').textContent=_t('Няма достъп до камерата — избери снимка отдолу');
  if(MOBILE)$('#scFile').click();
 }
}
function stopCam(){stopLive();if(sc&&sc.stream){sc.stream.getTracks().forEach(t=>t.stop());sc.stream=null}$('#scVideo').srcObject=null}
function closeScanner(){stopCam();sc=null;$('#scan').hidden=true;if($('#viewer').hidden&&$('#org').hidden)document.body.style.overflow=''}
$('#scClose').onclick=async()=>{
 if(sc&&sc.cropOnly){cropDone(null);return}
 if(sc&&!$('#scCrop').hidden&&sc.mode!=='text'){cropDone(null);return}
 if(sc&&sc.pages.length&&!await modal({title:_t('Да откажа ли сканирането?'),text:_t('Сканираните ')+sc.pages.length+_t(' страници ще се изгубят.'),ok:_t('Откажи'),cancel:_t('Продължи')}))return;closeScanner();layersClosed()};
$('#scTorch').onclick=async()=>{const tr=sc&&sc.stream&&sc.stream.getVideoTracks()[0];if(!tr)return;sc.torch=!sc.torch;try{await tr.applyConstraints({advanced:[{torch:sc.torch}]});$('#scTorch').classList.toggle('on',sc.torch)}catch(e){}};
async function grabPhoto(){
 const v=$('#scVideo');let blob=null;
 try{if(window.ImageCapture){const ic=new ImageCapture(sc.stream.getVideoTracks()[0]);blob=await ic.takePhoto()}}catch(e){blob=null}
 if(!blob){const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.95))}
 $('#scFlash').animate([{opacity:.85},{opacity:0}],{duration:350});
 return blob;
}
$('#scShot').onclick=async()=>{
 const v=$('#scVideo');
 if(!sc.stream||!v.videoWidth){$('#scFile').click();return}
 stopLive();const blob=await grabPhoto();
 await cropFlow(blob);
};
$('#scGallery').onclick=()=>$('#scPick').click();
$('#scFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)await cropFlow(f)};
$('#scPick').onchange=async e=>{const fs=[...e.target.files];e.target.value='';if(!fs.length)return;stopLive();
 if(sc.mode==='text'){await cropFlow(fs[0]);return}
 for(let i=0;i<fs.length;i++){if(!sc)return;$('#scTitle').textContent=_t('Снимка ')+(i+1)+_t(' от ')+fs.length;const ok=await cropFlow(fs[i],true);if(ok===null&&i<fs.length-1&&!await modal({title:_t('Пропусна тази снимка'),text:_t('Да продължа ли със следващата?'),ok:_t('Продължи'),cancel:_t('Спри')}))break}
 if(sc){$('#scTitle').textContent=_t('Сканиране');showCam()}
};
/* one photo → crop editor → page */
async function cropFlow(blob,noCam){
 const img=await loadImage(blob);const det=detectQuad(img,900);
 let quad=det.q;if(sc.mode==='text'&&!det.found)quad=[[.12,.35],[.88,.35],[.88,.55],[.12,.55]];
 const r=await cropEditor(img,{quad,filter:sc.filter,found:det.found,mode:sc.mode});
 if(!sc)return null;
 if(!r){if(!noCam)showCam();return null}
 if(sc.mode==='text'){const b=await finishImage(img,r.quad,'gray',r.rot);closeScanner();layersClosed();ocrBlob(b);return true}
 sc.filter=r.filter;
 const out=await finishImage(img,r.quad,r.filter,r.rot);sc.pages.push({src:blob,quad:r.quad,filter:r.filter,rot:r.rot,out});
 toast(_t('Страница ')+sc.pages.length+_t(' е добавена'),1800);if(!noCam)showCam();else updStack();
 return true;
}
$('#scStack').onclick=()=>{if(sc&&sc.pages.length)reviewPages()};
async function reviewPages(){
 stopLive();
 const urls=sc.pages.map(p=>URL.createObjectURL(p.out));
 const i=await sheet(_t('<h3>Сканирани страници</h3><p style="margin:0 0 10px;color:var(--mut);font-size:14px">Докосни страница, за да я изрежеш отново.</p><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px">')+sc.pages.map((p,k)=>'<div style="display:flex;flex-direction:column;gap:6px"><button data-e="'+k+'" style="padding:0;height:auto;border-radius:8px;overflow:hidden;border:1px solid var(--line);display:block"><img src="'+urls[k]+_t('" alt="Страница ')+(k+1)+'" style="width:100%;display:block;aspect-ratio:3/4;object-fit:cover"></button><div style="display:flex;justify-content:space-between;align-items:center;font-size:13px"><span>'+(k+1)+'</span><button data-x="'+k+_t('" aria-label="Изтрий страница ')+(k+1)+'" style="min-height:36px;padding:0 8px;color:var(--warn)">'+IC.trash+'</button></div></div>').join('')+_t('</div><div style="display:flex;gap:8px;margin-top:14px"><button class="b3" style="flex:1" data-c="1">Още страници</button><button class="b1" style="flex:1" data-d="1">Готово</button></div>'),(b,done)=>{b.onclick=e=>{const x=e.target.closest('[data-e],[data-x],[data-c],[data-d]');if(!x)return;done(x.dataset.e!=null?'e'+x.dataset.e:x.dataset.x!=null?'x'+x.dataset.x:x.dataset.d?'d':'c')}});
 urls.forEach(u=>URL.revokeObjectURL(u));
 if(!sc)return;
 if(i&&i[0]==='e'){const k=+i.slice(1),p=sc.pages[k];const img=await loadImage(p.src);const r=await cropEditor(img,{quad:p.quad,filter:p.filter,rot:p.rot,found:true,mode:'doc'});if(r){Object.assign(p,{quad:r.quad,filter:r.filter,rot:r.rot,out:await finishImage(img,r.quad,r.filter,r.rot)})}return reviewPages()}
 if(i&&i[0]==='x'){sc.pages.splice(+i.slice(1),1);updStack();if(sc.pages.length)return reviewPages()}
 if(i==='d')return $('#scDone').click();
 showCam();
}
$('#scDone').onclick=async()=>{
 if(!sc.pages.length){toast(_t('Първо снимай поне една страница'));return}
 const opt=await sheet(_t('<h3>Запази PDF</h3><label class="tgl"><input type="checkbox" id="ocrChk"')+(lsGet('ocrPdf')==='1'?' checked':'')+_t('><span>Разпознай текста (PDF с търсене)<small>Ще можеш да търсиш и копираш текст. Добавя около 5–10 секунди на страница.</small></span></label><div style="display:flex;gap:8px;margin-top:10px"><button class="b3" style="flex:1" id="o0">Назад</button><button class="b1" style="flex:1" id="o1">Създай PDF</button></div>'),(b,done)=>{b.querySelector('#o0').onclick=()=>done(null);b.querySelector('#o1').onclick=()=>{const c=b.querySelector('#ocrChk').checked;lsSet('ocrPdf',c?'1':'0');done({ocr:c})}});
 if(!opt)return;
 const pages=sc.pages.map(p=>p.out);closeScanner();
 const nm=_t('Сканиран ')+new Date().toLocaleDateString(LOC)+' '+new Date().toLocaleTimeString(LOC,{hour:'2-digit',minute:'2-digit'}).replace(':','.')+'.pdf';
 try{
  let{blob,place}=await buildPdfFromImages(pages);
  if(opt.ocr){showViewer(nm,'');loading(_t('Разпознаване на текста…'),true);blob=await makeSearchable(blob,pages,place,(i,n)=>setProg(i/n,_t('Разпознаване на текста… страница ')+Math.min(i+1,n)+_t(' от ')+n))}
  await record(blob,nm);openBlob(blob,nm,{rec:false});toast(_t('PDF е готов · ')+pages.length+(pages.length===1?_t(' страница'):_t(' страници')),3000);
 }catch(e){toast(_t('Неуспешно създаване на PDF: ')+((e&&e.message)||''))}
};
function updStack(){if(!sc)return;$('#scN').textContent=sc.pages.length;const l=sc.pages[sc.pages.length-1];const im=$('#scLast');if(im.dataset.u){URL.revokeObjectURL(im.dataset.u);im.dataset.u=''}if(l){im.dataset.u=URL.createObjectURL(l.out);im.src=im.dataset.u;im.hidden=false}else im.hidden=true;$('#scDone').textContent=sc.pages.length?_t('Готово (')+sc.pages.length+')':_t('Готово')}
function loadImage(blob){return createImageBitmap(blob).catch(async()=>{const u=URL.createObjectURL(blob);const im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=j;im.src=u});return im})}

/* ---------- live detection + auto-capture ---------- */
let live=null;
function clearOv(){const o=$('#scOv');if(o)o.innerHTML=''}
function stopLive(){if(live){clearTimeout(live.t);live=null}clearOv()}
function startLive(){
 stopLive();if(!sc||sc.mode==='text')return;
 live={stable:0,last:null,wait:false,busy:false};
 const fr=document.createElement('canvas');
 const tick=async()=>{
  if(!live||!sc||!sc.stream||$('#scCam').hidden)return;
  const v=$('#scVideo');
  if(v.videoWidth&&!live.busy){
   const s=240/Math.max(v.videoWidth,v.videoHeight);fr.width=Math.round(v.videoWidth*s);fr.height=Math.round(v.videoHeight*s);fr.getContext('2d').drawImage(v,0,0,fr.width,fr.height);
   const det=detectQuad(fr);drawOv(det,v);
   if(autoOn&&sc.mode!=='text'){
    if(!det.found){live.stable=0;live.wait=false;live.last=null}
    else{
     const d=live.last?Math.max(...det.q.map((p,i)=>Math.hypot(p[0]-live.last[i][0],p[1]-live.last[i][1]))):1;
     if(live.wait){if(d>.08)live.wait=false}
     else{live.stable=d<.02?live.stable+1:0}
     live.last=det.q;
     const need=4;
     $('#scHint').textContent=live.wait?_t('Обърни на следващата страница'):live.stable?_t('Задръж неподвижно…'):_t('Документът е открит');
     setRing(live.wait?0:live.stable/need);
     if(!live.wait&&live.stable>=need){
      live.busy=true;live.stable=0;setRing(0);
      try{const blob=await grabPhoto();const img=await loadImage(blob);let d2=detectQuad(img,900);if(!d2.found)d2={q:det.q};
       const out=await finishImage(img,d2.q,sc.filter,0);sc.pages.push({src:blob,quad:d2.q,filter:sc.filter,rot:0,out});updStack();
       toast(_t('Страница ')+sc.pages.length+_t(' · обърни на следващата или натисни „Готово“'),2600)}catch(e){}
      if(live){live.busy=false;live.wait=true}
     }
    }
   }else $('#scHint').textContent=det.found?_t('Документът е открит — снимай'):_t('Насочи камерата към документа');
  }
  if(live)live.t=setTimeout(tick,280);
 };
 live.t=setTimeout(tick,400);
}
function drawOv(det,v){
 const o=$('#scOv');if(!o)return;const cw=o.clientWidth,ch=o.clientHeight;const sc2=Math.max(cw/v.videoWidth,ch/v.videoHeight);const dx=(cw-v.videoWidth*sc2)/2,dy=(ch-v.videoHeight*sc2)/2;
 if(!det.found){o.innerHTML='';return}
 const P=det.q.map(([u,w])=>[u*v.videoWidth*sc2+dx,w*v.videoHeight*sc2+dy]);
 o.setAttribute('viewBox','0 0 '+cw+' '+ch);
 o.innerHTML='<polygon points="'+P.map(p=>p.join(',')).join(' ')+'" fill="rgba(79,185,196,.22)" stroke="#4FE0C0" stroke-width="3" stroke-linejoin="round"/>';
}
function setRing(p){const r=$('#scRing');if(!r)return;r.style.background='conic-gradient(#4FE0C0 '+Math.round(p*360)+'deg, transparent 0)'}

/* ---------- automatic page size ---------- */
async function buildPdfFromImages(blobs){
 await lib('pdflib');const{PDFDocument}=PDFLib;const out=await PDFDocument.create();const place=[];
 for(const b of blobs){
  const jb=b.type==='image/jpeg'&&b.size<4*MB?b:await imgJpeg(b);const im=await out.embedJpg(new Uint8Array(await jb.arrayBuffer()));
  const land=im.width>im.height,r=Math.max(im.width,im.height)/Math.min(im.width,im.height);let W,H2;
  if(r>=1.25&&r<=1.62){W=land?842:595;H2=land?595:842}          // ordinary document → A4
  else if(r>1.62){if(land){H2=420;W=H2*r}else{W=420;H2=W*r}}     // receipt / long strip → its own shape
  else{W=land?595:595/r;H2=land?595/r:595}                        // nearly square (cards, photos) → its own shape
  const sc2=Math.min(W/im.width,H2/im.height),w=im.width*sc2,h=im.height*sc2,x=(W-w)/2,y=(H2-h)/2;
  const pg=out.addPage([W,H2]);pg.drawImage(im,{x,y,width:w,height:h});place.push({x,y,w,h,W,H:H2});
 }
 return{blob:new Blob([await out.save()],{type:'application/pdf'}),place};
}

/* auto edge detection: Otsu threshold → largest bright region → extreme corners */
function detectQuad(img,S=240){
 const w0=img.width,h0=img.height,s=S/Math.max(w0,h0);const w=Math.max(8,Math.round(w0*s)),h=Math.max(8,Math.round(h0*s));
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.filter='blur('+Math.max(2,Math.round(S/120))+'px)';x.drawImage(img,0,0,w,h);
 const d=x.getImageData(0,0,w,h).data;const L=new Uint8Array(w*h);const hist=new Array(256).fill(0);
 for(let i=0;i<w*h;i++){const v=(d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114)|0;L[i]=v;hist[v]++}
 let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let sB=0,wB=0,best=0,t=128;const tot=w*h;
 for(let i=0;i<256;i++){wB+=hist[i];if(!wB)continue;const wF=tot-wB;if(!wF)break;sB+=i*hist[i];const mB=sB/wB,mF=(sum-sB)/wF;const between=wB*wF*(mB-mF)*(mB-mF);if(between>best){best=between;t=i}}
 x.filter='none';const lab=new Int32Array(w*h).fill(-1);let bestId=-1,bestN=0,id=0;const stack=new Int32Array(w*h);
 for(let i=0;i<w*h;i++){if(L[i]<=t||lab[i]!==-1)continue;let sp=0,n=0;stack[sp++]=i;lab[i]=id;
  while(sp){const p=stack[--sp];n++;const px=p%w,py=(p/w)|0;
   if(px>0){const q=p-1;if(lab[q]===-1&&L[q]>t){lab[q]=id;stack[sp++]=q}}
   if(px<w-1){const q=p+1;if(lab[q]===-1&&L[q]>t){lab[q]=id;stack[sp++]=q}}
   if(py>0){const q=p-w;if(lab[q]===-1&&L[q]>t){lab[q]=id;stack[sp++]=q}}
   if(py<h-1){const q=p+w;if(lab[q]===-1&&L[q]>t){lab[q]=id;stack[sp++]=q}}}
  if(n>bestN){bestN=n;bestId=id}id++}
 const def=[[.04,.04],[.96,.04],[.96,.96],[.04,.96]];
 if(bestN<tot*.12||bestN>tot*.97)return{q:def,found:false};
 let tl=[0,0,1e9],tr=[0,0,-1e9],br=[0,0,-1e9],bl=[0,0,1e9];
 for(let i=0;i<w*h;i++){if(lab[i]!==bestId)continue;const px=i%w,py=(i/w)|0;const a=px+py,b=px-py;if(a<tl[2])tl=[px,py,a];if(a>br[2])br=[px,py,a];if(b>tr[2])tr=[px,py,b];if(b<bl[2])bl=[px,py,b]}
 const q=[tl,tr,br,bl].map(p=>[p[0]/w,p[1]/h]);
 const area=Math.abs((q[0][0]*q[1][1]-q[1][0]*q[0][1])+(q[1][0]*q[2][1]-q[2][0]*q[1][1])+(q[2][0]*q[3][1]-q[3][0]*q[2][1])+(q[3][0]*q[0][1]-q[0][0]*q[3][1]))/2;
 if(area<.12)return{q:def,found:false};
 const mx=(q[0][0]+q[1][0]+q[2][0]+q[3][0])/4,my=(q[0][1]+q[1][1]+q[2][1]+q[3][1])/4;
 return{q:q.map(([u,v])=>[u+(mx-u)*.012,v+(my-v)*.012]),found:true};
}
/* homography: maps destination rectangle → source quad */
function homography(src,W,H2){
 const dst=[[0,0],[W,0],[W,H2],[0,H2]];const A=[],B=[];
 for(let i=0;i<4;i++){const[x,y]=dst[i],[u,v]=src[i];A.push([x,y,1,0,0,0,-u*x,-u*y]);B.push(u);A.push([0,0,0,x,y,1,-v*x,-v*y]);B.push(v)}
 for(let i=0;i<8;i++){let m=i;for(let r=i+1;r<8;r++)if(Math.abs(A[r][i])>Math.abs(A[m][i]))m=r;[A[i],A[m]]=[A[m],A[i]];[B[i],B[m]]=[B[m],B[i]];
  for(let r=0;r<8;r++){if(r===i)continue;const f=A[r][i]/A[i][i];for(let c=i;c<8;c++)A[r][c]-=f*A[i][c];B[r]-=f*B[i]}}
 return B.map((b,i)=>b/A[i][i]);
}
function warp(img,quadN,maxSide=3300){
 const iw=img.width,ih=img.height;const sScale=Math.min(1,4200/Math.max(iw,ih));const sw=Math.round(iw*sScale),sh=Math.round(ih*sScale);
 const sc2=document.createElement('canvas');sc2.width=sw;sc2.height=sh;const sx=sc2.getContext('2d',{willReadFrequently:true});sx.drawImage(img,0,0,sw,sh);const S=sx.getImageData(0,0,sw,sh).data;
 const q=quadN.map(([u,v])=>[u*sw,v*sh]);const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 let W=Math.max(dist(q[0],q[1]),dist(q[3],q[2])),H2=Math.max(dist(q[0],q[3]),dist(q[1],q[2]));const k=Math.min(1,maxSide/Math.max(W,H2));W=Math.max(8,Math.round(W*k));H2=Math.max(8,Math.round(H2*k));
 const h=homography(q,W,H2);const out=new ImageData(W,H2);const D=out.data;
 for(let y=0;y<H2;y++){for(let x=0;x<W;x++){const z=h[6]*x+h[7]*y+1;let u=(h[0]*x+h[1]*y+h[2])/z,v=(h[3]*x+h[4]*y+h[5])/z;
  if(u<0)u=0;if(v<0)v=0;if(u>sw-1.001)u=sw-1.001;if(v>sh-1.001)v=sh-1.001;const x0=u|0,y0=v|0,fx=u-x0,fy=v-y0;const i00=(y0*sw+x0)*4,i10=i00+4,i01=i00+sw*4,i11=i01+4;const o=(y*W+x)*4;
  for(let c=0;c<3;c++)D[o+c]=(S[i00+c]*(1-fx)+S[i10+c]*fx)*(1-fy)+(S[i01+c]*(1-fx)+S[i11+c]*fx)*fy;D[o+3]=255}}
 return out;
}
function boxBlur(a,w,h,r){const t=new Float32Array(a.length);for(let y=0;y<h;y++){let acc=0;for(let x=-r;x<=r;x++)acc+=a[y*w+Math.min(w-1,Math.max(0,x))];for(let x=0;x<w;x++){t[y*w+x]=acc/(2*r+1);acc+=a[y*w+Math.min(w-1,x+r+1)]-a[y*w+Math.max(0,x-r)]}}
 const o=new Float32Array(a.length);for(let x=0;x<w;x++){let acc=0;for(let y=-r;y<=r;y++)acc+=t[Math.min(h-1,Math.max(0,y))*w+x];for(let y=0;y<h;y++){o[y*w+x]=acc/(2*r+1);acc+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x]}}return o}
/* removes shadows and the colour of the light: divides every pixel by the estimated paper colour around it */
function flatten(id){
 const w=id.width,h=id.height,d=id.data,F=12,sw=Math.ceil(w/F),sh=Math.ceil(h/F);
 // 1) paper brightness map from luminance (90th percentile per block → ignores text, stamps and signatures)
 let bg=new Float32Array(sw*sh);const pr=[],pg=[],pb=[];
 for(let by=0;by<sh;by++)for(let bx=0;bx<sw;bx++){const v=[];let R=0,G=0,Bl=0,n=0;for(let y=by*F;y<Math.min(h,by*F+F);y+=2)for(let x=bx*F;x<Math.min(w,bx*F+F);x+=2){const o=(y*w+x)*4;const l=d[o]*.299+d[o+1]*.587+d[o+2]*.114;v.push(l)}
  v.sort((p,q)=>p-q);const t=v[Math.floor(v.length*.9)]||255;bg[by*sw+bx]=t;
  for(let y=by*F;y<Math.min(h,by*F+F);y+=3)for(let x=bx*F;x<Math.min(w,bx*F+F);x+=3){const o=(y*w+x)*4;const l=d[o]*.299+d[o+1]*.587+d[o+2]*.114;if(l>=t*.92){R+=d[o];G+=d[o+1];Bl+=d[o+2];n++}}
  if(n){pr.push(R/n);pg.push(G/n);pb.push(Bl/n)}}
 for(let k=0;k<2;k++){const mx=new Float32Array(bg.length);for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){let v=0;for(let yy=Math.max(0,y-1);yy<=Math.min(sh-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(sw-1,x+1);xx++)v=Math.max(v,bg[yy*sw+xx]);mx[y*sw+x]=v}bg=mx}
 bg=boxBlur(bg,sw,sh,Math.max(2,Math.round(Math.min(sw,sh)/18)));
 // 2) one global colour correction from the paper's own colour (removes yellow/green light without touching stamps)
 const med=a=>{a.sort((p,q)=>p-q);return a[a.length>>1]||255};const R0=med(pr),G0=med(pg),B0=med(pb),L0=R0*.299+G0*.587+B0*.114;
 const kr=L0/Math.max(20,R0),kg=L0/Math.max(20,G0),kb=L0/Math.max(20,B0);
 for(let y=0;y<h;y++){const fy=Math.min(sh-1.001,Math.max(0,y/F-.5)),y0=fy|0,ty=fy-y0;for(let x=0;x<w;x++){const fx=Math.min(sw-1.001,Math.max(0,x/F-.5)),x0=fx|0,tx=fx-x0,i0=y0*sw+x0,o=(y*w+x)*4;
  const b=(bg[i0]*(1-tx)+bg[i0+1]*tx)*(1-ty)+(bg[i0+sw]*(1-tx)+bg[i0+sw+1]*tx)*ty;const m=255/Math.max(30,b);
  let v=d[o]*kr*m;d[o]=v>255?255:v;v=d[o+1]*kg*m;d[o+1]=v>255?255:v;v=d[o+2]*kb*m;d[o+2]=v>255?255:v}}
 return id;
}
function sharpen(id,amt){
 const w=id.width,h=id.height,d=id.data,L=new Float32Array(w*h);for(let i=0;i<w*h;i++)L[i]=d[i*4]*.299+d[i*4+1]*.587+d[i*4+2]*.114;
 const bl=boxBlur(L,w,h,1);for(let i=0;i<w*h;i++){const k=(L[i]-bl[i])*amt;for(let c=0;c<3;c++){const v=d[i*4+c]+k;d[i*4+c]=v<0?0:v>255?255:v}}return id;
}
/* whitens dark strips of table/background left along the page edges */
function cleanBorders(id){
 const w=id.width,h=id.height,d=id.data,mx=Math.round(w*.025),my=Math.round(h*.025);
 const L=(x,y)=>{const o=(y*w+x)*4;return d[o]*.299+d[o+1]*.587+d[o+2]*.114};const W=(x,y)=>{const o=(y*w+x)*4;d[o]=d[o+1]=d[o+2]=255};
 for(let y=0;y<h;y++){for(let x=0;x<mx&&L(x,y)<150;x++)W(x,y);for(let x=w-1;x>=w-mx&&L(x,y)<150;x--)W(x,y)}
 for(let x=0;x<w;x++){for(let y=0;y<my&&L(x,y)<150;y++)W(x,y);for(let y=h-1;y>=h-my&&L(x,y)<150;y--)W(x,y)}
 return id;
}
function applyFilter(id,f){
 const d=id.data,n=d.length;
 if(f==='orig')return id;
 flatten(id);cleanBorders(id);
 if(f==='bw'){for(let i=0;i<n;i+=4){const y=d[i]*.299+d[i+1]*.587+d[i+2]*.114;const v=y<175?0:255;d[i]=d[i+1]=d[i+2]=v}return id}
 for(let i=0;i<n;i+=4){let r=d[i],g=d[i+1],b=d[i+2];
  const y=r*.299+g*.587+b*.114;
  if(f==='gray'){r=g=b=y}
  else{r=y+(r-y)*1.25;g=y+(g-y)*1.25;b=y+(b-y)*1.25}
  const cv=v=>{v=(v-25)*255/(240-25);v=v<0?0:v>255?255:v;return 255*Math.pow(v/255,1.25)};
  d[i]=cv(r);d[i+1]=cv(g);d[i+2]=cv(b)}
 return sharpen(id,.7);
}
function rotImageData(id,rot){if(!rot)return id;const c=document.createElement('canvas');c.width=id.width;c.height=id.height;c.getContext('2d').putImageData(id,0,0);const r=rotCanvas(c,rot);return r.getContext('2d').getImageData(0,0,r.width,r.height)}
async function finishImage(img,quad,filter,rot){
 let id=warp(img,quad.q||quad);id=applyFilter(id,filter);id=rotImageData(id,rot);
 const c=document.createElement('canvas');c.width=id.width;c.height=id.height;c.getContext('2d').putImageData(id,0,0);
 return new Promise(r=>c.toBlob(r,'image/jpeg',filter==='bw'?.82:.9));
}

/* ---------- crop editor (corners + edges, magnifier loupe) ---------- */
const FIL=[['doc',_t('Документ')],['bw',_t('Ч/Б')],['gray',_t('Сиво')],['orig',_t('Оригинал')]];
let crop=null,cropRes=null;
function cropEditor(img,o){
 stopLive();
 crop={img,quad:o.quad.map(p=>p.slice()),filter:o.filter||'doc',rot:o.rot||0,mode:o.mode||'doc'};
 $('#scCam').hidden=true;$('#scCrop').hidden=false;
 const text=crop.mode==='text';
 $('#fchips').hidden=text;
 $('#fchips').innerHTML=FIL.map(([k,l])=>'<button data-f="'+k+'" aria-pressed="'+(crop.filter===k)+'">'+l+'</button>').join('');
 $('#cOk').textContent=text?_t('Разпознай текста'):_t('Готово');
 $('#cRetake').textContent=sc&&sc.cropOnly?_t('Отказ'):_t('Отново');
 toast(text?_t('Огради с ъглите само текста, който ти трябва'):o.found?_t('Документът е открит — нагласи ъглите, ако е нужно'):_t('Нагласи ъглите около документа'),2800);
 requestAnimationFrame(drawCrop);
 return new Promise(r=>{cropRes=r});
}
function cropDone(v){const r=cropRes;cropRes=null;crop=null;$('#loupe').hidden=true;if(sc&&sc.cropOnly){closeScanner();layersClosed()}if(r)r(v)}
function drawCrop(){
 if(!crop)return;
 const box=$('#cbox'),cv=$('#cCanvas'),img=crop.img;const bw=box.clientWidth-36,bh=box.clientHeight-36;const s=Math.min(bw/img.width,bh/img.height);
 const w=Math.round(img.width*s),h=Math.round(img.height*s);const dpr=Math.min(devicePixelRatio||1,2);
 if(cv.width!==Math.round(w*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);cv.style.width=w+'px';cv.style.height=h+'px';cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height)}
 const sv=$('#cSvg');sv.setAttribute('width',w);sv.setAttribute('height',h);sv.style.width=w+'px';sv.style.height=h+'px';
 const r=cv.getBoundingClientRect(),br=box.getBoundingClientRect();sv.style.left=(r.left-br.left)+'px';sv.style.top=(r.top-br.top)+'px';
 const P=crop.quad.map(([u,v])=>[u*w,v*h]);const pts=P.map(p=>p.join(',')).join(' ');
 const mids=P.map((p,i)=>{const q=P[(i+1)%4];return[(p[0]+q[0])/2,(p[1]+q[1])/2,Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI]});
 sv.innerHTML='<path d="M-40 -40H'+(w+40)+'V'+(h+40)+'H-40Z M'+P.map(p=>p.join(' ')).join(' L')+'Z" fill="rgba(0,0,0,.5)" fill-rule="evenodd"/><polygon points="'+pts+'" fill="none" stroke="#4FB9C4" stroke-width="2.5"/>'+
  mids.map((m,i)=>'<g data-e="'+i+'" transform="translate('+m[0]+' '+m[1]+') rotate('+m[2]+')"><rect x="-26" y="-22" width="52" height="44" fill="transparent"/><rect x="-14" y="-4" width="28" height="8" rx="4" class="handle"/></g>').join('')+
  P.map((p,i)=>'<g data-h="'+i+'"><circle cx="'+p[0]+'" cy="'+p[1]+'" r="26" fill="transparent"/><circle class="handle" cx="'+p[0]+'" cy="'+p[1]+'" r="11"/></g>').join('');
}
function showLoupe(nx,ny,cx,cy){
 const L=$('#loupe'),c=$('#loupeC'),cv=$('#cCanvas');if(!cv.width)return;
 const box=$('#cbox').getBoundingClientRect();const S2=124,Z=3;L.hidden=false;
 let lx=cx-box.left-S2/2,ly=cy-box.top-S2-56;if(ly<0)ly=cy-box.top+56;lx=Math.max(4,Math.min(box.width-S2-4,lx));
 L.style.left=lx+'px';L.style.top=ly+'px';
 const dpr=c.width/S2;const x=c.getContext('2d');x.fillStyle='#111';x.fillRect(0,0,c.width,c.height);
 const sx=nx*cv.width,sy=ny*cv.height,span=c.width/Z;
 x.drawImage(cv,sx-span/2,sy-span/2,span,span,0,0,c.width,c.height);
 x.strokeStyle='#4FE0C0';x.lineWidth=2*dpr;x.beginPath();x.moveTo(c.width/2,c.height/2-14*dpr);x.lineTo(c.width/2,c.height/2+14*dpr);x.moveTo(c.width/2-14*dpr,c.height/2);x.lineTo(c.width/2+14*dpr,c.height/2);x.stroke();
}
{let drag=null;const sv=$('#cSvg');
 const pos=e=>{const r=sv.getBoundingClientRect();return[Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))]};
 sv.addEventListener('pointerdown',e=>{if(!crop)return;const h=e.target.closest('[data-h]'),g=e.target.closest('[data-e]');if(!h&&!g)return;e.preventDefault();sv.setPointerCapture(e.pointerId);
  const p=pos(e);drag=h?{k:'h',i:+h.dataset.h,off:[crop.quad[+h.dataset.h][0]-p[0],crop.quad[+h.dataset.h][1]-p[1]]}:{k:'e',i:+g.dataset.e,start:p,orig:crop.quad.map(q=>q.slice())};
  const q=drag.k==='h'?crop.quad[drag.i]:[(crop.quad[drag.i][0]+crop.quad[(drag.i+1)%4][0])/2,(crop.quad[drag.i][1]+crop.quad[(drag.i+1)%4][1])/2];showLoupe(q[0],q[1],e.clientX,e.clientY)});
 sv.addEventListener('pointermove',e=>{if(!drag||!crop)return;const p=pos(e);const cl=v=>Math.min(1,Math.max(0,v));
  if(drag.k==='h'){crop.quad[drag.i]=[cl(p[0]+drag.off[0]),cl(p[1]+drag.off[1])];showLoupe(crop.quad[drag.i][0],crop.quad[drag.i][1],e.clientX,e.clientY)}
  else{const dx=p[0]-drag.start[0],dy=p[1]-drag.start[1],a=drag.i,b=(drag.i+1)%4;crop.quad[a]=[cl(drag.orig[a][0]+dx),cl(drag.orig[a][1]+dy)];crop.quad[b]=[cl(drag.orig[b][0]+dx),cl(drag.orig[b][1]+dy)];showLoupe((crop.quad[a][0]+crop.quad[b][0])/2,(crop.quad[a][1]+crop.quad[b][1])/2,e.clientX,e.clientY)}
  drawCrop()});
 const up=()=>{drag=null;$('#loupe').hidden=true};sv.addEventListener('pointerup',up);sv.addEventListener('pointercancel',up);
}
window.addEventListener('resize',()=>{if(crop){$('#cCanvas').width=0;drawCrop()}});
$('#fchips').onclick=e=>{const b=e.target.closest('[data-f]');if(!b||!crop)return;crop.filter=b.dataset.f;if(sc&&!sc.cropOnly)lsSet('scanFilter',crop.filter);$$('#fchips button').forEach(x=>x.setAttribute('aria-pressed',x===b))};
$('#cRetake').onclick=()=>cropDone(null);
$('#cAll').onclick=()=>{if(!crop)return;crop.quad=[[0,0],[1,0],[1,1],[0,1]];drawCrop()};
$('#cRot').onclick=()=>{if(!crop)return;crop.rot=(crop.rot+90)%360;toast(_t('Готовата страница ще е завъртяна на ')+crop.rot+'°',1600)};
$('#cOk').onclick=async()=>{
 if(!crop)return;const b=$('#cOk');b.disabled=true;const t=b.textContent;b.textContent=_t('Обработка…');await sleep(30);
 const v={quad:crop.quad,filter:crop.filter,rot:crop.rot};b.disabled=false;b.textContent=t;cropDone(v);
};

/* ---------- crop an existing picture or PDF page, save as a new copy ---------- */
async function cropStandalone(img,title){
 sc=scanSession('crop');sc.cropOnly=true;
 $('#scan').hidden=false;layerOpened();document.body.style.overflow='hidden';$('#scTitle').textContent=title||_t('Изрязване');$('#scAuto').hidden=true;$('#scTorch').hidden=true;
 const det=detectQuad(img,900);
 const r=await cropEditor(img,{quad:det.found?det.q:[[0,0],[1,0],[1,1],[0,1]],filter:det.found?'doc':'orig',found:det.found,mode:'doc'});
 return r;
}
async function cropImageCurrent(){
 if(!cur)return;const src=cur.jpg||cur.viewBlob||cur.blob,name=cur.name;
 const img=await loadImage(src);const r=await cropStandalone(img,_t('Изрежи снимката'));if(!r)return;
 toast(_t('Обработка…'),1500);const out=await finishImage(img,r.quad,r.filter,r.rot);
 const fmt=await menu(_t('Запази изрязаното като'),[{label:_t('Снимка (JPG)'),icon:'<svg class="ic" viewBox="0 0 24 24"><path d="M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4"/></svg>'},{label:_t('Документ (PDF)'),icon:IC.pdf}]);
 if(fmt==null)return;
 let blob=out,nm=base(name)+_t(' (изрязан).jpg');
 if(fmt===1){blob=(await buildPdfFromImages([out])).blob;nm=base(name)+_t(' (изрязан).pdf')}
 await record(blob,nm);openBlob(blob,nm,{rec:false});toast(_t('Запазено като ново копие: ')+nm,3000);
}
function currentPage(){const st=$('#stage'),top=st.getBoundingClientRect().top;for(const p of st.children){if(!p.dataset.i)continue;if(p.getBoundingClientRect().bottom>top+60)return+p.dataset.i}return 1}
async function cropPdfPageCurrent(){
 if(!cur||!cur.pdf)return;const n=currentPage(),name=cur.name,bytes=cur.bytes,pdf=cur.pdf;
 const pg=await pdf.getPage(n);const v1=pg.getViewport({scale:1});const vp=pg.getViewport({scale:Math.min(3,2400/Math.max(v1.width,v1.height))});
 const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:vp}).promise;
 const r=await cropStandalone(c,_t('Изрежи страница ')+n);if(!r)return;
 const out=await finishImage(c,r.quad,r.filter,r.rot);
 await lib('pdflib');const{PDFDocument}=PDFLib;const src=await PDFDocument.load(bytes,{ignoreEncryption:true});const doc=await PDFDocument.create();
 const pagesBlob=(await buildPdfFromImages([out])).blob;const one=await PDFDocument.load(await pagesBlob.arrayBuffer());
 for(let i=0;i<src.getPageCount();i++){if(i===n-1){const[p]=await doc.copyPages(one,[0]);doc.addPage(p)}else{const[p]=await doc.copyPages(src,[i]);doc.addPage(p)}}
 const blob=new Blob([await doc.save()],{type:'application/pdf'});const nm=base(name)+_t(' (изрязан).pdf');
 await record(blob,nm);openBlob(blob,nm,{rec:false});toast(_t('Страница ')+n+_t(' е изрязана · запазено като ново копие'),3000);
}

/* ================= OCR (text recognition, Bulgarian + English, works offline after first use) ================= */
let ocrWorker=null;
async function getOcr(onp){
 await lib('tess');
 if(!ocrWorker)ocrWorker=Tesseract.createWorker(LANG==='ru'?['rus','eng','bul']:LANG==='en'?['eng','bul']:['bul','eng'],1,{logger:m=>{if(ocrLog&&m&&m.progress!=null)ocrLog(m)}}).catch(e=>{ocrWorker=null;throw e});
 ocrLog=onp||null;return ocrWorker;
}
let ocrLog=null;
async function recognize(canvasOrImg){const w=await getOcr(ocrLog);const{data}=await w.recognize(canvasOrImg,{},{text:true,blocks:true});return data}
function wordsOf(data){
 if(data.words&&data.words.length)return data.words;
 const out=[];for(const b of data.blocks||[])for(const p of b.paragraphs||[])for(const l of p.lines||[])for(const w of l.words||[])out.push(w);return out;
}
function linesOfData(data){
 if(data.lines&&data.lines.length)return data.lines;
 const out=[];for(const b of data.blocks||[])for(const p of b.paragraphs||[])for(const l of p.lines||[])out.push(l);return out;
}
async function ocrBlob(blob){
 sheet(_t('<h3>Разпознаване на текст</h3><div id="oSt" style="color:var(--mut);font-size:14px">Подготовка… (първия път се изтеглят езиковите данни, ~3 MB)</div><div class="prog det" style="margin:10px 0 4px"><i id="oPb"></i></div>'),()=>{});
 try{
  await getOcr(m=>{const p=$('#oPb');if(p)p.style.width=Math.round(m.progress*100)+'%';const s=$('#oSt');if(s)s.textContent=m.status==='recognizing text'?_t('Разпознаване… ')+Math.round(m.progress*100)+'%':_t('Зареждане на езиците…')});
  const bm=await loadImage(blob);const c=document.createElement('canvas');const s=Math.min(1,2600/Math.max(bm.width,bm.height));c.width=Math.round(bm.width*s);c.height=Math.round(bm.height*s);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
  const data=await recognize(c);const text=(data.text||'').replace(/\n{3,}/g,'\n\n').trim();
  closeSheet();showOcrResult(text);
 }catch(e){closeSheet();toast(_t('Разпознаването не успя: ')+((e&&e.message)||_t('провери интернета при първо ползване')),5000)}
}
function showOcrResult(text){
 sheet(_t('<h3>Разпознат текст</h3>')+(text?'':_t('<p style="color:var(--mut)">Не е открит текст. Пробвай с по-ясна снимка и повече светлина.</p>'))+_t('<textarea class="ocrt" id="ocrT" aria-label="Разпознат текст"></textarea><p style="margin:6px 0 12px;color:var(--mut);font-size:12.5px">Можеш да поправиш текста преди да го копираш.</p><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px"><button class="b1" id="oCp">Копирай</button><button class="b2" id="oSh">Сподели</button><button class="b2" id="oSv">Запази</button></div>'),(b)=>{
  const ta=b.querySelector('#ocrT');ta.value=text;
  b.querySelector('#oCp').onclick=()=>navigator.clipboard.writeText(ta.value).then(()=>toast(_t('Текстът е копиран')),()=>{ta.select();toast(_t('Маркирай и копирай ръчно'))});
  b.querySelector('#oSh').onclick=async()=>{try{await navigator.share({text:ta.value})}catch(e){if(e&&e.name!=='AbortError')toast(_t('Не може да се сподели'))}};
  b.querySelector('#oSv').onclick=async()=>{const nm=_t('Текст ')+new Date().toLocaleDateString(LOC)+'.txt';const bl=new Blob([ta.value],{type:'text/plain'});await saveOut(nm,bl);record(bl,nm)};
 });
}
async function ocrPdfPage(){
 if(!cur||!cur.pdf)return;const n=currentPage();
 const pg=await cur.pdf.getPage(n);const vp=pg.getViewport({scale:2.2});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:vp}).promise;
 ocrBlob(await new Promise(r=>c.toBlob(r,'image/png')));
}

/* ---------- searchable PDF: invisible text layer from OCR ---------- */
const FONT_URLS=['https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans.ttf','https://fonts.gstatic.com/s/roboto/v30/KFOmCnqEu92Fr1Me5Q.ttf','https://cdn.jsdelivr.net/gh/google/fonts@main/apache/roboto/static/Roboto-Regular.ttf'];
let fontBytesP=null;
function uniFont(){
 if(!fontBytesP)fontBytesP=(async()=>{for(const u of FONT_URLS){try{const r=await fetch(u);if(r.ok){const b=new Uint8Array(await r.arrayBuffer());if(b.length>20000)return b}}catch(e){}}throw new Error(_t('Шрифтът за текстовия слой не можа да се изтегли'))})().catch(e=>{fontBytesP=null;throw e});
 return fontBytesP;
}
CDN.fontkit='https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js';
/* images: optional page images (as used to build the PDF) and place: where each image sits on its page */
async function makeSearchable(pdfBlob,images,place,onp){
 await lib('pdflib');await lib('fontkit');const fb=await uniFont();
 const{PDFDocument}=PDFLib;const doc=await PDFDocument.load(await pdfBlob.arrayBuffer(),{ignoreEncryption:true});doc.registerFontkit(fontkit);
 const font=await doc.embedFont(fb,{subset:true});let pdfjsDoc=null;
 const n=doc.getPageCount();
 for(let i=0;i<n;i++){
  onp&&onp(i,n);
  const page=doc.getPage(i);let canvas,rect;
  if(images&&images[i]){const bm=await loadImage(images[i]);canvas=document.createElement('canvas');const s=Math.min(1,2600/Math.max(bm.width,bm.height));canvas.width=Math.round(bm.width*s);canvas.height=Math.round(bm.height*s);canvas.getContext('2d').drawImage(bm,0,0,canvas.width,canvas.height);const p=place[i];rect={x:p.x,y:p.y,w:p.w,h:p.h}}
  else{if(!pdfjsDoc){await lib('pdf');pdfjsDoc=await pdfjsLib.getDocument({data:new Uint8Array(await pdfBlob.arrayBuffer()),isEvalSupported:false}).promise}
   if(page.getRotation().angle%360){continue}
   const pg=await pdfjsDoc.getPage(i+1);const vp=pg.getViewport({scale:2.2});canvas=document.createElement('canvas');canvas.width=vp.width;canvas.height=vp.height;const x=canvas.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,canvas.width,canvas.height);await pg.render({canvasContext:x,viewport:vp}).promise;
   const cb=page.getCropBox();rect={x:cb.x,y:cb.y,w:cb.width,h:cb.height}}
  const data=await recognize(canvas);const kx=rect.w/canvas.width,ky=rect.h/canvas.height;
  for(const w of wordsOf(data)){
   const t=(w.text||'').trim();if(!t||(w.confidence!=null&&w.confidence<35))continue;const b=w.bbox;
   const size=Math.max(4,(b.y1-b.y0)*ky*.9);
   try{let tw=font.widthOfTextAtSize(t,size);const want=(b.x1-b.x0)*kx;const s2=tw>0?Math.min(size*1.6,size*want/tw):size;
    page.drawText(t,{x:rect.x+b.x0*kx,y:rect.y+rect.h-b.y1*ky+(b.y1-b.y0)*ky*.15,size:s2,font,opacity:0})}catch(e){}
  }
 }
 onp&&onp(n,n);
 return new Blob([await doc.save()],{type:'application/pdf'});
}
async function searchableCurrent(){
 if(!cur||!cur.pdf)return;const name=cur.name,blob=cur.blob;
 if(!await modal({title:_t('Направи PDF с търсене'),text:_t('Текстът на всяка страница ще бъде разпознат и добавен невидимо, за да можеш да търсиш и копираш. Ще се запише като ново копие. Отнема около 5–10 секунди на страница.'),ok:_t('Започни')}))return;
 showViewer(name,'');loading(_t('Разпознаване…'),true);
 try{const out=await makeSearchable(blob,null,null,(i,n)=>setProg(i/n,_t('Разпознаване… страница ')+Math.min(i+1,n)+_t(' от ')+n));const nm=base(name)+_t(' (с търсене).pdf');await record(out,nm);openBlob(out,nm,{rec:false});toast(_t('Готово · вече можеш да търсиш в документа'),3000)}
 catch(e){toast(_t('Неуспешно: ')+((e&&e.message)||''),5000);openBlob(blob,name,{rec:false})}
}

/* ================= create new files, PDF → Word ================= */
async function newDocument(){
 const nm=_t('Нов документ')+' '+new Date().toLocaleDateString(LOC)+'.docx';
 const d=document.createElement('div');d.innerHTML='<p></p>';const blob=await buildDocx(d);
 await openBlob(blob,nm,{rec:false,isNew:true});if(cur){await toggleEdit();cur.dirty=true;const p=$('#paper');if(p){p.innerHTML='<p><br></p>';p.focus()}}
}
async function newSheet(){
 await lib('xlsx');const wb=XLSX.utils.book_new();const ws={'!ref':'A1:H40'};XLSX.utils.book_append_sheet(wb,ws,_t('Лист')+'1');
 const blob=new Blob([XLSX.write(wb,{type:'array',bookType:'xlsx'})],{type:MIME.xlsx});const nm=_t('Нова таблица')+' '+new Date().toLocaleDateString(LOC)+'.xlsx';
 await openBlob(blob,nm,{rec:false,isNew:true});if(cur){await toggleEdit();cur.dirty=true;toast(_t('Докосни клетка и пиши. Формула започва с = (напр. =SUM(A1:A5)) и се изчислява в Excel.'),4500)}
}
async function pdfToWord(){
 if(!cur||!cur.pdf)return;const pdf=cur.pdf,n=cur.n,name=cur.name,blob0=cur.blob;
 if(!await modal({title:_t('Преобразувай в Word'),text:_t('Текстът, заглавията и абзаците ще станат редактируем Word документ (.docx). Сложното оформление, таблиците и снимките не се пренасят точно. Оригиналът остава.'),ok:_t('Преобразувай')}))return;
 showViewer(name,'');loading(_t('Преобразуване в Word…'),true);
 try{
  const root=document.createElement('div');
  for(let i=1;i<=n;i++){
   setProg((i-1)/n,_t('Преобразуване в Word…')+' '+i+' / '+n);
   const pg=await pdf.getPage(i);const vp=pg.getViewport({scale:1});const tc=await pg.getTextContent();let lines=[];
   const items=[];for(const it of tc.items){if(!it.str||!it.str.trim())continue;const m=pdfjsLib.Util.transform(vp.transform,it.transform);if(Math.abs(m[1])>Math.abs(m[0])*.2)continue;const fh=Math.hypot(m[2],m[3])||10;const fam=((tc.styles||{})[it.fontName]||{}).fontFamily||'';items.push({x:m[4],y:m[5],w:it.width,h:fh,s:it.str,b:/bold|black|heavy/i.test(it.fontName+fam)})}
   items.sort((a,b)=>a.y-b.y||a.x-b.x);
   for(const it of items){const l=lines.find(l=>Math.abs(l.y-it.y)<l.h*.5);if(l){l.parts.push(it);l.h=Math.max(l.h,it.h)}else lines.push({y:it.y,h:it.h,parts:[it]})}
   lines=lines.map(l=>{l.parts.sort((a,b)=>a.x-b.x);let s='',end=null;for(const p of l.parts){if(end!=null&&p.x-end>p.h*.2&&!/\s$/.test(s)&&!/^\s/.test(p.s))s+=' ';s+=p.s;end=p.x+p.w}return{y:l.y,h:l.h,x:l.parts[0].x,s:s.replace(/\s+/g,' ').trim(),b:l.parts.every(p=>p.b)}}).sort((a,b)=>a.y-b.y);
   if(!lines.length){const v2=pg.getViewport({scale:2.2});const c=document.createElement('canvas');c.width=v2.width;c.height=v2.height;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:x,viewport:v2}).promise;
    const data=await recognize(c);lines=linesOfData(data).filter(l=>(l.text||'').trim()).map(l=>({y:l.bbox.y1/2.2,h:(l.bbox.y1-l.bbox.y0)/2.2,x:l.bbox.x0/2.2,s:l.text.replace(/\s+/g,' ').trim(),b:false}))}
   const hs=lines.map(l=>l.h).sort((a,b)=>a-b);const med=hs[hs.length>>1]||10;
   let para=null,prev=null;
   for(const l of lines){
    const head=l.h>med*1.3&&l.s.length<120;const gap=prev?l.y-prev.y:0;
    const newPara=!para||head||prev.head||gap>Math.max(l.h,prev.h)*1.65||Math.abs(l.h-prev.h)>med*.25||/[.:!?]$/.test(prev.s)&&l.x>prev.x+med*1.5;
    if(newPara){para=document.createElement(head?(l.h>med*1.7?'h1':'h2'):'p');root.appendChild(para);if(l.b&&!head){const b=document.createElement('b');para.appendChild(b);para.target=b}else para.target=para;para.target.textContent=l.s}
    else{const t=para.target.textContent;para.target.textContent=/-$/.test(t)?t.slice(0,-1)+l.s:t+' '+l.s}
    l.head=head;prev=l;
   }
   if(i<n)root.appendChild(document.createElement('hr'));
  }
  setProg(1);const out=await buildDocx(root);const nm=base(name)+'.docx';
  await record(out,nm);openBlob(out,nm,{rec:false});toast(_t('Готово · натисни „Редактирай“, за да променяш текста'),3500);
 }catch(e){toast(_t('Неуспешно: ')+((e&&e.message)||''),5000);openBlob(blob0,name,{rec:false})}
}

/* ================= actions ================= */
let pickMode=null;
function pickFiles(mode,accept,multi){pickMode=mode;const i=multi?$('#pickMany'):$('#pick');i.accept=accept||'';i.click()}
async function onPicked(fs){
 const m=pickMode;pickMode=null;if(!fs.length)return;
 if(m==='merge'||m==='img2pdf')return startOrg(fs,m==='img2pdf'?_t('Снимки в PDF'):_t('Обединен PDF'));
 if(m==='sign'||m==='pages'||m==='compress'){const f=fs[0];if(kindOf(f.name,f.type)!=='pdf'){toast(_t('Избери PDF файл'));return}
  if(m==='pages')return startOrg([f],f.name);
  await openBlob(f,f.name);if(m==='sign')startPdfEdit('sig');else compressCurrent();return}
 if(m==='ocrimg')return ocrBlob(fs[0]);
 if(m==='pdf2word'){const f=fs[0];if(kindOf(f.name,f.type)!=='pdf'){toast(_t('Избери PDF файл'));return}await openBlob(f,f.name);return pdfToWord()}
 if(m==='cropimg'){const f=fs[0];await openBlob(f,f.name);return cropImageCurrent()}
 if(m==='heic'){for(const f of fs){try{const j=await heicToJpeg(f);await saveOut(base(f.name)+'.jpg',j);await sleep(300)}catch(e){toast('„'+f.name+_t('“ не може да се преобразува'))}}return}
 openFiles(fs);
}
$('#pick').onchange=e=>{const fs=[...e.target.files];e.target.value='';onPicked(fs)};
$('#pickMany').onchange=e=>{const fs=[...e.target.files];e.target.value='';onPicked(fs)};
function act(a){
 switch(a){
  case'scan':return openScanner('doc');
  case'ocrcam':return openScanner('text');
  case'scanimgs':openScanner('doc');return $('#scPick').click();
  case'cropimg':return pickFiles('cropimg','image/*,.heic',false);
  case'open':return pickFiles('open','',false);
  case'merge':return pickFiles('merge','.pdf,image/*,application/pdf,.heic',true);
  case'img2pdf':return pickFiles('img2pdf','image/*,.heic',true);
  case'sign':return pickFiles('sign','.pdf,application/pdf',false);
  case'pages':return pickFiles('pages','.pdf,application/pdf',false);
  case'compress':return pickFiles('compress','.pdf,application/pdf',false);
  case'ocrimg':return pickFiles('ocrimg','image/*',false);
  case'heic':return pickFiles('heic','.heic,.heif,image/heic,image/heif',true);
  case'settings':return openSettings();
  case'newdoc':return newDocument();
  case'newsheet':return newSheet();
  case'pdf2word':return pickFiles('pdf2word','.pdf,application/pdf',false);
 }
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;try{const r=act(b.dataset.act);if(r&&r.catch)r.catch(err=>toast((err&&err.message)||_t('Грешка: '),5000))}catch(err){toast((err&&err.message)||_t('Грешка: '),5000)}});
$('#fab').onclick=()=>openScanner('doc');

function openFiles(fs){
 if(!fs.length)return;
 if(fs.length>1&&fs.every(f=>['pdf','img','heic'].includes(kindOf(f.name,f.type))))startOrg(fs,_t('Обединен PDF'));
 else{openBlob(fs[0],fs[0].name);if(fs.length>1)toast(_t('Отворен е първият от ')+fs.length+_t(' файла'))}
}
/* drag & drop (computer) */
['dragenter','dragover'].forEach(ev=>document.addEventListener(ev,e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files')){e.preventDefault();$('#v-home').classList.add('over')}}));
['dragleave','drop'].forEach(ev=>document.addEventListener(ev,e=>{if(ev==='drop'||!e.relatedTarget)$('#v-home').classList.remove('over')}));
document.addEventListener('drop',e=>{const fs=[...(e.dataTransfer?.files||[])];if(!fs.length)return;e.preventDefault();if(org)addSources(fs);else openFiles(fs)});

/* ================= back button (Android) closes the top layer ================= */
let ignorePop=false;
function anyLayer(){return!$('#viewer').hidden||!$('#org').hidden||!$('#scan').hidden||selMode}
function layerOpened(){if(!(history.state&&history.state.layer))history.pushState({layer:1},'')}
function layersClosed(){if(anyLayer())return;if(history.state&&history.state.layer){ignorePop=true;history.back()}}
window.addEventListener('popstate',async()=>{
 if(ignorePop){ignorePop=false;return}
 if(!$('#modal').hidden){$('#mC').hidden?$('#mO').click():$('#mC').click()}
 else if(!$('#sheet').hidden)closeSheet(null);
 else if(!$('#scan').hidden){if(crop)cropDone(null);else closeScanner()}
 else if(selMode)exitSel()
 else if(!$('#org').hidden)closeOrg();
 else if(!$('#viewer').hidden){await closeViewer()}
 if(anyLayer())history.pushState({layer:1},'');
});
$('#vBack').onclick=async()=>{await closeViewer();layersClosed()};

/* ================= share target, "open with", install ================= */
async function handleShared(){
 const u=new URL(location.href);if(!u.searchParams.has('shared'))return;
 history.replaceState(null,'',u.pathname);
 const fs=[];
 await safe(async()=>{const c=await caches.open('shared');for(const k of await c.keys()){const r=await c.match(k);const b=await r.blob();const nm=decodeURIComponent(r.headers.get('x-name')||'')||_t('файл');fs.push(new File([b],nm,{type:b.type}));await c.delete(k)}});
 if(fs.length)openFiles(fs);else toast(_t('Не е получен файл'));
}
if('launchQueue' in window)launchQueue.setConsumer(async p=>{if(!p.files||!p.files.length)return;const fs=await Promise.all(p.files.map(h=>h.getFile()));openFiles(fs)});
let installEv=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e;if(!lsGet('instAsked'))setTimeout(async()=>{if(!installEv)return;lsSet('instAsked','1');if(await modal({title:_t('Инсталирай All You Can File'),text:_t('Така ще се отваря като приложение и ще се появи в менюто „Сподели“ на Viber, Messenger, WhatsApp и имейла.'),ok:_t('Инсталирай'),cancel:_t('По-късно')})){installEv.prompt();installEv=null}},4000)});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&tokenOk())sync()});

/* ================= start ================= */
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
loadLocal().then(()=>{handleShared();if(tokenOk())sync()});
if(!clientId())setSync('setup');else{setSync(tokenOk()?'on':'auth');gsi().catch(()=>{})}
}
