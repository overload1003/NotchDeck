const {app,ipcMain}=require('electron');
const fs=require('node:fs'),path=require('node:path');
function setupUpdater(getSettings,getConfig,onReady,onInstalling){let updater=null,available=false,downloaded=false,busy=false,configured=false;
let current={version:app.getVersion(),configured:false,phase:'disabled',title:'Updates not configured',detail:'Build the installer with a trusted HTTPS release feed to enable updates.',percent:0};
function set(phase,title,detail='',extra={}){current={...current,configured,phase,title,detail,...extra};const w=getSettings();if(w&&!w.isDestroyed())w.webContents.send('update-state',current);return current;}
function fail(e){busy=false;available=false;downloaded=false;set('error','Update unavailable',String(e?.message||e).slice(0,450));}
async function check(){if(!configured||busy||downloaded)return current;busy=true;available=false;set('checking','Checking for updates…','Contacting your release feed.');try{await updater.checkForUpdates();}catch(e){fail(e)}finally{if(current.phase!=='downloading')busy=false}return current;}
async function download(){if(!configured||!available||busy||downloaded)return current;busy=true;set('downloading','Downloading update…','The installer is being downloaded and verified.',{percent:0});try{await updater.downloadUpdate();}catch(e){fail(e)}finally{busy=false}return current;}
function init(){if(!app.isPackaged||process.platform!=='win32'){set('disabled','Updates unavailable in development mode','Install the packaged Windows version to use updates.');return;}if(!fs.existsSync(path.join(process.resourcesPath,'app-update.yml'))){set('disabled','Updates not configured','No release feed was included in this build. See UPDATE-HOSTING.txt in the source package.');return;}try{updater=require('electron-updater').autoUpdater;updater.autoDownload=false;updater.autoInstallOnAppQuit=false;updater.allowDowngrade=false;updater.allowPrerelease=false;configured=true;
updater.on('checking-for-update',()=>set('checking','Checking for updates…','Contacting your release feed.'));
updater.on('update-available',info=>{available=true;busy=false;set('available','Update '+info.version+' available','Download it now, or enable automatic downloads.',{nextVersion:info.version});if(getConfig().autoUpdates!==false)void download()});
updater.on('update-not-available',()=>{busy=false;set('current','You’re up to date','Version '+app.getVersion()+' is the latest available release.')});
updater.on('download-progress',p=>set('downloading','Downloading update…',Math.round(p.percent)+'% downloaded',{percent:Math.min(100,Math.max(0,p.percent))}));
updater.on('update-downloaded',info=>{downloaded=true;busy=false;set('downloaded','Update '+info.version+' ready','Restart Notch Deck to install the downloaded update.',{percent:100});onReady(info.version)});
updater.on('error',fail);set('idle','Ready to check','Automatic checks run on launch and every six hours.');setTimeout(()=>{if(getConfig().autoUpdates!==false)void check()},5000);setInterval(()=>{if(getConfig().autoUpdates!==false)void check()},6*60*60*1000);
}catch(e){configured=false;fail(e)}}
function handle(name,fn){ipcMain.handle('update:'+name,(e)=>{const w=getSettings();if(!w||w.isDestroyed()||e.sender!==w.webContents||e.senderFrame!==w.webContents.mainFrame)throw Error('Updates are only available in Settings.');return fn()})}
handle('state',()=>current);handle('check',check);handle('download',download);handle('install',()=>{if(!configured||!downloaded)throw Error('No verified download is ready.');set('installing','Installing update…','Notch Deck will close and restart.');onInstalling();updater.quitAndInstall(false,true);return current});return {init};}
module.exports={setupUpdater};
