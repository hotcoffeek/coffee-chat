// Coffee Chat Android — слой совместимости: делает в телефоне то же, что делает основной процесс на компьютере
// (ключи и ID, шифрованные сообщения через MQTT-брокеры, контакты, почтовый ящик, файлы), а интерфейс остаётся тем же.
(function(){
'use strict';
const Cap=window.Capacitor,P=(Cap&&Cap.Plugins)||{};
const NATIVE=!!(Cap&&Cap.isNativePlatform&&Cap.isNativePlatform());
window.CC_NATIVE=NATIVE;
const L={},emit=(c,d)=>{(L[c]||[]).forEach(f=>{try{f(d)}catch(e){console.error('event',c,e)}})};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const te=new TextEncoder(),td=new TextDecoder();
const b64e=u8=>{let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)};
const b64d=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const mid=()=>b64e(rnd(9)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const concat=(a,b)=>{const r=new Uint8Array(a.length+b.length);r.set(a);r.set(b,a.length);return r};
// ---------- хранилище (IndexedDB)
const kv=(()=>{let db;const open=()=>db||(db=new Promise((res,rej)=>{const r=indexedDB.open('coffeechat',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
 const tx=async(mode,fn)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction('kv',mode),r=fn(t.objectStore('kv'));t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error)})};
 return{get:k=>tx('readonly',s=>s.get(k)),set:(k,v)=>tx('readwrite',s=>s.put(v,k))}})();
// ---------- файлы: Capacitor Filesystem на телефоне, память — в обычном браузере (для проверок)
const uniq=n=>Date.now()+'_'+mid().slice(0,4).replace(/\W/g,'x')+'/'+String(n).replace(/[\\/:*?"<>|]/g,'_');
const FS=(()=>{
 if(NATIVE&&P.Filesystem){const F=P.Filesystem;
  return{async create(dir,name){const rel=dir+'/'+uniq(name);try{await F.mkdir({path:rel.slice(0,rel.lastIndexOf('/')),directory:'DATA',recursive:true})}catch{}return (await F.getUri({path:rel,directory:'DATA'})).uri},
   async append(u,b){await F.appendFile({path:u,data:b64e(b)})},
   async writeAll(dir,name,b){const u=await this.create(dir,name);if(b.length)await F.appendFile({path:u,data:b64e(b)});else await F.writeFile({path:u,data:''});return u},
   async readAll(u){return b64d((await F.readFile({path:u})).data)},async size(u){return (await F.stat({path:u})).size},url:u=>Cap.convertFileSrc(u),async del(u){try{await F.deleteFile({path:u})}catch{}}}}
 const mem=new Map(),urls=new Map();
 return{async create(dir,name){const p='mem:'+dir+'/'+uniq(name);mem.set(p,[]);return p},async append(p,b){mem.get(p).push(b)},async writeAll(dir,name,b){const p='mem:'+dir+'/'+uniq(name);mem.set(p,[b]);return p},
  async readAll(p){let r=new Uint8Array(0);for(const x of mem.get(p)||[])r=concat(r,x);return r},async size(p){let n=0;for(const x of mem.get(p)||[])n+=x.length;return n},
  url(p){let u=urls.get(p);if(!u){u=URL.createObjectURL(new Blob(mem.get(p)||[]));urls.set(p,u)}return u},async del(p){mem.delete(p);urls.delete(p)}}})();
// ---------- состояние, ключи, шифрование
let S=null,mySk=null;
const save=()=>{clearTimeout(save.t);save.t=setTimeout(()=>kv.set('S',JSON.stringify(S)).catch(()=>{}),700)};
const B32='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
async function idOf(raw){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',raw));let bits='';for(const b of h)bits+=b.toString(2).padStart(8,'0');let o='';for(let i=0;i+5<=bits.length&&o.length<12;i+=5)o+=B32[parseInt(bits.slice(i,i+5),2)];return o}
const fmt=s=>s.replace(/(.{4})(?=.)/g,'$1-');
const norm12=t=>{const s=String(t).toUpperCase().replace(/[^0-9A-Z]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');return s.length===12&&[...s].every(c=>B32.includes(c))?s:null};
const kc=new Map();
async function skey(pub){let k=kc.get(pub);if(!k){const sh=nacl.scalarMult(mySk,b64d(pub));const ik=await crypto.subtle.importKey('raw',sh,'HKDF',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:te.encode('lc1'),info:new Uint8Array(0)},ik,256);k=await crypto.subtle.importKey('raw',bits,'AES-GCM',false,['encrypt','decrypt']);kc.set(pub,k)}return k}
async function enc(pub,o){const n=rnd(12),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:n},await skey(pub),te.encode(JSON.stringify(o))));return b64e(concat(n,ct))}
async function dec(pub,b64){const b=b64d(b64);return JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},await skey(pub),b.subarray(12))))}
// ---------- брокеры MQTT (через WebSocket)
const TOPIC='lc1/',MB='lc1m/';
const PUB=['wss://broker.emqx.io:8084/mqtt','wss://broker-cn.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://broker.mqtt-dashboard.com:8884/mqtt','wss://test.mosquitto.org:8081'];
let mq=[];const seen=new Set();
const brokers=()=>window.CC_BROKERS||[...String(S.brokers||'').split(/[\s;,]+/).filter(u=>/^wss?:\/\//.test(u)),...PUB];
const stat=()=>setTimeout(()=>emit('istat',{up:mq.filter(c=>c.connected).length,total:mq.length}),120);
function mqStop(){for(const c of mq)try{c.end(true)}catch{}mq=[];stat()}
function mqStart(){mqStop();if(S.inet===false||typeof mqtt==='undefined')return;
 for(const url of brokers()){try{const c=mqtt.connect(url,{clientId:'lc'+S.id+mid().slice(0,4),reconnectPeriod:3000,connectTimeout:10000,keepalive:30,clean:true});
  c.on('connect',()=>{c.subscribe(TOPIC+S.id,{qos:0});c.subscribe(MB+S.id+'/+',{qos:1});stat()});c.on('close',stat);c.on('error',()=>{});c.on('message',(t,p)=>onMq(p.toString(),t));mq.push(c)}catch{}}}
function nudge(){if(S.inet===false||typeof mqtt==='undefined')return;if(!mq.length){mqStart();return}for(const c of mq){if(!c.connected&&!c.reconnecting){try{c.reconnect()}catch{}}}stat()}
function pub(to,obj){const s=JSON.stringify(obj);for(const c of mq)if(c.connected)try{c.publish(TOPIC+to,s,{qos:0})}catch{}}
async function esend(id,o){const c=S.contacts[id];if(c)pub(id,{f:S.pub,i:mid(),e:1,d:await enc(c.pub,o)})}
// ---------- протокол
const pending={},reqs={},declined=new Set(),pres={};let allow=new Set();
const cl=()=>Object.entries(S.contacts).map(([id,c])=>({id,name:c.name}));
function addContact(id,p,name){S.contacts[id]={pub:p,name:name||id};save();emit('icontacts',cl())}
function presence(id,on){const was=pres[id]&&Date.now()-pres[id]<70000;pres[id]=on?Date.now():0;if(on&&!was)emit('ipres',{id,name:S.contacts[id]&&S.contacts[id].name,on:true});if(on)emit('ilink',{id,offer:S.id>id})}
async function onMq(p,topic){let w;try{w=JSON.parse(p)}catch{return}
 if(!w||!w.i||!w.f||seen.has(w.i))return;seen.add(w.i);if(seen.size>1000)seen.delete(seen.values().next().value);if(w.f===S.pub)return;
 let raw,m;try{raw=b64d(w.f);if(raw.length!==32)return;m=w.e?await dec(w.f,w.d):w.d}catch{return}
 if(!m||typeof m!=='object')return;const from=await idOf(raw);await handle(from,w.f,m);
 if(topic&&topic.startsWith(MB)&&S.contacts[from])for(const q of mq)if(q.connected)try{q.publish(topic,'',{qos:1,retain:true})}catch{}}
async function handle(from,fp,m){
 if(m.t==='req'){const n=String(m.n||from).slice(0,40);
  if(S.contacts[from]||allow.has(from)){if(S.contacts[from])S.contacts[from].pub=fp;else addContact(from,fp,n);esend(from,{t:'acc',n:S.name});presence(from,true);return}
  if(declined.has(from)||reqs[from])return;reqs[from]={pub:fp,n};emit('ireq',{id:from,name:n});return}
 if(m.t==='acc'){if(!pending[from]&&!S.contacts[from])return;delete pending[from];addContact(from,fp,String(m.n||from).slice(0,40));emit('iinfo',{text:'✓ '+(m.n||from)+' принял(а) запрос — подключаемся…'});presence(from,true);return}
 const k=S.contacts[from];if(!k||k.pub!==fp)return;
 if(m.t==='ping'){esend(from,{t:'pong'});presence(from,true)}else if(m.t==='pong')presence(from,true);
 else if(m.t==='sig')emit('isig',{from,d:m.d});
 else if(m.t==='rl'&&m.m&&['text','sticker','ctl','contact'].includes(m.m.kind)){presence(from,true);const mm={...m.m};delete mm.path;emit('in',{from,m:{...mm,me:0}})}
 else if(m.t==='mb'&&m.m&&typeof m.m==='object')await mbRecv(from,m)}
async function mbRecv(from,m){const o={...m.m};delete o.path;
 if(m.file&&m.file.data){try{const nm=String(m.file.name||'file').split(/[\\/]/).pop(),p=await FS.writeAll('cache',nm,b64d(m.file.data));emit('in',{from,m:{...o,name:nm,size:m.file.size,path:p,me:0}})}catch{}}else emit('in',{from,m:{...o,me:0}})}
async function mbSend(to,obj,fpath){const c=S.contacts[to];if(!c||!mq.some(q=>q.connected))return false;let file;
 if(fpath){try{const sz=await FS.size(fpath);if(sz>180000)return false;file={name:String(fpath).split(/[\\/]/).pop(),size:sz,data:b64e(await FS.readAll(fpath))}}catch{return false}}
 let d;try{d=await enc(c.pub,{t:'mb',m:obj,file})}catch{return false}if(d.length>300000)return false;
 const id=mid(),wire=JSON.stringify({f:S.pub,i:id,e:1,d});for(const q of mq)if(q.connected)try{q.publish(MB+to+'/'+id,wire,{qos:1,retain:true})}catch{}return true}
// ---------- Telegram-стикерпаки (по желанию, нужен токен бота)
const TGAPI='https://api.telegram.org';
const hbin=u8=>u8;
async function tgcall(token,method,qs){try{return await tgcall1(token,method,qs)}catch(e){const d=window.CC_TG;
 if(d&&token!==d&&/unauthorized/i.test(String(e&&e.message))){const r=await tgcall1(d,method,qs);S.tgtoken=d;S.tgname='встроенный бот';S.tgdef=true;save();return r}throw e}}
async function tgcall1(token,method,qs){const url=`${TGAPI}/bot${token}/${method}${qs?'?'+qs:''}`;let j;
 if(NATIVE&&P.CapacitorHttp){const r=await P.CapacitorHttp.get({url});j=typeof r.data==='string'?JSON.parse(r.data):r.data}
 else{const r=await fetch(url);j=await r.json().catch(()=>({}))}
 if(!j||!j.ok)throw new Error((j&&j.description)||'ошибка Telegram');return j.result}
async function tgbin(url){if(NATIVE&&P.CapacitorHttp){const r=await P.CapacitorHttp.request({url,method:'GET',responseType:'blob'});if(r.status!==200)throw new Error('HTTP '+r.status);const b=atob(r.data),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
 const r=await fetch(url);if(!r.ok)throw new Error('HTTP '+r.status);return new Uint8Array(await r.arrayBuffer())}
const dataUrl=(u8,mime)=>'data:'+mime+';base64,'+b64e(u8);
// ---------- чтение файла потоком (для отправки)
const rd={};
async function fread(p,off,len){let r=rd[p];
 if(!r||off<r.pos){if(r)try{r.reader.cancel()}catch{}const res=await fetch(FS.url(p));r=rd[p]={reader:res.body.getReader(),buf:new Uint8Array(0),pos:0,done:false}}
 while(r.pos<off){const{done,value}=await r.reader.read();if(done){r.done=true;break}const skip=Math.min(value.length,off-r.pos);r.pos+=skip;if(skip<value.length)r.buf=concat(r.buf,value.subarray(skip))}
 while(r.buf.length<len&&!r.done){const{done,value}=await r.reader.read();if(done)r.done=true;else r.buf=concat(r.buf,value)}
 const out=r.buf.slice(0,len);r.buf=r.buf.slice(len);r.pos+=out.length;return out}
const wst=new Map();let wn=0;
const flush=async w=>{if(!w.len)return;const b=w.parts.length===1?w.parts[0]:w.parts.reduce(concat,new Uint8Array(0));w.parts=[];w.len=0;await FS.append(w.p,b)};
// ---------- API (то же, что у версии для компьютера)
const api={
 on:(ch,fn)=>{(L[ch]=L[ch]||[]).push(fn)},
 async init(){const raw=await kv.get('S');S=raw?JSON.parse(raw):{};S.history=S.history||{};S.contacts=S.contacts||{};S.known=S.known||{};S.stickers=S.stickers||[];if(window.CC_TG&&(!S.tgtoken||S.tgdef||S.tgname==='встроенный бот')){S.tgtoken=window.CC_TG;S.tgname='встроенный бот';S.tgdef=true}
  if(!S.sk){const sk=rnd(32);S.sk=b64e(sk);S.pub=b64e(nacl.scalarMult.base(sk))}mySk=b64d(S.sk);S.id=await idOf(b64d(S.pub));
  if(!S.name){const m=/;\s*([^;)]+?)\s+Build/.exec(navigator.userAgent||'');S.name=(m&&m[1])||'Мой телефон'}S.theme=S.theme||'light';save();
  mqStart();
  setInterval(()=>{if(S.inet===false)return;for(const id of Object.keys(S.contacts)){esend(id,{t:'ping'});if(pres[id]&&Date.now()-pres[id]>70000){pres[id]=0;emit('ipres',{id,on:false})}else if(pres[id])emit('ilink',{id,offer:S.id>id})}},20000);
  setTimeout(()=>{for(const id of Object.keys(S.contacts))esend(id,{t:'ping'})},2500);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){nudge();for(const id of Object.keys(S.contacts))esend(id,{t:'ping'})}});
  const tg=await kv.get('TG');
  return{me:{id:S.id,name:S.name,named:!!S.named,avatar:S.avatar||'',theme:S.theme,stickers:S.stickers,dir:'',mic:S.mic||'',cam:S.cam||'',spk:S.spk||'',tray:false,autostart:false,code:'',iid:fmt(S.id),inet:S.inet!==false,brokers:S.brokers||'',turn:S.turn||'',contacts:cl(),
   channels:S.channels||[],pins:S.pins||[],mutes:S.mutes||[],accent:S.accent??2,autosave:!!S.autosave,tab:S.tab||'c',bg:S.bg||'coffee',bgImg:S.bgImg||'',bgDim:S.bgDim??25,txt:S.txt||'m',sound:S.sound!==false,notif:S.notif!==false,tg:S.tgname||false,hkMic:'',hkDeaf:'',hkGlobal:false},peers:[],history:S.history,lanIps:[]}},
 async set(o){Object.assign(S,o);save();if('inet' in o||'brokers' in o)mqStart();return 1},
 hist:(id,h)=>{S.history[id]=h;save()},
 send(){},sig(){},async file(){return null},async buf(){return null},async connect(){return false},path:()=>'',
 async pick(){return new Promise(res=>{const i=document.createElement('input');i.type='file';i.multiple=true;i.style.display='none';document.body.appendChild(i);
  i.onchange=async()=>{const out=[];for(const f of i.files){const u=await FS.create('outbox',f.name);for(let o=0;o<f.size;o+=1<<20)await FS.append(u,new Uint8Array(await f.slice(o,o+(1<<20)).arrayBuffer()));out.push(u)}i.remove();res(out)};
  i.oncancel=()=>{i.remove();res([])};i.click()})},
 async pickdir(){return null},
 open:async p=>{try{if(NATIVE&&P.FileOpener)await P.FileOpener.open({filePath:p,contentType:'*/*'});else window.open(FS.url(p),'_blank')}catch{window.open(FS.url(p),'_blank')}},
 flash:()=>{try{if(document.hidden&&P.Haptics)P.Haptics.vibrate({duration:120})}catch{}},
 async popup(d){const LN=P.LocalNotifications;if(!LN||!document.hidden)return;try{if(P.KeepAlive&&P.KeepAlive.handled)P.KeepAlive.handled().catch(()=>{})}catch{}try{await LN.schedule({notifications:[{id:Math.floor(Math.random()*2e9),title:d.title,body:d.body,channelId:'msg_v2',extra:{id:d.id}}]})}catch{}},
 async rb(p){return FS.readAll(p)},
 async b64(rel){const r=await fetch(rel),b=await r.blob();return new Promise(res=>{const f=new FileReader();f.onload=()=>res(f.result);f.readAsDataURL(b)})},
 async screens(){return[]},xcancel(){},
 wabort:id=>{const w=wst.get(id);if(w){wst.delete(id);FS.del(w.p)}},
 async iconnect(txt){const id=norm12(txt);if(!id)return{ok:false,err:'Неверный ID (нужно 12 символов, например ABCD-EFGH-JKMN)'};if(id===S.id)return{ok:false,err:'Это ваш собственный ID'};
  if(!mq.some(c=>c.connected))return{ok:false,err:'Нет связи с интернет-брокерами. Проверьте интернет.'};pending[id]=Date.now();pub(id,{f:S.pub,i:mid(),e:0,d:{t:'req',n:S.name}});return{ok:true,id}},
 iaccept:(id,yes)=>{const r=reqs[id];if(!r)return;delete reqs[id];if(!yes){declined.add(id);return}addContact(id,r.pub,r.n);esend(id,{t:'acc',n:S.name});presence(id,true)},
 isig:(to,d)=>{esend(to,{t:'sig',d})},wake:to=>{const w=JSON.stringify({t:'call',f:S.id,ts:Date.now()});for(const c of mq)if(c.connected)try{c.publish('lc1w/'+to,w,{qos:1})}catch{}},irelay:(to,m)=>{esend(to,{t:'rl',m})},
 icontact:(id,n)=>{if(S.contacts[id]&&n){S.contacts[id].name=String(n).slice(0,40);save()}},
 idel:id=>{delete S.contacts[id];delete S.history[id];delete S.known[id];save();emit('icontacts',cl())},
 iallow:ids=>{allow=new Set(Array.isArray(ids)?ids:[])},
 imail:(to,obj,fp)=>mbSend(to,obj,fp),
 async stat(p){return{size:await FS.size(p)}},fread,fclose:p=>{const r=rd[p];if(r){try{r.reader.cancel()}catch{}delete rd[p]}},
 async wopen(name){const p=await FS.create('cache',String(name).split(/[\\/]/).pop()),id=++wn;wst.set(id,{p,parts:[],len:0,chain:Promise.resolve()});return id},
 wwrite:(id,b)=>{const w=wst.get(id);if(!w)return;w.parts.push(new Uint8Array(b));w.len+=b.byteLength;if(w.len>=1<<20){const parts=w.parts,len=w.len;w.parts=[];w.len=0;w.chain=w.chain.then(()=>FS.append(w.p,parts.reduce(concat,new Uint8Array(0))))}},
 async wclose(id){const w=wst.get(id);if(!w)return null;wst.delete(id);await w.chain;await flush(w);return w.p},
 async stash(name,buf){return FS.writeAll('outbox',String(name).split(/[\\/]/).pop(),new Uint8Array(buf))},
 async savefile(src,name){try{if(NATIVE&&P.Share){await P.Share.share({title:name,files:[src],dialogTitle:'Сохранить или отправить'});return{shared:1}}const a=document.createElement('a');a.href=FS.url(src);a.download=name;document.body.appendChild(a);a.click();a.remove();return{shared:1}}catch(e){return{err:String(e.message||e)}}},
 async share(text){if(NATIVE&&P.Share){await P.Share.share({text,dialogTitle:'Поделиться ID'});return true}if(navigator.share){await navigator.share({text});return true}return false},
 reveal:p=>api.savefile(p,String(p).split('/').pop()),
 url:u=>{if(!/^https?:\/\//i.test(u))return;if(NATIVE&&P.Browser)P.Browser.open({url:u});else window.open(u,'_blank')},
 opendata:()=>{},
 async packs(){const l=await kv.get('PACKS');return l?JSON.parse(l):[]},
 async delpack(name){const l=(await api.packs()).filter(p=>p.name!==name);await kv.set('PACKS',JSON.stringify(l));return l},
 async tgtoken(token){token=String(token||'').trim();if(!/^\d+:[\w-]{20,}$/.test(token))return{ok:false,err:'Неверный формат токена (он выглядит как 123456789:AAH…)'};
  try{const b=await tgcall(token,'getMe');S.tgtoken=token;S.tgdef=false;S.tgname=b.username;save();return{ok:true,name:b.username}}catch(e){return{ok:false,err:'Telegram не принял токен: '+e.message}}},
 async tgpack(link){const t=String(link||'').trim(),m=t.match(/addstickers\/([A-Za-z0-9_]+)/)||t.match(/[?&]set=([A-Za-z0-9_]+)/),name=m?m[1]:(/^[A-Za-z0-9_]{3,}$/.test(t)?t:null);
  if(!name)return{ok:false,err:'Это не похоже на ссылку на стикерпак'};if(!S.tgtoken)return{ok:false,err:'Не задан токен бота'};
  try{const set=await tgcall(S.tgtoken,'getStickerSet','name='+encodeURIComponent(name));if(set.sticker_type==='custom_emoji')return{ok:false,skip:1,err:'Это набор эмодзи, а не стикеров'};const total=set.stickers.length,items=new Array(total);let done=0,idx=0;
   const worker=async()=>{while(idx<total){const i=idx++,s=set.stickers[i];
     for(let tr=0;tr<3&&!items[i];tr++){try{if(tr)await new Promise(r=>setTimeout(r,700*tr));
      const f=await tgcall(S.tgtoken,'getFile','file_id='+encodeURIComponent(s.file_id)),u8=await tgbin(`${TGAPI}/file/bot${S.tgtoken}/${f.file_path}`);
      if(u8.length&&u8.length<=450000){const ext=(f.file_path.match(/\.\w+$/)||[''])[0].toLowerCase();items[i]=ext==='.tgs'?{k:'tgs',d:b64e(u8),e:s.emoji}:ext==='.webm'?{k:'webm',d:dataUrl(u8,'video/webm'),e:s.emoji}:{k:'img',d:dataUrl(u8,'image/webp'),e:s.emoji}}else break}catch{}}
     emit('tgprog',{name,done:++done,total})}};
    await Promise.all([1,2,3].map(worker));const its=items.filter(Boolean);if(!its.length)return{ok:false,err:'Не удалось скачать стикеры'};
   const l=(await api.packs()).filter(p=>p.name!==name);l.push({name,title:set.title||name,added:Date.now(),items:its});await kv.set('PACKS',JSON.stringify(l));return{ok:true,title:set.title||name,count:its.length,packs:l}}catch(e){return{ok:false,err:String(e.message||e)}}},
 async hkstate(){return{}}
};
api.furl=p=>FS.url(p);
window.api=api;
try{const q=new URLSearchParams(location.search).get('brokers');if(q)window.CC_BROKERS=q.split(',')}catch{}
addEventListener('online',()=>nudge());addEventListener('focus',()=>nudge());try{if(P.App)P.App.addListener('appStateChange',st=>{if(st&&st.isActive)nudge()})}catch{}
setInterval(()=>{if(!document.hidden)nudge()},20000);
// нажатие на уведомление открывает нужный чат
try{if(P.LocalNotifications){P.LocalNotifications.requestPermissions().catch(()=>{});P.LocalNotifications.addListener('localNotificationActionPerformed',e=>{const id=e&&e.notification&&e.notification.extra&&e.notification.extra.id;if(id)emit('opench',id)})}}catch{}
})();
