const {app,BrowserWindow,ipcMain,protocol,net,safeStorage,shell}=require('electron');
const path=require('node:path');
const fs=require('node:fs/promises');
const {pathToFileURL}=require('node:url');
const ORIGIN='https://zero.ravexcode.com';
protocol.registerSchemesAsPrivileged([{scheme:'zero',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
let main;
const sessionPath=()=>path.join(app.getPath('userData'),'session.enc');
const trusted=event=>{if(!main||event.sender!==main.webContents||!event.senderFrame?.url.startsWith('zero://app/'))throw Error('Untrusted sender');};
const secure=()=>safeStorage.isEncryptionAvailable() && safeStorage.getSelectedStorageBackend()!=='basic_text';
app.whenReady().then(async()=>{
 const root=path.resolve(__dirname,'../dist');
 protocol.handle('zero',async req=>{
   const url=new URL(req.url);
   if(url.hostname!=='app')return new Response('Not found',{status:404});
   const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
   if(!file.startsWith(root+path.sep))return new Response('Forbidden',{status:403});
   const stat=await fs.stat(file).catch(()=>null);
   if(!stat?.isFile())return new Response('Not found',{status:404});
   const response=await net.fetch(pathToFileURL(file).href);
   if(file.endsWith('.html')){
     const headers=new Headers(response.headers);
     headers.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-src 'none'");
     return new Response(response.body,{status:response.status,headers});
   }
   return response;
 });
 ipcMain.handle('zero:request',async(event,req)=>{
  trusted(event);
  const url=new URL(req.path,ORIGIN);
  if(url.origin!==ORIGIN||!url.pathname.startsWith('/api/')||!['GET','POST','PUT','PATCH','DELETE'].includes(req.method))throw Error('Invalid API request');
  const response=await net.fetch(url.href,{method:req.method,redirect:'error',headers:{'Content-Type':'application/json',...(req.token?{Authorization:req.token}:{})},body:req.body===undefined?undefined:JSON.stringify(req.body)});
  return {status:response.status,data:await response.json().catch(()=>({message:'Invalid server response'}))};
 });
 ipcMain.handle('zero:load',async(event)=>{trusted(event);if(!secure())return null;try{return safeStorage.decryptString(await fs.readFile(sessionPath()));}catch{return null;}});
 ipcMain.handle('zero:save',async(event,data)=>{trusted(event);if(data===null){await fs.rm(sessionPath(),{force:true});return;}if(typeof data!=='string'||data.length>100000)throw Error('Invalid session');if(!secure())return;await fs.writeFile(sessionPath(),safeStorage.encryptString(data),{mode:0o600});});
 ipcMain.handle('zero:open',async(event,url)=>{
  trusted(event);
  const target=new URL(String(url));
  const host=target.hostname.toLowerCase();
  const allowed=target.protocol==='https:'&&(host==='github.com'||host.endsWith('.github.com')||host==='zero.ravexcode.com'||host==='slack.com'||host.endsWith('.slack.com'));
  if(!allowed)throw Error('Blocked external URL');
  await shell.openExternal(target.href);
 });
 main=new BrowserWindow({width:1280,height:850,minWidth:390,minHeight:580,backgroundColor:'#000000',title:'Zero',autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}});
 main.webContents.setWindowOpenHandler(({url})=>{try{const target=new URL(url);const host=target.hostname.toLowerCase();if(target.protocol==='https:'&&(host==='github.com'||host.endsWith('.github.com')||host==='zero.ravexcode.com'||host==='slack.com'||host.endsWith('.slack.com')))void shell.openExternal(target.href);}catch{}return {action:'deny'};});
 main.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith('zero://app/'))event.preventDefault();});
 main.webContents.session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
 await main.loadURL('zero://app/');
});
app.on('window-all-closed',()=>app.quit());
