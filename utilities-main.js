const {app,ipcMain}=require('electron');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {execFile}=require('node:child_process');const {promisify}=require('node:util');const exec=promisify(execFile);
function setupUtilities(getWin,expanded){
 function handle(name,fn){ipcMain.handle('widget:'+name,async(e,arg)=>{let w=getWin();if(!w||w.isDestroyed()||e.sender!==w.webContents||e.senderFrame!==w.webContents.mainFrame||!expanded())throw Error('Open the notch first.');return fn(arg)})}
 const file=()=>path.join(app.getPath('userData'),'tasks-v09.json');
 handle('tasks-read',async()=>{try{let a=JSON.parse(await fs.readFile(file(),'utf8'));return Array.isArray(a)?a:[]}catch(e){if(e.code==='ENOENT')return [];throw e}});
 handle('tasks-save',async a=>{if(!Array.isArray(a)||a.length>100)throw Error('Maximum 100 tasks.');let tasks=a.map(x=>{if(!x||typeof x.text!=='string'||!x.text.trim()||x.text.length>300||typeof x.done!=='boolean')throw Error('Invalid task.');return {text:x.text.trim(),done:x.done}});await fs.writeFile(file(),JSON.stringify(tasks,null,2));return tasks});
 handle('device-info',()=>({name:os.hostname(),platform:os.type(),release:os.release(),arch:os.arch(),cpu:os.cpus()[0]?.model||'Unknown',cores:os.cpus().length,memory:os.totalmem(),uptime:os.uptime()}));
 handle('processes-list',async()=>{if(process.platform!=='win32')throw Error('Windows only.');const {stdout}=await exec('powershell.exe',['-NoProfile','-NonInteractive','-Command',"ConvertTo-Json -InputObject @(Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 100 Id,ProcessName,WorkingSet64,CPU) -Compress"],{windowsHide:true,timeout:12000,maxBuffer:1024*1024});return [].concat(JSON.parse(stdout.trim()||'[]')).map(x=>({pid:x.Id,name:x.ProcessName,ram:x.WorkingSet64,cpu:x.CPU}))});
}
module.exports={setupUtilities};
