'use strict';
const fs=require('node:fs');const path=require('node:path');const dir=__dirname;
const template=fs.readFileSync(path.join(dir,'index.template.html'),'utf8');let html=template;
for(const [marker,file] of [['ART','board-art.js'],['DATA','data.js'],['ENGINE','engine.js'],['UI','ui.js']])html=html.replace('/* '+marker+' */',()=>fs.readFileSync(path.join(dir,file),'utf8'));
fs.writeFileSync(path.join(dir,'Globetrotters.html'),html);
