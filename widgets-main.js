const {ipcMain,clipboard,dialog,shell,app}=require('electron');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');const exec=promisify(execFile);
function setupWidgets(getWin){
 let history=[],files=[],capture=false,last='';
 let loaded=false; const shelfPath=()=>path.join(app.getPath('userData'),'file-shelf-v09.json');
 async function loadShelf(){if(loaded)return;try{let a=JSON.parse(await fs.readFile(shelfPath(),'utf8'));if(Array.isArray(a))files=a.filter(x=>x&&typeof x.path==='string'&&path.isAbsolute(x.path)&&typeof x.name==='string').slice(0,30);}catch(e){if(e.code!=='ENOENT')throw e;}loaded=true;}
 async function saveShelf(){await fs.writeFile(shelfPath(),JSON.stringify(files,null,2));return files;}
 const maxClipboard=12000;
 function remember(){const text=clipboard.readText();if(text.trim()&&text.length<=maxClipboard&&text!==last){history=[{text,time:Date.now()},...history.filter(x=>x.text!==text)].slice(0,30)}last=text;return history;}
 setInterval(()=>{if(capture)try{remember()}catch{}},1000).unref();
 const check=event=>{const win=getWin();if(!win||win.isDestroyed()||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)throw Error('Notch only')};
 function handle(name,fn){ipcMain.handle('widget:'+name,async(event,arg)=>{check(event);if(name.startsWith('files-'))await loadShelf();return fn(arg)});}
 handle('clipboard-list',()=>({items:history,capture}));
 handle('clipboard-capture',()=>({items:remember(),capture}));
 handle('clipboard-toggle',v=>{capture=v===true;last=clipboard.readText();return {items:history,capture}});
 handle('clipboard-clear',()=>{history=[];last=clipboard.readText();return {items:history,capture}});
 handle('clipboard-copy',i=>{if(Number.isInteger(i)&&history[i]){clipboard.writeText(history[i].text);last=history[i].text;return true}return false});
 async function addFiles(paths){if(!Array.isArray(paths))return files;for(const p of paths.slice(0,30)){if(typeof p!=='string'||!path.isAbsolute(p)||p.length>32000)continue;try{const s=await fs.stat(p);if(!s.isFile()&&!s.isDirectory())continue;files=[{path:p,name:path.basename(p)||p,size:s.size,directory:s.isDirectory()},...files.filter(x=>x.path!==p)].slice(0,30)}catch{}}return saveShelf();}
 handle('files-list',()=>files);
 handle('files-add',addFiles);
 handle('files-choose',async()=>{const r=await dialog.showOpenDialog(getWin(),{properties:['openFile','multiSelections']});return r.canceled?files:addFiles(r.filePaths)});
 handle('files-remove',i=>{if(Number.isInteger(i)&&i>=0)files=files.filter((_,j)=>j!==i);return saveShelf()});
 handle('files-clear',()=>{files=[];return saveShelf()});
 handle('files-reveal',i=>{if(Number.isInteger(i)&&files[i])shell.showItemInFolder(files[i].path)});
 handle('files-copy',i=>{if(Number.isInteger(i)&&files[i])clipboard.writeText(files[i].path)});
 async function ps(script){const {stdout}=await exec('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:12000,maxBuffer:1024*1024});return JSON.parse(stdout.trim()||'[]')}
 handle('storage',async()=>{if(process.platform==='win32'){const data=await ps('@(Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3" | Select-Object DeviceID,VolumeName,Size,FreeSpace) | ConvertTo-Json -Compress');return [].concat(data||[]).filter(x=>Number(x.Size)>0).map(x=>({name:x.DeviceID,label:x.VolumeName||'',total:Number(x.Size),free:Number(x.FreeSpace)}))}const d=await fs.statfs(os.homedir());return [{name:os.homedir(),label:'Home volume',total:d.blocks*d.bsize,free:d.bavail*d.bsize}]});
 let netBusy=false;
 handle('network',async()=>{if(netBusy)throw Error('Network sample already running.');netBusy=true;try{const addresses=Object.entries(os.networkInterfaces()).flatMap(([name,items])=>items.filter(x=>!x.internal&&(x.family==='IPv4'||x.family===4)).map(x=>({name,address:x.address})));if(process.platform!=='win32')return {addresses,rates:[]};const script='$a=@(Get-NetAdapterStatistics | Select-Object Name,ReceivedBytes,SentBytes); $t=[Diagnostics.Stopwatch]::StartNew(); Start-Sleep -Milliseconds 1000; $b=@(Get-NetAdapterStatistics | Select-Object Name,ReceivedBytes,SentBytes); $s=$t.Elapsed.TotalSeconds; $r=@(foreach($n in $b){$o=$a | Where-Object Name -eq $n.Name | Select-Object -First 1; if($o){[PSCustomObject]@{name=$n.Name;down=[Math]::Max(0,([double]$n.ReceivedBytes-[double]$o.ReceivedBytes)/$s);up=[Math]::Max(0,([double]$n.SentBytes-[double]$o.SentBytes)/$s)}}}); ConvertTo-Json -InputObject $r -Compress';return {addresses,rates:[].concat(await ps(script)||[])};}finally{netBusy=false}});
 let aiBusy=false;
 async function ollama(endpoint,body){const res=await fetch('http://127.0.0.1:11434'+endpoint,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(body?120000:5000),redirect:'error'});if(!res.ok)throw Error('Ollama returned HTTP '+res.status);return res.json()}
 handle('ai-models',async()=>{const r=await ollama('/api/tags');return (r.models||[]).map(x=>x.name).filter(x=>typeof x==='string').slice(0,100)});
 handle('ai-chat',async arg=>{if(aiBusy)throw Error('A reply is already running.');if(!arg||typeof arg.model!=='string'||arg.model.length>200||!Array.isArray(arg.messages)||arg.messages.length>20)throw Error('Invalid request.');const messages=arg.messages.map(x=>{if(!['user','assistant'].includes(x.role)||typeof x.content!=='string'||x.content.length>16000)throw Error('Invalid message.');return {role:x.role,content:x.content}});aiBusy=true;try{const r=await ollama('/api/chat',{model:arg.model,messages,stream:false,options:{num_predict:512}});return String(r.message?.content||'No reply.').slice(0,16000)}finally{aiBusy=false}});
}
module.exports={setupWidgets};
