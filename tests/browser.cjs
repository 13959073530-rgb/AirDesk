const {chromium}=require('../.cache/package'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url');
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']});
try{
for(let w of [1030,390,768,320,1280]){
const page=await browser.newPage({viewport:{width:w,height:w<500?844:750},hasTouch:w<800,reducedMotion:w===390?'reduce':'no-preference'});
const errors=[];
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});page.on('pageerror',e=>errors.push(e.message));
page.on('requestfailed',e=>errors.push(e.url()));page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())});
await page.addInitScript(()=>{
window.sent=[];window.chrome=window.chrome||{};
window.chrome.webview={postMessage:s=>sent.push(s),addEventListener:(name,cb)=>window.pushMsg=m=>cb({data:m})};
window.counts={long:0,ls:0,frames:0,slow:0};
new PerformanceObserver(l=>counts.long+=l.getEntries().length).observe({type:'longtask',buffered:true});
new PerformanceObserver(l=>l.getEntries().filter(x=>!x.hadRecentInput).forEach(x=>counts.ls+=x.value)).observe({type:'layout-shift',buffered:true});
let before=0;function fps(t){if(before&&t-before>34)counts.slow++;before=t;counts.frames++;requestAnimationFrame(fps)}requestAnimationFrame(fps)
});
page.setDefaultTimeout(4000);
await page.goto(pathToFileURL(path.resolve(__dirname,'../out/index.html')).href);
if(errors.length)throw Error(errors.join(','));
const cmd=()=>page.evaluate(()=>sent.at(-1)),push=s=>page.evaluate(v=>pushMsg(v),s);
assert.equal(await cmd(),'hello');
const data='data|1900|1900|63|49|2|0|1|0|0|1900|ok|ok|auto';
await push(data);
await page.evaluate(()=>{for(let i=0;i<60;i++)historyList.unshift({t:Date.now()-(i+1)*1000,cpu:62+i%6,gpu:49,fan:[1900+(i>6&&i<24?Math.min(7,i-6,24-i)*100:0),1900+(i>33&&i<49?Math.min(7,i-33,49-i)*100:0)]});draw()});
const measure=async()=>page.evaluate(()=>({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight,overflow:[...document.querySelectorAll('button,h2,.between,.dial,.top,main,.stat,footer,.grid,.actions,.fan')].filter(e=>e.clientWidth>0&&e.scrollWidth>e.clientWidth+2).map(e=>e.id||e.className)}));
let desktop=await measure();
await page.waitForTimeout(650);
await page.screenshot({path:path.resolve(__dirname,'../out/main'+w+'.png'),fullPage:true});
if(w===1030){
 const tabOrder=[];
 for(let j=0;j<12;j++){
  await page.keyboard.press('Tab');
  tabOrder.push(await page.evaluate(()=>document.activeElement.id));
 }
 assert.deepEqual(tabOrder,['home','edit','apps','theme','hide','gear','mode','max','reset','scene0','scene1','scene2']);
 assert.equal(await page.getByRole('button',{name:'游戏模式'}).count(),1);
 assert.equal(await page.getByRole('button',{name:'切换至浅色'}).count(),1);
 assert.equal(await page.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle),'solid');
 console.log('keyboard order',tabOrder.join(' '));
 let sl=page.getByRole('slider',{name:'风扇 1目标转速'});let box=await sl.boundingBox();
 await page.mouse.move(box.x+29,box.y+20);await page.mouse.down();await page.mouse.move(box.x+box.width*.46,box.y+20,{steps:6});assert.equal(await cmd(),'hello');
 await page.mouse.up();assert.match(await cmd(),/^manual 3\d00 0$/);
 await push('data|2200|1900|63|49|2|0|1|2600|0|1900|ok|applied|manual 2600 0');
 await sl.focus();await page.keyboard.press('ArrowRight');assert.equal(await cmd(),'manual 2700 0');
 await page.click('#linked');await page.click('#plus2');assert.equal(await cmd(),'manual 2000 2000');
 await page.click('#max');await page.click('#reset');assert.equal(await cmd(),'auto');
 await page.click('#degrees');await page.focus('#plot');await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowLeft');
 assert.match(await page.textContent('#point'),/CPU.*°C.*GPU/);await page.keyboard.press('Escape');assert(await page.isHidden('#point'));
 await page.click('#speeds');
 await page.click('#gear');await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>document.activeElement.id),'gear');
 await page.click('#apps');await push('picked|game01');await page.click('#add');await page.click('#arm');assert.match(await cmd(),/^rule\|game01\|curve/);
 await push('rule|wait');await page.click('#reset');
 await push(data.replace('|1|0|0|1900|ok','|0|0|0|1900|battery'));assert(await sl.isDisabled());
 await push('fail|io');assert(await page.isVisible('#retry'));await page.click('#retry');assert.equal(await cmd(),'connect');
 await push(data);await page.evaluate(()=>document.body.style.zoom="1.25");
 console.log('zoom',await measure());await page.evaluate(()=>document.body.style.zoom="");
}
if(w===390){
 await page.tap('#plus2');assert.equal(await cmd(),'manual 0 2000');
 assert.equal(await page.evaluate(()=>getComputedStyle(document.querySelector('.rotating')).animationName),'none');
}
const plans=['1700 1700 1900 3200 4300 1700 1700 1900 3200 4300','1900 2100 2400 3800 5100 1900 2100 2600 3800 5100','2400 3200 3400 4300 5100 2600 3200 3400 4300 5100'];
await push('data|1900|1900|65|49|2|0|1|0|0|1900|ok|ok|auto');
assert.deepEqual(await page.locator('.scenes small').allTextContents(),['1900 RPM','2400 / 2600 RPM','3400 RPM']);
for(let i of [0,2,0,1]){
 const id='#scene'+i;
 if(w<800)await page.tap(id);else{await page.focus(id);await page.keyboard.press('Enter')}
 assert.equal(await cmd(),'curve '+plans[i]);
 const p=plans[i].split(' ');
 await push('data|1900|1900|65|49|2|0|1|'+p[2]+'|'+p[7]+'|1900|ok|applied|curve '+plans[i]);
 assert.equal(await page.getAttribute(id,'aria-pressed'),'true');
 assert.equal(await page.locator('.scenes [aria-pressed=true]').count(),1);
}
await page.evaluate(()=>document.getElementById('feedback').hidden=true);
await page.waitForTimeout(310);
await page.screenshot({path:path.resolve(__dirname,'../out/profile'+w+'.png'),fullPage:true});
await page.click('#theme');assert.equal(await cmd(),'theme|day');
await page.mouse.move(0,0);await page.waitForTimeout(460);
assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(238, 242, 248)');
await page.screenshot({path:path.resolve(__dirname,'../out/day'+w+'.png'),fullPage:true});
if(w===1030){
 await push(data);await page.waitForTimeout(260);
 const ratios=await page.evaluate(()=>{
  const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  function luminance(color){
   ctx.fillStyle=color;ctx.fillRect(0,0,1,1);
   const rgb=Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));
   return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722
  }
  return [1,2].map(i=>{
   const b=$('auto'+i),bg=getComputedStyle(b.parentNode,'::before').backgroundColor;
   return (luminance(bg)+.05)/(luminance(getComputedStyle(b).color)+.05)
  })
 });
 console.log('light controls contrast',ratios);assert(Math.min(...ratios)>4.5);
 await push('data|1900|1900|65|49|2|0|1|2400|2600|1900|ok|ok|curve '+plans[1]);
}
await page.click('#theme');assert.equal(await cmd(),'theme|night');
await push('theme|day');assert.equal(await page.locator('html').getAttribute('data-theme'),'day');
await push('theme|night');
await page.click('#edit');assert.equal(await page.inputValue('#template'),'1');
await page.click('#home');await page.click('#reset');assert.equal(await cmd(),'auto');
await push(data);assert.equal(await page.locator('.scenes [aria-pressed=true]').count(),0);
await push(data.replace('|1|0|0|1900|ok','|0|0|0|1900|battery'));assert.equal(await page.locator('.scenes button:disabled').count(),3);
await push(data);await page.click('#edit');await page.selectOption('#template','2');
await page.selectOption('#pt1','3600');assert.equal(await page.inputValue('#pt2'),'3600');
let curve=await measure();
await page.waitForTimeout(250);
await page.screenshot({path:path.resolve(__dirname,'../out/curve'+w+'.png'),fullPage:true});
await page.click('#store');assert.match(await cmd(),/^save\|/);await page.click('#apply');assert.match(await cmd(),/^curve /);
const applied=await cmd();
await push('data|2400|2600|55|44|2|0|1|3600|3000|1700|ok|applied|'+applied);
await page.evaluate(()=>document.getElementById('linked').checked=false);
await page.click('#plus1');assert.equal(await cmd(),'manual 3700 0');
await push(data.replace('|63|','|85|').replace('|ok|ok|','|hot|hot|'));
assert(await page.locator('#max').isDisabled());await push(data);
await page.click('#reset');assert.equal(await cmd(),'auto');
await page.waitForTimeout(280);
console.log(w,desktop,curve,await page.evaluate(()=>counts),errors);
assert(!errors.length&&desktop.w<=w&&curve.w<=w&&!curve.overflow.length&&!desktop.overflow.length);
await page.close();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
