'use strict';
const {app,BrowserWindow,Menu,dialog}=require('electron');
const path=require('node:path');
let gameWindow;
function createWindow(){
 gameWindow=new BrowserWindow({title:'Globetrotters',width:1600,height:1000,minWidth:900,minHeight:620,backgroundColor:'#0a1422',autoHideMenuBar:true,show:false,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,devTools:false}});
 const file=path.resolve(__dirname,'../playtest/Globetrotters.html');
 gameWindow.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 gameWindow.webContents.on('will-navigate',(event)=>event.preventDefault());
 gameWindow.webContents.session.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false));
 gameWindow.once('ready-to-show',()=>gameWindow.show());
 gameWindow.loadFile(file).catch(err=>{dialog.showErrorBox('Globetrotters could not start',err.message);app.quit();});
 gameWindow.on('closed',()=>{gameWindow=null;});
}
app.whenReady().then(()=>{Menu.setApplicationMenu(null);createWindow();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
