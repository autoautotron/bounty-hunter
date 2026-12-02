#!/usr/bin/env node
'use strict';
const fs=require('fs'),path=require('path');
const {renderHTML}=require('./report');
const file=process.argv[2];const out=process.argv[3]||'dashboard.html';
if(!file){console.error('usage: report-cli <candidates.json> [out.html]');process.exit(2);}
const raw=JSON.parse(fs.readFileSync(path.resolve(file),'utf8'));
fs.writeFileSync(out,renderHTML(raw));
console.log('wrote '+out);
