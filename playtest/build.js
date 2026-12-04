'use strict';
const fs=require('node:fs'),path=require('node:path'),dir=__dirname;
let html=fs.readFileSync(path.join(dir,'index.template.html'),'utf8');
for(const [marker,file] of [['DATA','data.js'],['ENGINE','engine.js'],['PHOTO_ASSETS','photo-assets.js'],['BOARD_ART','board-art.js'],['UI','ui.js'],['VISUAL','visual.js'],['EFFECTS','effects.js'],['PREMIUM','premium.js'],['TABLETOP','tabletop.js'],['CINEMATIC','cinematic.js'],['WORLD','world.js'],['APP_SHELL','app-shell.js'],['GAME_OPTIONS','game-options.js'],['LAUNCH','launch.js'],['GAME_FEEL','game-feel.js'],['HUD','hud.js']]){const token='/* '+marker+' */';if(!html.includes(token))throw Error('Missing template marker '+token);html=html.replace(token,()=>fs.readFileSync(path.join(dir,file),'utf8'));}
fs.writeFileSync(path.join(dir,'Globetrotters.html'),html);
