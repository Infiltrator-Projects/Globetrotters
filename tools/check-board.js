'use strict';
const {inspectBoard}=require('../src/board-validator');
const board=require('../research/original-routes.json');
const data=require('../playtest/data.js');
const strict=process.argv.includes('--authentic');
const result=inspectBoard(board,{strict,requiredNames:Object.keys(data.locations)});
console.log(JSON.stringify(result,null,2));
if(!result.ready)process.exitCode=1;
