window.__errs=[];const logErr=(w,e)=>{try{__errs.push(w+': '+((e&&e.message)||e))}catch{}};addEventListener('error',e=>logErr('js',(e.message||'')+' @'+e.lineno));addEventListener('unhandledrejection',e=>logErr('promise',e.reason));
const PL=n=>{try{return window.Capacitor?((Capacitor.Plugins&&Capacitor.Plugins[n])||Capacitor.registerPlugin(n)):null}catch{return null}};
const P=new Proxy({},{get:(t,n)=>typeof n==='string'?PL(n):undefined});
// ===== Coffee Chat Android: навигация, свайпы, долгое нажатие, кнопка «назад» =====
(function(){
const NAT=window.CC_NATIVE,P=(window.Capacitor&&Capacitor.Plugins)||{};
furl=p=>api.furl(p);
// список чатов / каналов: свайп влево-вправо, подложка вкладки едет за пальцем
let curTab='c';
setTab=function(t){curTab=t;if(typeof me!=='undefined'&&me)me.tab=t;document.querySelectorAll('#rail [data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));
 const p=$('#pager'),i=t==='v'?1:0;if(Math.abs(p.scrollLeft-i*p.clientWidth)>4)p.scrollTo({left:i*p.clientWidth,behavior:'smooth'})};
$('#pager').addEventListener('scroll',()=>{const p=$('#pager'),f=p.scrollLeft/Math.max(1,p.clientWidth);$('#rind').style.transform=`translateX(${f*100}%)`;const t=f>.5?'v':'c';
 if(t!==curTab){curTab=t;document.querySelectorAll('#rail [data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));try{api.set({tab:t})}catch{}}},{passive:true});
$('#fab').onclick=()=>curTab==='v'?$('#bnch2').click():$('#bcon').click();
$('#msearch').onclick=()=>{const w=$('#msrchw');w.hidden=!w.hidden;if(!w.hidden)$('#qs').focus();else{$('#qs').value='';renderPeers()}};
// поле ввода: «отправить» только при тексте, «кружок» и микрофон — при пустом поле
$('#inp').placeholder='';$('#cid').placeholder='ID друга: XXXX-XXXX-XXXX';
function syncComp(){$('#comp').classList.toggle('typed',!!$('#inp').value.trim())}
$('#inp').addEventListener('input',syncComp);setInterval(()=>{if(document.body.classList.contains('inchat'))syncComp()},400);
// нажатие на фон закрывает нижнюю панель
document.addEventListener('click',e=>{const o=e.target;if(o.classList&&o.classList.contains('ov')&&!['mset','inc','req','cbox','mpw'].includes(o.id))o.hidden=true});
// чат как отдельный экран
const _oc=openChat;openChat=function(id){_oc(id);document.body.classList.add('inchat');document.body.classList.toggle('isch',isCh(id));history.pushState({chat:1},'');syncComp()};
function closeChat(){if(!document.body.classList.contains('inchat'))return;document.body.classList.remove('inchat');document.body.classList.remove('isch');document.body.classList.remove('dragging');$('main').style.transform='';$('#pan').hidden=true;cur=null;renderPeers();renderChans()}
$('#bback').onclick=()=>history.back();
addEventListener('popstate',()=>closeChat());
function goBack(){const ov=[...document.querySelectorAll('.ov:not([hidden])')].pop();
 if(!$('#ctx').hidden){hideCtx();return true}if(!$('#lb').hidden){$('#lb').hidden=true;return true}if(!$('#pan').hidden){$('#pan').hidden=true;return true}
 if(ov){if(ov.id==='mset')setBack();else ov.hidden=true;return true}if(!$('#call').hidden&&!$('#call').classList.contains('minm')&&pc){minCall();return true}
 if(document.body.classList.contains('inchat')){history.back();return true}return false}
try{if(P.App)P.App.addListener('backButton',()=>{if(!goBack())P.App.minimizeApp()})}catch{}
// свайп от левого края — назад
let sx=null,sy=0;
document.addEventListener('touchstart',e=>{if(!document.body.classList.contains('inchat')){sx=null;return}const t=e.touches[0];if(t.clientX<26){sx=t.clientX;sy=t.clientY}else sx=null},{passive:true});
document.addEventListener('touchmove',e=>{if(sx==null)return;const t=e.touches[0],dx=t.clientX-sx;if(Math.abs(t.clientY-sy)>dx*1.4&&dx<30){sx=null;return}if(dx>0){document.body.classList.add('dragging');$('main').style.transform=`translateX(${dx}px)`}},{passive:true});
document.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;document.body.classList.remove('dragging');$('main').style.transform='';if(dx>90)history.back()},{passive:true});
// долгое нажатие = контекстное меню (как правый клик на компьютере)
let lp=null;
document.addEventListener('touchstart',e=>{const t=e.target.closest('.m,.p,[data-ch],.vt');if(!t||e.touches.length>1)return;const c=e.touches[0];clearTimeout(lp);
 lp=setTimeout(()=>{lp=null;try{navigator.vibrate&&navigator.vibrate(15)}catch{}t.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:c.clientX,clientY:c.clientY}))},480)},{passive:true});
['touchend','touchmove','touchcancel'].forEach(ev=>document.addEventListener(ev,()=>{clearTimeout(lp)},{passive:true}));
// окошко звонка внутри приложения, сохранить файл — через системное меню
openMini=function(){$('#call').classList.add('mini')};
saveFile=async function(m){const r=await api.savefile(m.path,m.name);if(r&&r.err)toast('Не удалось: '+r.err)};
// экран не гаснет во время звонка и разговора в канале
let wl=null;const wake=async()=>{try{if(!wl&&navigator.wakeLock)wl=await navigator.wakeLock.request('screen')}catch{}};const unwake=()=>{try{wl&&wl.release()}catch{}wl=null};
{const _c=onConn;onConn=function(){_c();wake()};const _e=endCall;endCall=function(r){_e(r);unwake()};const _j=joinVoice;joinVoice=async function(id){await _j(id);wake()};const _l=leaveVoice;leaveVoice=function(){_l();unwake()}}
// шестерёнка — той же структуры, что и соседние кнопки (иначе стоит на пару пикселей выше)
$('#bset').innerHTML=svg('gear',20);
// настройки: главный экран со списком разделов, каждый раздел — отдельный экран со стрелкой «назад»
const SECN={prof:'Профиль',look:'Оформление',av:'Звук и видео',net:'Сеть и файлы',stk:'Стикеры',about:'О программе'};
const BACKI='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';
function fillProfCard(){if(typeof me==='undefined'||!me)return;$('#sprofcard').innerHTML=AV(me.avatar,me.name,'width:62px;height:62px;font-size:24px')+`<div class="spc"><b>${esc(me.name)}</b><small>ID ${esc(me.iid||'')}</small></div><i class="chev"></i>`}
function setHome(h){$('#mset .sm').classList.toggle('shome',h);$('#sback').innerHTML=h?svg('x',22):BACKI;if(h){$('#stitle').textContent='Настройки';fillProfCard()}$('#mset .sc').scrollTop=0}
function setBack(){const sm=$('#mset .sm');if(sm.classList.contains('shome'))closeSet();else{stopTest();setHome(true)}}
$('#sback').onclick=setBack;$('#sprofcard').onclick=()=>showSec('prof');
{const _ss=showSec;showSec=function(t){_ss(t);setHome(false);$('#stitle').textContent=SECN[t]||'Настройки'}}
{const _os=openSettings;openSettings=function(sec){_os(sec);setHome(!sec)}}
$('#railme').onclick=()=>openSettings();
// первый запуск: просим имя
$('#sname').addEventListener('change',()=>api.set({named:true}));
const _fin=setInterval(()=>{if(typeof me!=='undefined'&&me){clearInterval(_fin);if(!me.named){setTimeout(()=>toast('Имя можно поменять: нажмите на свой аватар'),1500)}}},300);
try{if(P.StatusBar){P.StatusBar.setBackgroundColor({color:'#0d0f15'});P.StatusBar.setStyle({style:'DARK'})}}catch{}
})();

// ===== v5 =====
// иконка «пригласить» вместо кривого плюса
ic.uplus='<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="16" y1="11" x2="22" y2="11"/>';
$('#vinv').innerHTML=svg('uplus',20);
// короткий статус в шапке чата
{const _rh=renderHead;renderHead=function(){_rh();const h=$('#hs');if(h)h.textContent=h.textContent.replace(/^не в сети.*/,'не в сети').replace(/^в сети · .*/,'в сети')}}
// одна кнопка: голосовое по умолчанию, свайп по ней влево/вправо переключает на кружок и обратно
let recMode='voice',swx=null,swDone=0;const mb=$('#bvo');
function setMode(m,hint){recMode=m;mb.dataset.mode=m;mb.innerHTML=svg(m==='voice'?'mic':'video',22);mb.title=m==='voice'?'Голосовое сообщение':'Видеокружок';if(hint)toast(m==='voice'?'Голосовые сообщения':'Видеокружки');try{navigator.vibrate&&navigator.vibrate(12)}catch{}}
setMode('voice');
mb.onclick=()=>{if(Date.now()-swDone<400)return;record(recMode)};
mb.addEventListener('touchstart',e=>{swx=e.touches[0].clientX},{passive:true});
mb.addEventListener('touchend',e=>{if(swx==null)return;const dx=e.changedTouches[0].clientX-swx;swx=null;if(Math.abs(dx)>26){swDone=Date.now();setMode(recMode==='voice'?'circle':'voice',true);e.preventDefault()}});
try{if(!localStorage.getItem('ccModeHint')){localStorage.setItem('ccModeHint','1');setTimeout(()=>toast('Свайпните по кнопке микрофона — переключится на видеокружок'),2500)}}catch{}
// звонок: свернуть в плашку сверху (как в WhatsApp и Telegram)
const bar=document.createElement('div');bar.id='cbar';bar.hidden=true;
bar.innerHTML=`<div class="cbi">${svg('phone',16)}</div><div class="cbt"><b id="cbn"></b><small id="cbs"></small></div><button class="cbb" id="cbm">${svg('mic')}</button><button class="cbb hang" id="cbe">${svg('phone')}</button>`;document.body.appendChild(bar);
$('#cbe svg').style.transform='rotate(135deg)';
function minCall(){$('#call').classList.add('minm');syncBar()}
function openCall(){$('#call').classList.remove('minm');syncBar()}
$('#kmin').onclick=minCall;
function micOff(){const t=ls&&ls.getAudioTracks()[0];return !!t&&!t.enabled}
function syncMic(){const o=micOff();$('#kmic').classList.toggle('moff',o);$('#kmic').style.opacity=1;$('#cbm').classList.toggle('moff',o)}
$('#kmic').addEventListener('click',()=>setTimeout(syncMic,0));
$('#cbm').onclick=e=>{e.stopPropagation();if(vch&&!pc){const b=document.querySelector('[data-v="mic"]');b&&b.click()}else{$('#kmic').click()}};
$('#cbe').onclick=e=>{e.stopPropagation();if(pc||cp)$('#kend').click();else if(vch)leaveVoice()};
bar.onclick=()=>{if(pc||cp)openCall();else if(vch)openChat('ch:'+vch)};
function syncBar(){let show=false,name='',sub='';
 if(pc&&!$('#call').hidden&&$('#call').classList.contains('minm')){show=true;name=nm();const t=$('#cn').textContent;sub=connected?(t.split(' · ')[1]||'Идёт разговор'):'Соединение…';$('#cbm').hidden=false}
 else if(vch&&!(document.body.classList.contains('inchat')&&cur==='ch:'+vch)){const ch=chan(vch);show=true;name=ch?ch.name:'Голосовой канал';sub='Вы на связи · вернуться';$('#cbm').hidden=false;$('#cbm').classList.toggle('moff',!!vmuted)}
 bar.hidden=!show;document.body.classList.toggle('cbar',show);if(show){$('#cbn').textContent=name;$('#cbs').textContent=sub}}
setInterval(syncBar,500);
{const _sc=showCall;showCall=function(v,t){_sc(v,t);$('#call').classList.remove('minm');syncMic();syncBar()}}
{const _ec=endCall;endCall=function(r){_ec(r);$('#call').classList.remove('minm');syncBar()}}
{const _rv=renderVView;renderVView=function(){_rv();document.querySelectorAll('#vtiles small').forEach(s=>{if(!s.textContent.trim())s.hidden=true})}}

// ===== v6 =====
ic.chev='<polyline points="6 9 12 15 18 9"/>';
// --- просмотр фото: щипок, двойной тап, перетаскивание, свайп вниз закрывает
{const lb=$('#lb'),im=lb.querySelector('img');let s=1,x=0,y=0,t0=null,pd=0,moved=false,lastTap=0,dy0=0;
 const ap=(anim)=>{im.style.transition=anim?'transform .18s ease':'none';im.style.transform=`translate(${x}px,${y}px) scale(${s})`};
 const reset=()=>{s=1;x=0;y=0;lb.style.background='#000';ap(false)};
 const xb=document.createElement('button');xb.id='lbx';xb.innerHTML=svg('x',22);lb.appendChild(xb);xb.onclick=e=>{e.stopPropagation();lb.hidden=true};
 new MutationObserver(()=>{if(!lb.hidden)reset()}).observe(lb,{attributes:true,attributeFilter:['hidden']});
 const dist=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
 const clamp=()=>{if(s<=1){x=0;if(s<1)s=1;return}const w=im.offsetWidth*s,h=im.offsetHeight*s,mx=Math.max(0,(w-innerWidth)/2),my=Math.max(0,(h-innerHeight)/2),cx=(innerWidth-im.offsetWidth)/2,cy=(innerHeight-im.offsetHeight)/2;
  // изображение выровнено по центру flex-контейнера, поэтому смещение считаем от центра
  x=Math.max(-mx-0,Math.min(mx,x));y=Math.max(-my,Math.min(my,y))};
 im.style.transformOrigin='center center';
 lb.addEventListener('touchstart',e=>{if(e.target===xb||xb.contains(e.target))return;moved=false;
  if(e.touches.length===2){pd=dist(e);t0=null}else{t0={x:e.touches[0].clientX-x,y:e.touches[0].clientY-y,sx:e.touches[0].clientX,sy:e.touches[0].clientY};pd=0}},{passive:true});
 lb.addEventListener('touchmove',e=>{e.preventDefault();moved=true;
  if(e.touches.length===2&&pd){const d=dist(e);s=Math.max(1,Math.min(6,s*d/pd));pd=d;ap(false)}
  else if(t0&&e.touches.length===1){if(s>1){x=e.touches[0].clientX-t0.x;y=e.touches[0].clientY-t0.y;clamp();ap(false)}else{x=0;y=e.touches[0].clientY-t0.sy;lb.style.background=`rgba(0,0,0,${Math.max(.2,1-Math.abs(y)/500)})`;ap(false)}}},{passive:false});
 lb.addEventListener('touchend',e=>{if(e.touches.length)return;
  if(s<=1.02){const closeDrag=Math.abs(y)>110;if(closeDrag){lb.hidden=true;return}s=1;x=0;y=0;lb.style.background='#000';ap(true)}else{clamp();ap(true)}
  if(!moved||(t0&&Math.abs(e.changedTouches[0].clientX-t0.sx)<8&&Math.abs(e.changedTouches[0].clientY-t0.sy)<8)){const n=Date.now();
   if(n-lastTap<300){if(s>1.05){s=1;x=0;y=0}else{s=2.6;x=0;y=0}ap(true);lastTap=0}else lastTap=n}});
 lb.onclick=e=>{if(e.target===lb&&s<=1.02&&Date.now()-lastTap>320&&!moved)lb.hidden=true};
 // небольшая задержка, чтобы одиночный тап по фону не закрывал просмотр во время двойного тапа
}
// --- свайп вправо по сообщению = ответить
{let sw=null;const box=$('#msgs'),ico=document.createElement('div');ico.className='swi';ico.innerHTML=svg('reply',18);
 box.addEventListener('touchstart',e=>{const el=e.target.closest('.m');if(!el||e.touches.length>1||el.classList.contains('sys')){sw=null;return}sw={el,x:e.touches[0].clientX,y:e.touches[0].clientY,on:false,fire:false}},{passive:true});
 box.addEventListener('touchmove',e=>{if(!sw)return;const dx=e.touches[0].clientX-sw.x,dy=e.touches[0].clientY-sw.y;
  if(!sw.on){if(Math.abs(dy)>14){sw=null;return}if(dx>12&&Math.abs(dx)>Math.abs(dy)*1.5){sw.on=true;sw.el.classList.add('sw');sw.el.style.position='relative';clearTimeout(lp)}else return}
  const d=Math.max(0,Math.min(dx,90)),k=Math.min(1,d/64);sw.el.style.transform=`translateX(${d}px)`;sw.fire=d>=64;
  const r=sw.el.getBoundingClientRect(),bx=box.getBoundingClientRect();ico.style.cssText=`position:fixed;left:${bx.left+10}px;top:${r.top+r.height/2-17}px;opacity:${k};transform:scale(${.6+.4*k})`;if(!ico.isConnected)document.body.appendChild(ico)},{passive:true});
 const end=()=>{if(!sw)return;const s=sw;sw=null;if(!s.on)return;s.el.classList.remove('sw');s.el.classList.add('swb');s.el.style.transform='';setTimeout(()=>s.el.classList.remove('swb'),200);ico.remove();
  if(s.fire){const m=C(cur).msgs.find(x=>x.id===s.el.dataset.mid);if(m&&!m.del&&!m.ph){try{navigator.vibrate&&navigator.vibrate(12)}catch{}setReply(m)}}};
 box.addEventListener('touchend',end);box.addEventListener('touchcancel',end)}
// --- кнопка «вниз»
{const b=document.createElement('button');b.id='tobot';b.innerHTML=svg('chev',22);document.body.appendChild(b);const box=$('#msgs');
 const upd=()=>{const far=box.scrollHeight-box.scrollTop-box.clientHeight>350&&document.body.classList.contains('inchat');if(far){b.style.bottom=($('#comp').offsetHeight+($('#rb').hidden?0:$('#rb').offsetHeight)+14)+'px'}b.classList.toggle('on',far)};
 box.addEventListener('scroll',upd,{passive:true});setInterval(upd,700);b.onclick=()=>box.scrollTo({top:box.scrollHeight,behavior:'smooth'})}

// ===== v7 (телефон) =====
const NAT=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
const CA=NAT?PL('CallAudio'):null;
// статус-бар под тему
{const _t=theme;theme=function(t){_t(t);try{P.StatusBar.setBackgroundColor({color:t==='light'?'#ffffff':'#0d0f15'});P.StatusBar.setStyle({style:t==='light'?'LIGHT':'DARK'})}catch{}}}
// нижние панели закрываются свайпом вниз
{let st=null;const SKIP=['inc','req','cbox','mpw','mtxt'];
 document.addEventListener('touchstart',e=>{const card=e.target.closest('.ov>.card');if(!card||card.scrollTop>0||e.target.closest('input,textarea,select,button')){st=null;return}st={card,ov:card.parentElement,y:e.touches[0].clientY,x:e.touches[0].clientX,dy:0}},{passive:true});
 document.addEventListener('touchmove',e=>{if(!st)return;const dy=e.touches[0].clientY-st.y,dx=e.touches[0].clientX-st.x;if(dy<=0||Math.abs(dx)>dy){return}st.dy=dy;st.card.style.animation='none';st.card.style.transition='none';st.card.style.transform=`translateY(${dy}px)`},{passive:true});
 document.addEventListener('touchend',()=>{if(!st)return;const s=st;st=null;s.card.style.transition='transform .18s ease';
  if(s.dy>90&&!SKIP.includes(s.ov.id)){s.card.style.transform='translateY(100%)';setTimeout(()=>{s.ov.hidden=true;s.card.style.transform='';s.card.style.transition='';s.card.style.animation=''},170)}
  else{s.card.style.transform='';setTimeout(()=>{s.card.style.transition='';s.card.style.animation=''},200)}})}
// «скрепка» при открытой клавиатуре: сначала прячем клавиатуру, потом показываем меню (иначе оно «зависает» на старом месте)
$('#bat').addEventListener('click',e=>{if(document.activeElement===$('#inp')&&!window.__atc){e.stopImmediatePropagation();$('#inp').blur();setTimeout(()=>{window.__atc=1;$('#bat').click();window.__atc=0},240)}},true);
addEventListener('resize',()=>{hideCtx();fixLayout()});
function fixLayout(){const se=document.scrollingElement;se.scrollLeft=0;se.scrollTop=0;['#app','main','aside#side'].forEach(s=>{const el=document.querySelector(s);if(el)el.scrollLeft=0})}
// звук: у уха по умолчанию, «громкая» — отдельной кнопкой
let spk=false;
function setSpk(on){spk=on;$('#kspk').classList.toggle('act',on);if(CA)CA.setSpeaker({on}).catch(()=>{})}
$('#kspk').onclick=()=>setSpk(!spk);
{const _s=showCall;showCall=function(v,t){_s(v,t);$('#kspk').hidden=false;spk=!!v;$('#kspk').classList.toggle('act',spk);if(CA)CA.start({speaker:spk}).catch(()=>{});
 try{if(!localStorage.getItem('ccSwipeHint')){localStorage.setItem('ccSwipeHint','1');setTimeout(()=>toast('Свайп вниз — свернуть звонок'),1500)}}catch{}}}
{const _e=endCall;endCall=function(r){_e(r);if(CA)CA.stop().catch(()=>{});$('#kspk').hidden=true;spk=false}}
// свайп вниз по экрану звонка сворачивает его
{let s=null;const c=$('#call');c.addEventListener('touchstart',e=>{if(e.target.closest('button')){s=null;return}s={y:e.touches[0].clientY,x:e.touches[0].clientX}},{passive:true});
 c.addEventListener('touchend',e=>{if(!s)return;const dy=e.changedTouches[0].clientY-s.y,dx=e.changedTouches[0].clientX-s.x;s=null;if(dy>110&&Math.abs(dx)<90)minCall()})}
// камера: при сворачивании приложения отключаем, при возврате включаем заново (Android не даёт камере работать в фоне)
let camPaused=false;
async function reopenCam(){try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing}}}),t=st.getVideoTracks()[0],old=ls&&ls.getVideoTracks()[0];await vTr().replaceTrack(t);if(old){ls.removeTrack(old);old.stop()}ls.addTrack(t);$('#lv').play&&$('#lv').play().catch(()=>{})}catch{}}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){clearTimeout(window.__hT);window.__hT=setTimeout(()=>{if(!document.hidden)return;const t=ls&&ls.getVideoTracks()[0];if(pc&&t&&camOn){camPaused=true;t.enabled=false}},2500)}
 else{clearTimeout(window.__hT);fixLayout();if(camPaused){camPaused=false;const t=ls&&ls.getVideoTracks()[0];if(t){if(t.readyState==='ended')reopenCam();else t.enabled=true}}}});

// ===== v10 (телефон): уведомления, работа в фоне, звонок в шторке =====
const KA=NAT?PL('KeepAlive'):null,LN=PL('LocalNotifications');
const bgOn=()=>{try{return localStorage.ccBg!=='0'}catch{return true}};
function setBg(on){try{localStorage.ccBg=on?'1':'0'}catch{}if(KA)(on?KA.start():KA.stop()).catch(()=>{});refreshBg()}
if(KA&&bgOn())setTimeout(()=>KA.start().catch(()=>{}),1500);
// каналы уведомлений: сообщения и звонки (со звуком и всплывающим окном)
if(NAT&&LN){try{LN.createChannel({id:'msg_v2',name:'Новые сообщения',importance:5,visibility:1,vibration:true});LN.createChannel({id:'calls',name:'Звонки',importance:5,visibility:1,vibration:true})}catch{}}
ic.bell='<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>';
{const nav=document.querySelector('.stabs'),first=nav.querySelector('button[data-sec="prof"]');
 const btn=document.createElement('button');btn.dataset.sec='bg';btn.innerHTML=`<span>${svg('bell',18)}</span>Уведомления`;first.insertAdjacentElement('afterend',btn);btn.onclick=()=>showSec('bg');
 const sec=document.createElement('section');sec.className='sec';sec.dataset.sec='bg';sec.hidden=true;
 sec.innerHTML=`<h4>Уведомления</h4><small>Чтобы сообщения и звонки приходили, когда приложение свёрнуто.</small>
 <div class="set"><div><b>Работа в фоне</b><small id="bgsub"></small></div><div class="ctl"><label class="sw"><input type="checkbox" id="bgsw"><i></i></label></div></div>
 <div class="set"><div><b>Уведомления</b><small id="ntsub"></small></div><div class="ctl"><button class="btn sm2" id="ntbtn">Разрешить</button></div></div>
 <div class="set"><div><b>Без ограничений батареи</b><small id="btsub"></small></div><div class="ctl"><button class="btn sm2" id="btbtn">Разрешить</button></div></div>
 <div class="set"><div><b>Проверка</b><small>Пришлёт тестовое уведомление через 5 секунд — сверните приложение</small></div><div class="ctl"><button class="btn sm2" id="nttest">Проверить</button></div></div>`;
 document.querySelector('.sc').appendChild(sec)}
async function permNotif(){try{return LN?(await LN.checkPermissions()).display:'granted'}catch{return'granted'}}
async function refreshBg(){if(!$('#bgsw'))return;$('#bgsw').checked=bgOn();$('#bgsub').textContent=bgOn()?'Включена: приложение остаётся на связи':'Выключена: сообщения придут только при открытом приложении';
 const n=await permNotif();$('#ntsub').textContent=n==='granted'?'Разрешены ✓':'Запрещены — без них сообщения не показываются';$('#ntbtn').textContent=n==='granted'?'Готово ✓':'Разрешить';
 let ig=false;try{ig=KA?(await KA.batteryState()).ignoring:true}catch{}$('#btsub').textContent=ig?'Разрешено ✓':'Ограничена — телефон может «усыпить» приложение';$('#btbtn').textContent=ig?'Готово ✓':'Разрешить'}
async function askNotif(){try{if(LN)await LN.requestPermissions()}catch{}refreshBg()}
async function askBattery(){if(!KA){toast('Доступно только в приложении для Android');return}try{await KA.batteryRequest()}catch{try{await KA.batterySettings()}catch{toast('Настройки телефона → Приложения → Coffee Chat → Батарея → Без ограничений')}}setTimeout(refreshBg,1500)}
$('#bgsw').onchange=()=>setBg($('#bgsw').checked);$('#ntbtn').onclick=askNotif;$('#btbtn').onclick=askBattery;
$('#nttest').onclick=async()=>{await askNotif();try{await LN.schedule({notifications:[{id:9100,title:'Coffee Chat',body:'Уведомления работают',channelId:'msg_v2',schedule:{at:new Date(Date.now()+5000)}}]});toast('Сверните приложение — через 5 секунд придёт уведомление')}catch{toast('Не удалось создать уведомление')}};
{const _ss3=showSec;showSec=function(t){_ss3(t);if(t==='bg'){$('#stitle').textContent='Уведомления';refreshBg()}}}
// при первом запуске — понятное окно с вопросом (разрешить уведомления и работу в фоне)
{const ov=document.createElement('div');ov.className='ov';ov.id='mbgask';ov.hidden=true;
 ov.innerHTML=`<div class="card"><h3>Уведомления и работа в фоне</h3><small style="line-height:1.4">Чтобы сообщения и звонки приходили, когда приложение свёрнуто, разрешите уведомления и работу без ограничений батареи. Это можно изменить в Настройках → Уведомления.</small><button class="btn" id="bgyes">Разрешить</button><button class="btn n" id="bgno">Позже</button></div>`;document.body.appendChild(ov);
 $('#bgno').onclick=()=>{ov.hidden=true};
 $('#bgyes').onclick=async()=>{ov.hidden=true;await askNotif();if(KA)await askBattery()};
 setTimeout(async()=>{try{if(localStorage.ccAsk2)return;localStorage.ccAsk2='1'}catch{}const n=await permNotif();let ig=true;try{ig=KA?(await KA.batteryState()).ignoring:true}catch{}if(n!=='granted'||!ig)ov.hidden=false},2500)}
// входящий звонок при свёрнутом приложении — всплывающая панель с кнопками «Ответить» и «Отклонить»
{let shown=false;
 const post=()=>{shown=true;const name=$('#incn').textContent;
  const fallback=()=>{if(LN)LN.schedule({notifications:[{id:9001,title:'Входящий звонок',body:name,channelId:'calls',ongoing:true,autoCancel:false}]}).catch(e=>logErr('звонок',e))};
  if(KA&&KA.showCall)KA.showCall({name}).then(()=>{try{ringStop()}catch{}}).catch(e=>{logErr('панель звонка',e);fallback()});else fallback()};
 const drop=()=>{if(!shown)return;shown=false;if(KA&&KA.endCall)KA.endCall().catch(()=>{});if(LN){LN.cancel({notifications:[{id:9001}]}).catch(()=>{});try{LN.removeDeliveredNotifications({notifications:[{id:9001,title:'',body:''}]}).catch(()=>{})}catch{}}};
 new MutationObserver(()=>{if($('#inc').hidden)drop();else if(document.hidden&&!shown)post()}).observe($('#inc'),{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',()=>{if($('#inc').hidden)return;if(document.hidden){if(!shown)post()}else if(shown){drop();try{ringStart()}catch{}}});
 if(KA&&KA.addListener)try{KA.addListener('callAction',({action})=>{const act=()=>{if($('#inc').hidden)return false;if(action==='answer')$('#iac').click();else if(action==='decline')$('#ide').click();return true};
  if(!act()){let n=0;const t=setInterval(()=>{if(act()||++n>100)clearInterval(t)},500)}})}catch(e){logErr('кнопки звонка',e)}}
// подписи под кнопками звонка
for(const [id,l] of Object.entries({kmic:'Микрофон',kspk:'Громкая',kcam:'Камера',kflip:'Повернуть',kend:'Завершить'})){const b=$('#'+id);if(b)b.dataset.l=l}

{const ab=document.querySelector('.sec[data-sec=about]');if(ab){const d=document.createElement('small');d.id='diag';d.style.cssText='display:block;margin-top:8px;opacity:.7;word-break:break-all';ab.appendChild(d);
 const upd=()=>{d.textContent=__errs.length?'Ошибки: '+__errs.slice(0,5).join(' | '):'Ошибок нет'};upd();const _s=showSec;showSec=function(t){_s(t);if(t==='about')upd()}}}

// ===== v13 (телефон): служба слушает брокеры сама; кнопка «убрать плашку» =====
{let last='';const cfg=()=>{if(!KA||!KA.configure||typeof me==='undefined'||!me||!me.id)return;const names={};for(const id of new Set([...Object.keys(contacts||{}),...Object.keys(peers||{})]))names[id]=pname(id);
 const k=me.id+JSON.stringify(names);if(k===last)return;last=k;KA.configure({id:me.id,names:JSON.stringify(names),run:bgOn()}).catch(e=>{last='';logErr('настройка службы',e)})};
 setTimeout(cfg,1200);setInterval(cfg,8000)}
{const row=document.createElement('div');row.className='set';row.innerHTML=`<div><b>Плашка «Coffee Chat» в шторке</b><small>Android показывает её, пока приложение ждёт звонки. Выключите в открывшемся окне — всё продолжит работать</small></div><div class="ctl"><button class="btn sm2" id="hidebadge">Убрать</button></div>`;
 const sec=document.querySelector('.sec[data-sec=bg]');if(sec){sec.appendChild(row);$('#hidebadge').onclick=()=>{if(KA&&KA.hideBadge)KA.hideBadge().catch(()=>toast('Настройки телефона → Приложения → Coffee Chat → Уведомления → Работа в фоне → выключить'));else toast('Доступно только в приложении для Android')}}}
