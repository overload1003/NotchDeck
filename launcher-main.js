const {app,ipcMain}=require('electron');
const {execFile,spawn}=require('node:child_process');
const {promisify}=require('node:util');
const fs=require('node:fs/promises'),path=require('node:path');
const exec=promisify(execFile);
function setupLauncher(getWin,isExpanded,getSettings){
 const file=()=>path.join(app.getPath('userData'),'launcher-v132.json');
 let catalog=new Map(),loaded=0,pending=null,queue=Promise.resolve(),prefs=null;
 async function read(){if(prefs)return prefs;try{const d=JSON.parse(await fs.readFile(file(),'utf8'));const safe=a=>Array.isArray(a)?[...new Set(a.filter(x=>typeof x==='string'&&x.length<=1024))]:[];prefs={pins:safe(d.pins).slice(0,100),recent:safe(d.recent).slice(0,12)}}catch{prefs={pins:[],recent:[]}}return prefs}
 function change(fn){const task=queue.then(async()=>{const old=await read(),next={pins:[...old.pins],recent:[...old.recent]};fn(next);await fs.writeFile(file(),JSON.stringify(next,null,2));prefs=next;return next});queue=task.catch(()=>{});return task}
 function handle(n,fn){ipcMain.handle('widget:launcher-'+n,(e,arg)=>{const w=getWin(),s=getSettings?.();const trusted=x=>x&&!x.isDestroyed()&&e.sender===x.webContents&&e.senderFrame===x.webContents.mainFrame;if(!(trusted(w)&&isExpanded())&&!(n==='list'&&trusted(s)))throw Error('Open the notch or app library first.');return fn(arg)})}
 async function scan(force=false){if(process.platform!=='win32')throw Error('App launcher requires Windows.');if(!force&&loaded&&Date.now()-loaded<300000)return;if(pending)return pending;pending=(async()=>{const code="[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); $ErrorActionPreference='Stop'; ConvertTo-Json -InputObject @(Get-StartApps | Select-Object Name,AppID) -Compress";const exe=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');const {stdout}=await exec(exe,['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(code,'utf16le').toString('base64')],{windowsHide:true,timeout:20000,maxBuffer:4*1024*1024});const rows=JSON.parse(stdout.trim());if(!Array.isArray(rows))throw Error('Unexpected Windows app list.');const next=new Map();for(const a of rows){if(typeof a.Name!=='string'||typeof a.AppID!=='string'||!a.Name.trim()||!a.AppID.trim()||a.AppID.length>1024||/[\x00-\x1f"]/.test(a.AppID))continue;next.set(a.AppID,{id:a.AppID,name:a.Name.trim().slice(0,160)})}catalog=next;loaded=Date.now()})();try{return await pending}finally{pending=null}}
 async function snapshot(){const d=await read();return {apps:[...catalog.values()].sort((a,b)=>a.name.localeCompare(b.name)),pins:d.pins.filter(id=>catalog.has(id)),recent:d.recent.filter(id=>catalog.has(id))}}
 handle('list',async force=>{await scan(force===true);return snapshot()});
 handle('pin',async id=>{if(!catalog.has(id))throw Error('App not found. Refresh the list.');await change(d=>{if(d.pins.includes(id))d.pins=d.pins.filter(x=>x!==id);else{if(d.pins.length>=100)throw Error('Maximum 100 favourites.');d.pins.push(id)}});return snapshot()});
 handle('clear-recent',async()=>{await change(d=>d.recent=[]);return snapshot()});
 handle('open',async id=>{await scan();if(!catalog.has(id))throw Error('App not found. Refresh the list.');const exe=path.join(process.env.SystemRoot||'C:\\Windows','explorer.exe');await new Promise((resolve,reject)=>{const p=spawn(exe,['shell:AppsFolder\\'+id],{detached:true,stdio:'ignore',windowsHide:false,shell:false});p.once('error',reject);p.once('spawn',()=>{p.unref();resolve()})});await change(d=>{d.recent=[id,...d.recent.filter(x=>x!==id)].slice(0,12)});return true});
}
module.exports={setupLauncher};
