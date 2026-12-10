import {readdir,readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
let count=0;for(const dir of ['js','scripts','tests'])for(const file of await readdir(dir)){if(/\.(m?js)$/.test(file)){execFileSync(process.execPath,['--check',path.join(dir,file)],{stdio:'inherit'});count++;}}
for(const f of ['data/dialogues.json','data/decorations.json','package.json'])JSON.parse(await readFile(f,'utf8'));
console.log(`${count} archivos JavaScript y 3 archivos JSON válidos.`);
