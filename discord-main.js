const {app,ipcMain,shell}=require('electron');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs/promises'),path=require('node:path'),net=require('node:net');
const exec=promisify(execFile);
function setupDiscord(getWin,expanded){
 const file=()=>path.join(app.getPath('userData'),'discord-v14.json');
 let queue=Promise.resolve(),rpc=null,generation=0;
 async function read(){try{const d=JSON.parse(await fs.readFile(file(),'utf8'));return {appId:typeof d.appId==='string'?d.appId:'',links:Array.isArray(d.links)?d.links:[]}}catch{return {appId:'',links:[]}}}
 function change(fn){const task=queue.then(async()=>{const d=await read();fn(d);await fs.writeFile(file(),JSON.stringify(d,null,2));return d});queue=task.catch(()=>{});return task}
 function handle(n,fn){ipcMain.handle('widget:discord-'+n,async(e,arg)=>{const w=getWin();if(!w||w.isDestroyed()||e.sender!==w.webContents||e.senderFrame!==w.webContents.mainFrame||!expanded())throw Error('Open the notch first.');return fn(arg)})}
 const ps=async code=>{if(process.platform!=='win32')throw Error('Windows only.');const {stdout}=await exec('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(code,'utf16le').toString('base64')],{windowsHide:true,timeout:10000,maxBuffer:1024*1024});return stdout.trim()};
 async function running(){return (await ps("if(Get-Process -Name Discord,DiscordPTB,DiscordCanary -ErrorAction SilentlyContinue){'yes'}")).trim()==='yes'}
 function frame(op,payload){const b=Buffer.from(JSON.stringify(payload),'utf8'),h=Buffer.alloc(8);h.writeUInt32LE(op,0);h.writeUInt32LE(b.length,4);return Buffer.concat([h,b])}
 function close(){generation++;const old=rpc;rpc=null;if(old)old.destroy()}
 function connectPipe(i,appId,activity,attempt){return new Promise((resolve,reject)=>{
  const socket=net.createConnection('\\\\.\\pipe\\discord-ipc-'+i);let buffer=Buffer.alloc(0),settled=false,nonce=randomUUID();
  const timer=setTimeout(()=>fail(Error('Discord RPC timed out')),2200);
  function fail(e){if(settled)return;settled=true;clearTimeout(timer);socket.destroy();reject(e)}
  socket.on('error',fail);socket.on('close',()=>{if(rpc===socket)rpc=null;fail(Error('Discord RPC closed'))});
  socket.on('connect',()=>socket.write(frame(0,{v:1,client_id:appId})));
  socket.on('data',chunk=>{buffer=Buffer.concat([buffer,chunk]);while(buffer.length>=8){const op=buffer.readUInt32LE(0),len=buffer.readUInt32LE(4);if(len>1024*1024){socket.destroy();fail(Error('Invalid Discord frame'));return}if(buffer.length<8+len)return;const body=buffer.subarray(8,8+len);buffer=buffer.subarray(8+len);if(op===3){const h=Buffer.alloc(8);h.writeUInt32LE(4,0);h.writeUInt32LE(len,4);socket.write(Buffer.concat([h,body]));continue}if(op===2){socket.destroy();fail(Error('Discord rejected the connection'));return}if(op!==1)continue;let data;try{data=JSON.parse(body.toString('utf8'))}catch{continue}if(data.evt==='READY'&&!settled){socket.write(frame(1,{cmd:'SET_ACTIVITY',nonce,args:{pid:process.pid,activity}}));continue}if(!settled&&(data.nonce===nonce||data.evt==='ERROR')){if(data.evt==='ERROR'){fail(Error(String(data.data?.message||'Discord rejected presence').slice(0,200)));return}if(attempt!==generation){fail(Error('Presence cancelled'));return}settled=true;clearTimeout(timer);rpc=socket;resolve(true)}}});
 })}
 async function presence(activity){const d=await read();if(!/^\d{17,22}$/.test(d.appId))throw Error('Set your Discord application ID first.');close();const attempt=generation;let last;for(let i=0;i<10;i++){if(attempt!==generation)throw Error('Presence cancelled');try{await connectPipe(i,d.appId,activity,attempt);return true}catch(e){last=e}}throw Error('Could not connect to Discord: '+(last?.message||'Open the desktop client'))}
 handle('status',async()=>({running:await running(),connected:!!rpc,...await read()}));
 handle('open',()=>shell.openExternal('discord://-/channels/@me'));
 handle('portal',()=>shell.openExternal('https://discord.com/developers/applications'));
 handle('key',async key=>{const map={mute:77,deafen:68};if(!Object.hasOwn(map,key))throw Error('Invalid shortcut.');if(!await running())throw Error('Open Discord desktop first.');await ps('Add-Type -TypeDefinition \'using System.Runtime.InteropServices; public class DeckDiscordKeys { [DllImport("user32.dll")] public static extern void keybd_event(byte k,byte s,uint f,System.UIntPtr e); }\'; $keys=@(17,16,'+map[key]+'); foreach($k in $keys){[DeckDiscordKeys]::keybd_event([byte]$k,0,0,[UIntPtr]::Zero)}; Start-Sleep -Milliseconds 50; [array]::Reverse($keys); foreach($k in $keys){[DeckDiscordKeys]::keybd_event([byte]$k,0,2,[UIntPtr]::Zero)}');return true});
 handle('save-id',async id=>{id=String(id||'').trim();if(id&&!/^\d{17,22}$/.test(id))throw Error('Enter the Application ID, not a token.');close();return change(d=>d.appId=id)});
 handle('presence',async a=>{const details=String(a?.details||'').trim(),state=String(a?.state||'').trim();if(details.length<2||details.length>128||state.length>128)throw Error('Enter 2–128 characters of activity text.');return presence({type:0,details,...(state.length>=2?{state}:{}),timestamps:{start:Math.floor(Date.now()/1000)},instance:false})});
 handle('clear',async()=>{if(rpc)await presence(null).catch(e=>{close();throw e});close();return true});
 handle('add-link',async a=>{const name=String(a?.name||'').trim().slice(0,60),url=String(a?.url||'').trim();if(!name||!/^https:\/\/(?:www\.)?discord\.com\/channels\/(?:@me|\d{17,22})\/\d{17,22}(?:\/\d{17,22})?\/?$/.test(url))throw Error('Enter a name and a Discord channel link.');return change(d=>{if(d.links.length>=24)throw Error('Maximum 24 shortcuts.');d.links.push({id:randomUUID(),name,url})})});
 handle('remove-link',id=>change(d=>d.links=d.links.filter(x=>x.id!==id)));
 handle('open-link',async id=>{const a=(await read()).links.find(x=>x.id===id);if(!a||!/^https:\/\/(?:www\.)?discord\.com\/channels\/(?:@me|\d{17,22})\/\d{17,22}(?:\/\d{17,22})?\/?$/.test(a.url))throw Error('Invalid link.');return shell.openExternal('discord://-'+new URL(a.url).pathname)});
 return {close};
}
module.exports={setupDiscord};
