/* Run in Electron with fake preload: verifies actual renderer DOM, no OS actions. */
const {app,BrowserWindow}=require('electron');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs'),os=require('node:os');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'notchdeck-ui-test-')));
app.on('window-all-closed',()=>{});
app.disableHardwareAcceleration();
const watchdog=setTimeout(()=>{console.error('UI smoke test timed out');app.exit(1)},45000);
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function open(file,width,height){
 const w=new BrowserWindow({width,height,useContentSize:true,show:false,frame:false,webPreferences:{preload:path.join(__dirname,'ui-fixtures.test.js'),contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
 await w.loadFile(path.join(__dirname,file));await wait(200);return w;
}
app.whenReady().then(async()=>{
 const w=await open('index.html',792,776);
 const report=await w.webContents.executeJavaScript(`(async()=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const ids=Object.keys(Layout.names),results=[];
 if(!document.querySelector('.direct-app'))throw Error('Direct app tile was not rendered');
 for(const id of ids){
   closePanel();openWidgetById(id);await wait(130);
   const panel=document.getElementById('panel'),body=document.getElementById('panelBody');
   const expected=id==='shortcuts'?'links':id;
   if(panel.hidden||panel.dataset.widget!==expected||!body.children.length)throw Error('Panel failed: '+id);
   if(!document.querySelector('#panelIcon svg'))throw Error('Missing panel icon: '+id);
   if(body.scrollHeight>body.clientHeight&&getComputedStyle(body).overflowY==='hidden')throw Error('Clipped panel: '+id);
   results.push(id);
 }
 closePanel();terminalPanel();await wait(250);
 const field=document.getElementById('termInput'),body=document.getElementById('panelBody');
 if(!field||document.getElementById('termStatus').textContent!=='Ready')throw Error('Terminal did not initialise');
 if(field.getBoundingClientRect().bottom>body.getBoundingClientRect().bottom+1)throw Error('Terminal input does not fit at normal window size');
 closePanel();widgetPanel('discord');await wait(200);
 const tabs=[...document.querySelectorAll('.ui-tabs button')];if(tabs.length!==3)throw Error('Discord tabs missing');
 tabs[1].click();if(tabs[1].getAttribute('aria-pressed')!=='true')throw Error('Discord channel tab not selected');
 return results;
 })()`);
 assert.equal(report.length,28);console.log('Widget panels checked:',report.join(', '));
 w.destroy();
 const s=await open('settings.html',1150,790);
 const result=await s.webContents.executeJavaScript(`(async()=>{
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const tabs=[...document.querySelectorAll('[data-tab]')];for(const b of tabs){b.click();if(document.querySelector('[data-view="'+b.dataset.tab+'"]').hidden)throw Error('Settings tab failed: '+b.dataset.tab)}
 tabs[0].click();const apps=[...document.querySelectorAll('#libraryCategories button')].find(b=>b.textContent==='Apps');if(!apps)throw Error('App library missing');apps.click();await wait(250);if(!document.getElementById('library').textContent.includes('Other App'))throw Error('Installed app library did not load');return tabs.length;
 })()`);
 assert.equal(result,7);console.log('Settings views and app library checked.');
 s.destroy();clearTimeout(watchdog);app.exit(0);
}).catch(e=>{console.error(e);clearTimeout(watchdog);app.exit(1)});
