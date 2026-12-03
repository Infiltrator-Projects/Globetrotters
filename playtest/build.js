'use strict';
const fs=require('node:fs'),path=require('node:path'),dir=__dirname;
let html=fs.readFileSync(path.join(dir,'index.template.html'),'utf8');
for(const [marker,file] of [['ART','board-art.js'],['DATA','data.js'],['ENGINE','engine.js'],['PHOTO_ASSETS','photo-assets.js'],['UI','ui.js'],['CARDS','cards.js'],['VISUAL','visual.js']]){const token='/* '+marker+' */';if(!html.includes(token))throw Error('Missing template marker '+token);html=html.replace(token,()=>fs.readFileSync(path.join(dir,file),'utf8'));}
fs.writeFileSync(path.join(dir,'Globetrotters.html'),html);
