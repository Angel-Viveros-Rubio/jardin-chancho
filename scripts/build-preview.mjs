// Package the exact demo modules into one portable HTML, without a build dependency.
// This preview NEVER connects to Supabase. The modular project remains the production source.
import {readFile,readdir,writeFile} from 'node:fs/promises';
import './build-font.mjs';
const templates={};
for(const [view,file]of [['garden','index.html'],['admin','admin.html'],['login','login.html']]){
 const html=await readFile(file,'utf8');templates[view]=html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)[1].replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
}
let css='';for(const name of ['base','admin','game','garden','animations'])css+=await readFile(`css/${name}.css`,'utf8');
css=css.replace("url('../assets/fonts/bloom-pixel.ttf')","url(data:font/ttf;base64,"+(await readFile('assets/fonts/bloom-pixel.ttf')).toString('base64')+")");
const data={};for(const name of ['dialogues','decorations'])data[`data/${name}.json`]=JSON.parse(await readFile(`data/${name}.json`,'utf8'));
const modules=[];
for(const file of await readdir('js')){
 if(!file.endsWith('.js'))continue;let code=await readFile('js/'+file,'utf8');
 if(file==='service.js')code=code.replace("const explicit=new URLSearchParams(location.search).get('demo')==='1';","const explicit=true;");
 if(file==='ui.js')code=code.replace("return path+(demo?'?demo=1':'');","const url=new URL(location.href);url.search='?view='+({\"index.html\":\"garden\",\"admin.html\":\"admin\",\"login.html\":\"login\"}[path]||'garden');return url.href;");
 const names=[...code.matchAll(/export\s+(?:async\s+)?(?:const|let|function|class)\s+([$\w]+)/g)].map(m=>m[1]);
 code=code.replace(/import\s*\{([^}]+)\}\s*from\s*['"]\.\/([^'"]+)['"];?/g,(_m,names,source)=>`const {${names}} = await __load(${JSON.stringify(source)});`);
 code=code.replace(/import\(['"]\.\/([^'"]+)['"]\)/g,(_m,source)=>`__load(${JSON.stringify(source)})`);
 code=code.replace(/\bexport\s+(?=(?:async\s+)?(?:const|let|function|class)\b)/g,'');
 modules.push(`${JSON.stringify(file)}:async function(__exports){\n${code}\nObject.assign(__exports,{${names.join(',')}});\n}`);
}
const safeJSON=value=>JSON.stringify(value).replace(/</g,'\\u003c');
const script=`
const __templates=${safeJSON(templates)};
const __data=${safeJSON(data)};
const __view=new URLSearchParams(location.search).get('view')||'garden';
document.body.dataset.page=Object.hasOwn(__templates,__view)?__view:'garden';
document.body.innerHTML=__templates[document.body.dataset.page];
for(const a of document.querySelectorAll('a[href]')){const route={'index.html':'garden','admin.html':'admin','login.html':'login'}[a.getAttribute('href')];if(route){const u=new URL(location.href);u.search='?view='+route;a.href=u.href;}}
const fetch=async function(url,opts){if(Object.hasOwn(__data,url))return new Response(JSON.stringify(__data[url]),{status:200,headers:{'Content-Type':'application/json'}});return globalThis.fetch(url,opts);};
const __factories={${modules.join(',\n')}};
const __cache={};
function __load(name){if(!__cache[name]){__cache[name]=(async()=>{const out={};await __factories[name](out);return out;})();}return __cache[name];}
__load({garden:'garden.js',admin:'admin.js',login:'auth.js'}[document.body.dataset.page]).catch(e=>{console.error(e);const p=document.createElement('p');p.textContent='No se pudo abrir la demo: '+e.message;document.body.prepend(p);});
`;
const out=`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>Bloom · Demo portátil</title><style>${css}</style></head><body><script>${script.replace(/<\/script/gi,'<\\/script')}</script></body></html>`;
await writeFile('preview.html',out,'utf8');
console.log(`preview.html creado: ${Buffer.byteLength(out)} bytes. Demo portátil, sin conexión real.`);
