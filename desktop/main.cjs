'use strict';
const {app,BrowserWindow,Menu,dialog,ipcMain,screen}=require('electron');
const path=require('node:path');
const fs=require('node:fs/promises');
const MAX_SAVE=8*1024*1024;
let saveChain=Promise.resolve();
// Isolate automated packaged-app tests from existing user saves.
if(process.env.GLOBETROTTERS_TEST_PROFILE){app.setPath('userData',path.resolve(process.env.GLOBETROTTERS_TEST_PROFILE));}

function validateSave(text){if(typeof text!=='string'||Buffer.byteLength(text,'utf8')>MAX_SAVE)throw Error('Invalid or oversized save');const state=JSON.parse(text);if(!state||state.v!==2||!Array.isArray(state.players)||state.players.length<2||state.players.length>6)throw Error('Not a Globetrotters save');return text;}
async function atomicSave(file,text){validateSave(text);await fs.mkdir(path.dirname(file),{recursive:true});const temp=file+'.tmp';try{await fs.writeFile(temp,text,{mode:0o600});await fs.rename(temp,file);}finally{await fs.rm(temp,{force:true}).catch(()=>{});}}
function checkpointPath(){return path.join(app.getPath('userData'),'journey.json');}
async function readSave(file){const stat=await fs.stat(file);if(!stat.isFile()||stat.size>MAX_SAVE)throw Error('Invalid or oversized save');return validateSave(await fs.readFile(file,'utf8'));}
let gameWindow;
function createWindow(){
 gameWindow=new BrowserWindow({title:'Globetrotters',width:1600,height:1000,minWidth:900,minHeight:620,backgroundColor:'#0a1422',autoHideMenuBar:true,show:false,webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,devTools:false}});
 const file=path.resolve(__dirname,'../playtest/Globetrotters.html');
 gameWindow.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 gameWindow.webContents.on('will-navigate',(event)=>event.preventDefault());
 gameWindow.webContents.session.setPermissionRequestHandler((_contents,_permission,callback)=>callback(false));
 gameWindow.once('ready-to-show',()=>gameWindow.show());
 gameWindow.loadFile(file).catch(err=>{dialog.showErrorBox('Globetrotters could not start',err.message);app.quit();});
 gameWindow.on('closed',()=>{gameWindow=null;});
}
function trusted(event){return gameWindow&&!gameWindow.isDestroyed()&&event.sender===gameWindow.webContents&&event.senderFrame===gameWindow.webContents.mainFrame;}
ipcMain.handle('globetrotters:resize',(event,size)=>{if(!trusted(event))return false;const modes={'1280x800':[1280,800],'1600x1000':[1600,1000],'1920x1080':[1920,1080]};if(!Object.hasOwn(modes,size))return false;const [w,h]=modes[size],area=screen.getDisplayMatching(gameWindow.getBounds()).workAreaSize;gameWindow.setFullScreen(false);gameWindow.unmaximize();gameWindow.setSize(Math.min(w,area.width),Math.min(h,area.height));gameWindow.center();return true;});
ipcMain.handle('globetrotters:quit',async event=>{if(trusted(event)){await saveChain.catch(()=>{});app.quit();}});
ipcMain.handle('globetrotters:checkpoint-save',(event,text)=>{if(!trusted(event))return false;const pending=saveChain.catch(()=>{}).then(()=>atomicSave(checkpointPath(),text));saveChain=pending;return pending.then(()=>true);});
ipcMain.handle('globetrotters:checkpoint-load',async event=>{if(!trusted(event))return null;await saveChain.catch(()=>{});try{return await readSave(checkpointPath());}catch(e){if(e.code==='ENOENT')return null;throw e;}});
ipcMain.handle('globetrotters:export-save',async(event,text)=>{if(!trusted(event))return false;validateSave(text);const result=await dialog.showSaveDialog(gameWindow,{title:'Save your journey',defaultPath:'Globetrotters-save.json',filters:[{name:'Globetrotters save',extensions:['json']}]});if(result.canceled||!result.filePath)return false;await atomicSave(result.filePath,text);return true;});
ipcMain.handle('globetrotters:import-save',async event=>{if(!trusted(event))return null;const result=await dialog.showOpenDialog(gameWindow,{title:'Load your journey',properties:['openFile'],filters:[{name:'Globetrotters save',extensions:['json']}]});if(result.canceled||!result.filePaths.length)return null;return readSave(result.filePaths[0]);});
app.whenReady().then(()=>{Menu.setApplicationMenu(null);createWindow();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});});
let exiting=false;
app.on('before-quit',event=>{if(exiting)return;event.preventDefault();exiting=true;saveChain.catch(()=>{}).finally(()=>app.quit());});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
