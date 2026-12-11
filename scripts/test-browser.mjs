// Run against a LOCAL DEMO only. Never points to production.
// npm install --no-save @playwright/test; npx playwright install chromium
// Start npm start in another terminal, then npm run test:browser.
import assert from 'node:assert/strict';
let chromium;try{({chromium}=await import('@playwright/test'));}catch{console.error('Instala las herramientas: npm install --no-save @playwright/test; npx playwright install chromium');process.exit(1);}
const browser=await chromium.launch(),context=await browser.newContext({viewport:{width:1440,height:1080}}),page=await context.newPage();const errors=[];context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://127.0.0.1:4173/?demo=1');await page.locator('#connection').filter({hasText:'Demo'}).waitFor();
 await page.locator('#water-now').click();await page.waitForFunction(()=>document.querySelector('#hydration').value===100);
 const other=await context.newPage();await other.goto('http://127.0.0.1:4173/?demo=1');await other.locator('#water-now').waitFor();await Promise.all([other.locator('#water-now').click(),page.locator('#water-now').click()]);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('bloom:demo:v1')).care.filter(c=>c.kind==='water').length),1);
 const admin=await context.newPage();await admin.goto('http://127.0.0.1:4173/admin.html?demo=1');await admin.locator('#admin-content').waitFor({state:'visible'});await admin.locator('[name=title]').fill('Carta de prueba');await admin.locator('[name=body]').fill('<img src=x onerror=alert(1)> Te quiero');await admin.locator('[name=intent][value=sent]').click();
 await page.locator('#open-mailbox').click();await page.getByRole('heading',{name:'Carta de prueba'}).waitFor();await page.getByRole('button',{name:'Abrir con cariño'}).last().click();await page.locator('.letter-body').filter({hasText:'<img'}).waitFor();assert.equal(await page.locator('.letter-body img').count(),0);
 await page.keyboard.press('Escape');await page.keyboard.press('Escape');await page.locator('#lab summary').click();await page.locator('#demo-bugs').click();await page.locator('#spray').click();await page.locator('#pet-plant').click();
 await page.locator('#demo-offline').click();await page.locator('#pet').click();await page.locator('#pet-plant').click();await page.locator('#demo-offline').click();await page.locator('#demo-final').click();await page.waitForFunction(()=>document.querySelector('#growth-progress').value===100);
 for(const width of [1440,768,390,320]){await page.setViewportSize({width,height:1000});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Horizontal overflow at ${width}`);}
 assert.deepEqual(errors,[]);console.log('PASS: two tabs, care deduplication, letter delivery, safe text, bugs, reconnect, full bloom, 4 responsive widths, no JS errors.');
}finally{await browser.close();}
