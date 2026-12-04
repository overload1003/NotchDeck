const {ipcMain}=require('electron');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const exec=promisify(execFile);
function setupRelease(getWin,expanded,onRecord=()=>{}){
 let activity=[],cache=null,stamp=0,pending=null;
 function record(title,body){const event={title:String(title).slice(0,120),body:String(body).slice(0,300),time:Date.now()};activity.unshift(event);onRecord(event);activity=activity.slice(0,60);const w=getWin();if(w&&!w.isDestroyed())w.webContents.send('activity-count',activity.length);}
 function handle(name,fn){ipcMain.handle('widget:'+name,(e,arg)=>{let w=getWin();if(!w||w.isDestroyed()||e.sender!==w.webContents||e.senderFrame!==w.webContents.mainFrame||!expanded())throw Error('Open the notch first.');return fn(arg)});}
 handle('activity-list',()=>activity);handle('activity-clear',()=>{activity=[];const w=getWin();if(w&&!w.isDestroyed())w.webContents.send('activity-count',0);return activity});
 async function gpu(){if(process.platform!=='win32')return {available:false,reason:'Windows only'};if(cache&&Date.now()-stamp<4000)return cache;if(pending)return pending;pending=(async()=>{try{let {stdout}=await exec('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$g=@(Get-CimInstance Win32_VideoController | Select-Object Name,DriverVersion); $u=$null; try { $s=(Get-Counter '\\GPU Engine(*)\\Utilization Percentage' -ErrorAction Stop).CounterSamples; $eng=@($s | Group-Object { $_.InstanceName -replace '^pid_\\d+_', '' } | ForEach-Object { ($_.Group | Measure-Object CookedValue -Sum).Sum }); if($eng.Count){$u=[Math]::Round([Math]::Min(100,($eng | Measure-Object -Maximum).Maximum))} } catch {}; @{adapters=$g;usage=$u} | ConvertTo-Json -Depth 4 -Compress"],{timeout:10000,windowsHide:true,maxBuffer:1024*1024});let d=JSON.parse(stdout.trim());return {available:true,adapters:d.adapters||[],usage:typeof d.usage==='number'?d.usage:null};}catch(e){return {available:false,reason:'GPU counters unavailable on this PC.'}}})();try{cache=await pending;stamp=Date.now();return cache}finally{pending=null}}
 handle('gpu-status',gpu);
 return {record};
}
module.exports={setupRelease};
