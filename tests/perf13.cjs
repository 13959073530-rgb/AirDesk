const {chromium}=require('../.cache/package'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']});
try{
for(let i=0;i<3;i++){
 const page=await browser.newPage({viewport:{width:1030,height:750},deviceScaleFactor:1.5});
 await page.addInitScript(()=>{
 window.chrome=window.chrome||{};
 window.chrome.webview={postMessage:s=>{performance.mark(s)},addEventListener:(type,cb)=>window.pushMsg=s=>cb({data:s})};
 window.logs=[];
 let obs=new PerformanceObserver(batch=>{for(let e of batch.getEntries()){
 if(e.entryType==='layout-shift')logs.push({val:e.value,nodes:e.sources?.map(s=>s.node?.className||s.node?.id||s.node?.tagName)});
 else logs.push({type:e.entryType,t:e.startTime,d:e.duration,render:e.renderStart,style:e.styleAndLayoutStart,scripts:e.scripts?.map(s=>[s.sourceFunctionName,s.invoker,s.startTime,s.duration,s.forcedStyleAndLayoutDuration])});
 }});
 obs.observe({entryTypes:['layout-shift','long-animation-frame','longtask','paint']});
 });
 await page.goto(pathToFileURL(path.resolve(__dirname,'../out/index.html')).href);
 await page.evaluate(()=>{pushMsg('theme|night');pushMsg('connecting')});
 await page.waitForTimeout(250);
 if(!i)await page.screenshot({path:path.join(__dirname,'../out/pending13.png')});
 await page.evaluate(()=>pushMsg('data|1700|1700|59|44|2|0|1|0|0|1700|ok|ok|auto'));
 await page.waitForTimeout(700);
 console.log(await page.evaluate(()=>JSON.stringify([performance.getEntriesByName('hello')[0].startTime,...logs])));
 await page.close()
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
