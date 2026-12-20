// Копирует браузерные библиотеки из node_modules в www/lib и стикеры из версии для ПК в www/stickers
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),www=path.join(root,'www'),lib=path.join(www,'lib');
fs.mkdirSync(lib,{recursive:true});
const need=[
 ['mqtt/dist/mqtt.min.js','mqtt.min.js'],
 ['tweetnacl/nacl-fast.min.js','nacl-fast.min.js'],
 ['lottie-web/build/player/lottie_light.min.js','lottie_light.min.js']];
for(const [from,to] of need){
 const src=path.join(root,'node_modules',from);
 if(!fs.existsSync(src)){console.error('НЕТ файла',src,'— выполните npm install');process.exit(1)}
 fs.copyFileSync(src,path.join(lib,to));console.log('lib/'+to)}
const st=path.join(root,'..','localchat','stickers');
if(fs.existsSync(st)){fs.cpSync(st,path.join(www,'stickers'),{recursive:true});console.log('stickers скопированы')}
const ic=path.join(root,'..','localchat','build','icon.png');
if(fs.existsSync(ic))fs.copyFileSync(ic,path.join(www,'icon.png'));

// файл с токеном создаётся при сборке из секрета GitHub; если его нет — пустой (токен вводится вручную)
const tgf=path.join(www,'tgtoken.js');if(!fs.existsSync(tgf))fs.writeFileSync(tgf,'');
