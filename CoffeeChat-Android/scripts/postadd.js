// Запускается после `npx cap add android` и перед каждой сборкой: разрешения, иконки, окно ввода.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),main=path.join(root,'android','app','src','main');
const man=path.join(main,'AndroidManifest.xml');
if(!fs.existsSync(man)){console.error('Сначала выполните: npx cap add android');process.exit(1)}
let x=fs.readFileSync(man,'utf8');
const perms=['INTERNET','ACCESS_NETWORK_STATE','ACCESS_WIFI_STATE','CAMERA','RECORD_AUDIO','MODIFY_AUDIO_SETTINGS','POST_NOTIFICATIONS','VIBRATE','WAKE_LOCK','BLUETOOTH_CONNECT','FOREGROUND_SERVICE','FOREGROUND_SERVICE_DATA_SYNC','REQUEST_IGNORE_BATTERY_OPTIMIZATIONS','USE_FULL_SCREEN_INTENT'];
let add='';
for(const p of perms)if(!x.includes('android.permission.'+p+'"'))add+=`    <uses-permission android:name="android.permission.${p}" />\n`;
for(const f of ['camera','microphone'])if(!x.includes('android.hardware.'+f+'"'))add+=`    <uses-feature android:name="android.hardware.${f}" android:required="false" />\n`;
if(add)x=x.replace('<application',add+'    <application');
if(!x.includes('KeepAliveService'))x=x.replace('</application>','        <service android:name=".KeepAliveService" android:exported="false" android:foregroundServiceType="dataSync" />\n    </application>');
if(!x.includes('usesCleartextTraffic'))x=x.replace('<application','<application android:usesCleartextTraffic="true"');
if(!x.includes('screenOrientation'))x=x.replace('<activity','<activity android:screenOrientation="portrait"');
if(!x.includes('windowSoftInputMode'))x=x.replace('<activity','<activity android:windowSoftInputMode="adjustResize"');
fs.writeFileSync(man,x);
// иконки
const res=path.join(main,'res'),src=path.join(root,'res');
if(fs.existsSync(src)){
 fs.cpSync(src,res,{recursive:true});
 const vd=path.join(res,'values');fs.mkdirSync(vd,{recursive:true});
 fs.copyFileSync(path.join(src,'ic_launcher_background.xml'),path.join(vd,'ic_launcher_background.xml'));
 fs.rmSync(path.join(res,'ic_launcher_background.xml'),{force:true});
}
// свой плагин: громкая связь / динамик у уха
const jd=path.join(main,'java','local','coffeechat');fs.mkdirSync(jd,{recursive:true});
for(const f of ['CallAudioPlugin.java','KeepAlivePlugin.java','KeepAliveService.java','CcNotify.java','MqttWatch.java','MainActivity.java'])fs.copyFileSync(path.join(root,'native',f),path.join(jd,f));
// библиотека для «панели звонка» (NotificationCompat.CallStyle)
const gr=path.join(root,'android','app','build.gradle');let g=fs.readFileSync(gr,'utf8');
if(!g.includes('androidx.core:core:')){g=g.replace(/dependencies\s*\{/,'dependencies {\n    implementation "androidx.core:core:1.12.0"');fs.writeFileSync(gr,g)}
console.log('postadd: разрешения и иконки применены');
