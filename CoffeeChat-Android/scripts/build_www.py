#!/usr/bin/env python3
"""Собирает www/index.html для телефона из интерфейса версии для компьютера (../localchat/index.html)."""
import re,sys,os
here=os.path.dirname(os.path.abspath(__file__))
src=sys.argv[1] if len(sys.argv)>1 else os.path.join(here,'..','..','localchat','index.html')
out=os.path.join(here,'..','www','index.html')
h=open(src,encoding='utf-8').read()
def R(a,b,c=1):
    global h
    assert h.count(a)==c,(h.count(a),a[:80]);h=h.replace(a,b)
def RX(p,r,c=1):
    global h
    assert len(re.findall(p,h,re.S))==c,(p[:60]);h=re.sub(p,r,h,flags=re.S)
h=h.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no,interactive-widget=resizes-content"><meta name="theme-color" content="#0d0f15">',1)
RX(r'<nav class="snav"><h3>Настройки</h3>(.*?)<button class="btn" id="sdone">Готово</button></nav>',r'<nav class="snav"><div class="sbar"><button class="ib" id="sback"></button><h3 id="stitle">Настройки</h3><button class="btn" id="sdone" hidden>Готово</button></div><div id="sprofcard"></div><div class="stabs">\1</div></nav>')
R('<link rel="icon" href="build/icon.png">','<link rel="icon" href="icon.png">')
RX(r'<aside id="side">.*?</aside>','''<aside id="side">
 <header id="mtop">
  <button class="ib" id="railme" title="Профиль"><div id="mea" class="avw"></div></button>
  <div class="mt"><b id="men"></b><small id="inetst"></small></div>
  <button class="ib" id="msearch" data-i="search"></button>
  <button class="ib" id="bth"></button>
  <button class="ib" id="bset"><span data-i="gear"></span></button>
 </header>
 <div id="mec" title="Нажмите, чтобы скопировать ваш ID"></div>
 <div id="msrchw" hidden><div class="srch"><span data-i="search"></span><input id="qs" placeholder="Поиск по контактам"></div></div>
 <nav id="rail"><i id="rind"></i>
  <button class="rb on" data-tab="c"><span>Чаты</span><i class="rbd" id="rbc"></i></button>
  <button class="rb" data-tab="v"><span>Каналы</span><i class="rbd" id="rbv"></i></button>
 </nav>
 <div id="pager">
  <section id="tabc"><button class="pill" id="bcon">Подключиться по ID</button><div id="pl"></div></section>
  <section id="tabv"><button class="pill" id="bnch2">Создать канал</button><button id="bnch" hidden></button><div id="chl"></div></section>
 </div>
 <div id="vbar" hidden><div class="vinfo"><b id="vbn"></b><small>Вы на связи</small></div><div class="vbtns"></div></div>
 <button class="fab" id="fab" data-i="plus"></button>
</aside>''')
R('<header><div id="ha" class="avw"></div>','<header><button class="ib" id="bback" style="display:none"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg></button><div id="ha" class="avw"></div>')
R("const furl=p=>","let furl=p=>")
R('node_modules/lottie-web/build/player/lottie_light.min.js','lib/lottie_light.min.js')
R('<script src="lib/lottie_light.min.js"></script>','<script src="lib/nacl-fast.min.js"></script><script src="lib/mqtt.min.js"></script><script src="tgtoken.js"></script><script src="shim.js"></script>\n<script src="lib/lottie_light.min.js"></script>')
css=open(os.path.join(here,'mobile.css'),encoding='utf-8').read()
i=h.index('</style>');h=h[:i]+css+h[i:]
js=open(os.path.join(here,'mobile.js'),encoding='utf-8').read()
j=h.rindex('</script></body></html>');h=h[:j]+'</script>\n<script>\n'+js+'\n'+h[j:]
open(out,'w',encoding='utf-8').write(h)
print('www/index.html',len(h))
