const {spawn}=require('node:child_process');
const {randomBytes}=require('node:crypto');
const {createInterface}=require('node:readline');
const os=require('node:os');
const path=require('node:path');

// Local, user-initiated PowerShell session. No elevation, network service or PTY.
function createTerminal(send){
  let child=null,busy=false,ready=false,cwd=os.homedir(),output='';
  const limit=100000;
  function update(text){if(text){output=(output+text).slice(-limit);send({type:'output',text});}}
  function status(){send({type:'status',busy,ready,cwd,running:!!child});}
  function snapshot(){return {output,busy,ready,cwd,running:!!child};}
  function start(){
    if(child)return snapshot();
    if(process.platform!=='win32')throw new Error('This terminal is designed for Windows.');
    const marker='NOTCH_'+randomBytes(16).toString('hex')+'_';
    const script=`[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
$OutputEncoding = [Console]::OutputEncoding
$ProgressPreference = 'SilentlyContinue'
function __NotchPrompt { [Console]::WriteLine(); [Console]::WriteLine('${marker}' + [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes((Get-Location).Path))) }
__NotchPrompt
while ($null -ne ($__notchLine = [Console]::ReadLine())) {
  try { $__notchCmd = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($__notchLine)); Invoke-Expression $__notchCmd | Out-Default } catch { [Console]::Error.WriteLine($_.ToString()) }
  __NotchPrompt
}`;
    const exe=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
    const p=spawn(exe,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{cwd:os.homedir(),windowsHide:true,stdio:['pipe','pipe','pipe']});
    child=p;busy=true;ready=false;cwd=os.homedir();update('Windows PowerShell\n');status();
    const lines=createInterface({input:p.stdout,crlfDelay:Infinity});
    lines.on('line',line=>{if(child!==p)return;if(line.startsWith(marker)){try{cwd=Buffer.from(line.slice(marker.length),'base64').toString('utf8')}catch{}busy=false;ready=true;status()}else update(line+'\n')});
    p.stderr.setEncoding('utf8');p.stderr.on('data',v=>{if(child===p)update(v)});
    p.stdin.on('error',()=>{});
    p.on('error',e=>{if(child!==p)return;update('\n[PowerShell error: '+e.message+']\n');child=null;busy=false;ready=false;status()});
    p.on('close',code=>{if(child!==p)return;child=null;busy=false;ready=false;update('\n[Session ended: '+code+']\n');status()});
    return snapshot();
  }
  function run(command){if(typeof command!=='string'||!command.trim()||command.length>8192||/[\r\n]/.test(command))throw new Error('Enter one command, up to 8192 characters.');if(!child||busy||!ready)throw new Error('PowerShell is not ready.');busy=true;update('PS '+cwd+'> '+command+'\n');status();child.stdin.write(Buffer.from(command,'utf8').toString('base64')+'\n');return snapshot();}
  function stop(){const p=child;child=null;busy=false;ready=false;if(p){p.stdin.destroy();try{p.kill()}catch{}update('\n[Session stopped. Child applications may remain open.]\n')}status();return snapshot();}
  function clear(){output='';return snapshot();}
  return {start,run,stop,clear,snapshot};
}
module.exports={createTerminal};
