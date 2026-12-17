const {contextBridge, ipcRenderer} = require('electron');

contextBridge.exposeInMainWorld('BoosterFireDesktop', {
  isDesktop: true,
  platform: process.platform,
  runCmd: (script, requireAdmin = true) =>
    ipcRenderer.invoke('bf:run-cmd', {script, requireAdmin}),
  pickFolder: () => ipcRenderer.invoke('bf:pick-folder'),
  pickFile: () => ipcRenderer.invoke('bf:pick-file'),
});
