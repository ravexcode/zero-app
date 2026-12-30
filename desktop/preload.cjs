const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('zeroDesktop',{
 request: req=>ipcRenderer.invoke('zero:request',req),
 load:()=>ipcRenderer.invoke('zero:load'),
 save:data=>ipcRenderer.invoke('zero:save',data),
 open:url=>ipcRenderer.invoke('zero:open',url)
});
