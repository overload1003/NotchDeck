const {app,ipcMain,dialog,shell}=require('electron');
const {execFile,spawn}=require('node:child_process');
const {promisify}=require('node:util');
const fs=require('node:fs/promises'),path=require('node:path');
const exec=promisify(execFile);
const {randomUUID}=require('node:crypto');
function setupV13(getWin,isExpanded,getConfig,record){
 const file=()=>path.join(app.getPath('userData'),'tools-v13.json');
 let data=null,queue=Promise.resolve();
 async function read(){if(data)return data;try{const d=JSON.parse(await fs.readFile(file(),'utf8'));data={actions:Array.isArray(d.actions)?d.actions:[],ssh:Array.isArray(d.ssh)?d.ssh:[]}}catch{data={actions:[],ssh:[]}}return data}
 function change(fn){const task=queue.then(async()=>{const old=await read(),next=JSON.parse(JSON.stringify(old));fn(next);await fs.writeFile(file(),JSON.stringify(next,null,2));data=next;return next});queue=task.catch(()=>{});return task}
 function handle(name,fn){ipcMain.handle('widget:'+name,async(e,arg)=>{const w=getWin();if(!w||w.isDestroyed()||e.sender!==w.webContents||e.senderFrame!==w.webContents.mainFrame||!isExpanded())throw Error('Open the notch first.');return fn(arg)})}
 const psExe=()=>path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
 const winOnly=()=>{if(process.platform!=='win32')throw Error('Windows only.')};
 async function ps(code,timeout=12000){winOnly();const {stdout}=await exec(psExe(),['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(code,'utf16le').toString('base64')],{windowsHide:true,timeout,maxBuffer:1024*1024});return stdout.trim()}
 function name(v){if(typeof v!=='string'||!v.trim())throw Error('Enter a name.');return v.trim().slice(0,60)}
 function item(list,id){const a=list.find(x=>x.id===id);if(!a)throw Error('Item not found.');return a}
 async function confirm(title,message,detail){return (await dialog.showMessageBox({type:'warning',title,message,detail,buttons:['Cancel','Continue'],defaultId:0,cancelId:0})).response===1}
 async function launch(exe,args){winOnly();return new Promise((resolve,reject)=>{const p=spawn(exe,args,{detached:true,stdio:'ignore',windowsHide:false,shell:false});p.once('error',reject);p.once('spawn',()=>{p.unref();resolve(true)})})}
 handle('actions-list',async()=> (await read()).actions);
 handle('actions-add',async a=>{const n=name(a?.name);if(a?.kind==='app'){const picked=await dialog.showOpenDialog({title:'Choose an application',properties:['openFile'],filters:[{name:'Windows application',extensions:['exe']}]});if(picked.canceled)return (await read()).actions;return (await change(d=>{if(d.actions.length>=30)throw Error('Maximum 30 actions.');d.actions.push({id:randomUUID(),name:n,kind:'app',target:picked.filePaths[0]})})).actions}
 if(a?.kind!=='command'||typeof a.target!=='string'||!a.target.trim()||a.target.length>8000)throw Error('Enter a PowerShell command.');return (await change(d=>{if(d.actions.length>=30)throw Error('Maximum 30 actions.');d.actions.push({id:randomUUID(),name:n,kind:'command',target:a.target})})).actions});
 handle('actions-remove',async id=>(await change(d=>{d.actions=d.actions.filter(x=>x.id!==id)})).actions);
 handle('actions-run',async id=>{winOnly();const a=item((await read()).actions,id);if(!await confirm('Run custom action','Run '+a.name+'?',a.target))return {cancelled:true};if(a.kind==='app'){if(!path.isAbsolute(a.target)||path.extname(a.target).toLowerCase()!=='.exe')throw Error('Invalid application path.');const error=await shell.openPath(a.target);if(error)throw Error(error);record('Action launched',a.name);return {output:'Application launched.'}}if(a.kind!=='command')throw Error('Invalid action.');const output=await ps(a.target,60000);record('Action completed',a.name);return {output:output.slice(-20000)||'Command completed.'}});
 handle('ssh-list',async()=> (await read()).ssh);
 handle('ssh-add',async a=>{const n=name(a?.name),user=String(a?.user||'').trim(),host=String(a?.host||'').trim(),port=Number(a?.port||22),kind=a?.kind==='netbird'?'netbird':'ssh';
 if(!/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,63}$/.test(user)||!(/^[A-Za-z0-9][A-Za-z0-9.-]{0,252}$/.test(host)||/^[0-9a-fA-F:]{2,45}$/.test(host)&&host.includes(':'))||!Number.isInteger(port)||port<1||port>65535)throw Error('Enter a valid user, hostname/IP and port.');if(kind==='netbird'&&port!==22)throw Error('NetBird profiles use the default port.');return (await change(d=>{if(d.ssh.length>=30)throw Error('Maximum 30 profiles.');d.ssh.push({id:randomUUID(),name:n,user,host,port,kind})})).ssh});
 handle('ssh-remove',async id=>(await change(d=>{d.ssh=d.ssh.filter(x=>x.id!==id)})).ssh);
 handle('ssh-connect',async id=>{const a=item((await read()).ssh,id);const exe=a.kind==='netbird'?'netbird.exe':'ssh.exe',args=a.kind==='netbird'?['ssh',a.user+'@'+a.host]:['-p',String(a.port),a.user+'@'+a.host];if(!await confirm('Connect to server','Connect to '+a.name+'?',exe+' '+args.join(' ')))return false;try{return await launch('wt.exe',[exe,...args])}catch{return launch(exe,args)}});
 handle('terminal-cmd',async()=>{try{return await launch('wt.exe',['cmd.exe'])}catch{return launch('cmd.exe',[])}});
 handle('notification-settings',()=>{winOnly();return shell.openExternal('ms-settings:notifications')});
 handle('audio-settings',async kind=>{winOnly();if(!['mixer','devices','microphone'].includes(kind))throw Error('Invalid settings page.');return shell.openExternal({mixer:'ms-settings:apps-volume',devices:'ms-settings:sound',microphone:'ms-settings:privacy-microphone'}[kind])});
 async function audio(action='List',payload={}){const script=await fs.readFile(path.join(__dirname,'audio-v13.ps1'),'utf8');const encoded=Buffer.from(JSON.stringify(payload),'utf8').toString('base64');return JSON.parse(await ps('& {\n'+script+'\n} -Action '+action+" -Payload '"+encoded+"'"))}
 handle('audio-list',()=>audio());
 handle('audio-set',async a=>{if(!a||typeof a.id!=='string'||a.id.length>2000||!['volume','mute'].includes(a.property)||!Number.isInteger(a.value)||a.value<0||a.value>100||(a.property==='mute'&&a.value>1))throw Error('Invalid audio setting.');const rows=await audio('Set',a);if(a.id==='output'){const row=rows.find(x=>x.id==='output');if(row)record('Volume',row.muted?'Muted':row.volume+'%')}return rows});
 let mediaBusy=false,lastMedia=null;
 async function mediaTick(){const c=getConfig();if(mediaBusy||!c?.dynamicActivities||!c?.activityMedia||!c?.popups||c.show==='off'||process.platform!=='win32'){lastMedia=null;return}mediaBusy=true;try{const script=await fs.readFile(path.join(__dirname,'media-status.ps1'),'utf8');const d=JSON.parse(await ps(script));if(d.available&&d.playback==='Playing'){const k=[d.app,d.title,d.artist].join('|');if(lastMedia!==null&&lastMedia!==k&&getConfig().activityMedia&&getConfig().dynamicActivities&&getConfig().popups)record('Now playing',[d.title,d.artist].filter(Boolean).join(' · '));lastMedia=k}else lastMedia=''}catch{}finally{mediaBusy=false}}
 function start(){setInterval(mediaTick,12000)}
 return {start};
}
module.exports={setupV13};
