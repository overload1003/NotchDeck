const {ipcMain,app,dialog,shell}=require('electron');
const {execFile,spawn}=require('node:child_process');
const {promisify}=require('node:util');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const run=promisify(execFile);
function setupControls(getWin,isExpanded){
 const winOnly=()=>{if(process.platform!=='win32')throw Error('This control requires Windows.');};
 function handle(name,fn){ipcMain.handle('widget:'+name,async(e,arg)=>{const w=getWin();if(!w||w.isDestroyed()||e.sender!==w.webContents||e.senderFrame!==w.webContents.mainFrame||!isExpanded())throw Error('Open the notch first.');return fn(arg);});}
 async function command(exe,args,timeout=12000){try{return (await run(exe,args,{windowsHide:true,timeout,maxBuffer:1024*1024})).stdout.trim()}catch(e){throw Error((e.stderr||e.message||'Command failed').toString().slice(0,1500))}}
 const ps=s=>command('powershell.exe',['-NoProfile','-NonInteractive','-Command',s]);
 const keys={previous:177,next:176,toggle:179,mute:173,down:174,up:175};
 handle('media-key',async k=>{winOnly();if(!Object.hasOwn(keys,k))throw Error('Unknown key');await ps(`Add-Type -TypeDefinition 'using System.Runtime.InteropServices; public class NotchKeys { [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, System.UIntPtr e); }'; [NotchKeys]::keybd_event(${keys[k]},0,0,[UIntPtr]::Zero); [NotchKeys]::keybd_event(${keys[k]},0,2,[UIntPtr]::Zero)`);return true});
 handle('media-status',async()=>{winOnly();const s=await ps(await fs.readFile(path.join(__dirname,'media-status.ps1'),'utf8'));return JSON.parse(s||'{}')});
 handle('audio-mixer',()=>{winOnly();return shell.openExternal('ms-settings:apps-volume')});
 const serverFile=()=>path.join(app.getPath('userData'),'servers-v07.json');
 async function servers(){try{const a=JSON.parse(await fs.readFile(serverFile(),'utf8'));return Array.isArray(a)?a:[]}catch{return []}}
 async function store(a){await fs.writeFile(serverFile(),JSON.stringify(a,null,2));return a}
 handle('servers-list',servers);
 handle('servers-add',async a=>{if(!a||typeof a.name!=='string'||typeof a.url!=='string')throw Error('Enter a name and URL.');const u=new URL(a.url);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.hash)throw Error('Use an HTTP(S) URL without credentials or fragment.');const items=await servers();if(items.length>=12)throw Error('Maximum 12 services.');return store([...items,{name:a.name.trim().slice(0,60)||u.hostname,url:u.href}])});
 handle('servers-remove',async i=>{const a=await servers();return store(a.filter((_,j)=>j!==i))});
 handle('servers-open',async i=>{const a=await servers(),v=a[i];if(Number.isInteger(i)&&v&&/^https?:\/\//i.test(v.url))return shell.openExternal(v.url)});
 handle('servers-check',async()=>Promise.all((await servers()).map(async v=>{let start=Date.now();try{let r=await fetch(v.url,{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(6000)});return {...v,status:r.status,ms:Date.now()-start}}catch(e){return {...v,status:0,error:e.cause?.code||e.message}}})));
 handle('netbird-status',async()=>({status:await command('netbird',['status','-d'])}));
 function launchShell(exe,args=[]){winOnly();const child=spawn(exe,args,{detached:true,stdio:'ignore',windowsHide:false});return new Promise((resolve,reject)=>{child.once('error',reject);child.once('spawn',()=>{child.unref();resolve(true)})})}
 // Start a visible native console using a fixed executable and no interpolated shell code.
 handle('native-terminal',async()=>{winOnly();try{return await launchShell('wt.exe',['powershell.exe','-NoLogo'])}catch{return launchShell('powershell.exe',['-NoLogo','-NoExit'])}});
 handle('netbird-terminal',async()=>{winOnly();try{return await launchShell('wt.exe',['powershell.exe','-NoLogo'])}catch{return launchShell('powershell.exe',['-NoLogo','-NoExit'])}});
 handle('docker-list',async()=>{const out=await command('docker',['ps','-a','--format','{{json .}}']);return out?out.split(/\r?\n/).map(x=>JSON.parse(x)).map(x=>({id:x.ID,name:x.Names,state:x.State,status:x.Status,image:x.Image})):[]});
 handle('docker-action',async a=>{if(!a||!['start','stop','restart'].includes(a.action)||typeof a.id!=='string'||!/^[a-f0-9]{12,64}$/i.test(a.id))throw Error('Invalid container action.');const result=await dialog.showMessageBox({type:'warning',buttons:['Cancel',a.action[0].toUpperCase()+a.action.slice(1)],defaultId:0,cancelId:0,title:'Docker action',message:`${a.action} container ${a.id}?`,detail:'This affects the Docker context currently selected in your CLI.'});if(result.response!==1)return 'Cancelled';return command('docker',[a.action,a.id],30000)});
 handle('power-action',async a=>{winOnly();if(!['lock','sleep','restart','shutdown','cancel'].includes(a))throw Error('Invalid power action.');if(a==='lock')return command('rundll32.exe',['user32.dll,LockWorkStation']);if(a==='cancel')return command('shutdown.exe',['/a']);const r=await dialog.showMessageBox({type:'warning',buttons:['Cancel','Continue'],defaultId:0,cancelId:0,title:'Power control',message:`${a[0].toUpperCase()+a.slice(1)} this PC?`,detail:a==='sleep'?'The computer may suspend immediately.':'Windows will schedule this action in 60 seconds. Save your work. You can cancel it from the Power tile.'});if(r.response!==1)return 'Cancelled';if(a==='sleep')return ps("Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Application]::SetSuspendState([System.Windows.Forms.PowerState]::Suspend,$false,$false)");return command('shutdown.exe',[a==='restart'?'/r':'/s','/t','60']);});
}
module.exports={setupControls};
