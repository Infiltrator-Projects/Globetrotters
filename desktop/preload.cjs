'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('globetrottersDesktop',Object.freeze({
 hostStart:options=>ipcRenderer.invoke('globetrotters:host-start',options),
 hostStatus:()=>ipcRenderer.invoke('globetrotters:host-status'),
 hostStop:()=>ipcRenderer.invoke('globetrotters:host-stop'),
 copyInvite:text=>ipcRenderer.invoke('globetrotters:copy-invite',text),
 resize:size=>ipcRenderer.invoke('globetrotters:resize',size),
 quit:()=>ipcRenderer.invoke('globetrotters:quit'),
 saveCheckpoint:text=>ipcRenderer.invoke('globetrotters:checkpoint-save',text),
 loadCheckpoint:()=>ipcRenderer.invoke('globetrotters:checkpoint-load'),
 exportSave:text=>ipcRenderer.invoke('globetrotters:export-save',text),
 importSave:()=>ipcRenderer.invoke('globetrotters:import-save')
}));
