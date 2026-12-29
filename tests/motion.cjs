// Browser-only checks. All inbound readings and commands use a test double.
const {chromium}=require('../.cache/package'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']});
 try{
  console.log('Edge',browser.version());
  const page=await browser.newPage({viewport:{width:1030,height:750},deviceScaleFactor:1.5});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())});
  await page.addInitScript(()=>{
   window.sent=[];window.chrome=window.chrome||{};
   window.chrome.webview={postMessage:s=>sent.push(s),addEventListener:(type,cb)=>window.pushMsg=s=>cb({data:s})};
   window.report={long:[],shift:0};
   new PerformanceObserver(batch=>batch.getEntries().forEach(e=>report.long.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true});
   new PerformanceObserver(batch=>batch.getEntries().filter(e=>!e.hadRecentInput).forEach(e=>report.shift+=e.value)).observe({type:'layout-shift',buffered:true});
   window.sampleData=(rpm=1700,other=1700)=>pushMsg(['data',rpm,other,57,41,2,0,1,0,0,1700,'ok','ok','auto'].join('|'));
  });
  await page.goto(pathToFileURL(path.resolve(__dirname,'../out/index.html')).href);
  const checkPlaying=async n=>page.waitForFunction(n=>document.getAnimations().filter(a=>a.effect?.target?.classList?.contains('rotating')&&a.playState==='running'&&a.effect.getTiming().iterations===Infinity).length===n,n);
  await page.evaluate(()=>{pushMsg('theme|night');sampleData()});await checkPlaying(2);await page.waitForTimeout(680);
  const phases=await page.evaluate(()=>new Promise(done=>{
   const w=wheels[0],start=document.timeline.currentTime,seq=[[120,5100],[355,1800],[510,4800],[1150,1700]];
   let prior,priorT,worst=0,backwards=0,peak=0,slow=0,count=0,still=0,med=[],same=true;
   const other=wheels[1].tracks[1];
   const step=t=>{
    const elapsed=t-start;
    if(seq.length&&elapsed>=seq[0][0])sampleData(seq.shift()[1]);
    const m=new DOMMatrix(getComputedStyle(w.wheel).transform);
    const actual=Math.atan2(m.b,m.a)/(2*Math.PI);
    const diff=actual-w.sample(t).angle;
    worst=Math.max(worst,Math.abs((diff-Math.round(diff))*360));
    same=same&&wheels[1].tracks[1]===other;
    if(prior!==undefined){
     const turn=(actual-prior+1.5)%1-.5;
     if(turn<-.00002)backwards++;
     if(turn===0)still++;
     peak=Math.max(peak,turn*360);
     if(t-priorT>34)slow++;
     med.push(t-priorT)
    }
    count++;prior=actual;priorT=t;
    if(elapsed<1880)return requestAnimationFrame(step);
    med.sort((a,b)=>a-b);
    done({count,slow,median:med[Math.floor(med.length/2)],peakDeg:peak,worstPhaseError:worst,backwards,still,same})
   };requestAnimationFrame(step)
  }));
  console.log('frame sampling',phases);
  assert(phases.same&&phases.backwards===0&&phases.worstPhaseError<1.5&&phases.count>20);
  await page.evaluate(()=>sampleData(0,1700));await checkPlaying(1);
  await page.evaluate(()=>{sampleData();pushMsg('visible|0')});await checkPlaying(0);
  await page.evaluate(()=>sampleData(3400,2000));await checkPlaying(0);
  assert.equal(await page.textContent('#rpm1'),'3400');
  await page.evaluate(()=>pushMsg('visible|1'));await checkPlaying(2);
  await page.evaluate(()=>{for(let i=0;i<8;i++){$('edit').click();$('home').click()}$('edit').click()});await checkPlaying(0);
  await page.click('#home');await checkPlaying(2);
  await page.waitForTimeout(360);await page.click('#gear');await checkPlaying(0);
  await page.waitForTimeout(230);await page.screenshot({path:path.join(__dirname,'../out/modal13.png')});
  await page.keyboard.press('Escape');await checkPlaying(2);assert.equal(await page.evaluate(()=>document.activeElement.id),'gear');
  await page.evaluate(()=>{for(let i=0;i<7;i++)$('theme').click()});
  await page.waitForTimeout(500);assert.equal(await page.locator('html').getAttribute('data-theme'),'day');
  await page.click('#theme');await page.waitForTimeout(510);
  assert.equal(await page.locator('html').getAttribute('data-theme'),'night');
  await page.evaluate(()=>{sampleData(1900);sent.length=0});
  const rect=await page.locator('#slider1').boundingBox();
  await page.mouse.move(rect.x+28,rect.y+18);await page.mouse.down();
  await page.mouse.move(rect.x+rect.width*.73,rect.y+18,{steps:8});
  const drag=await page.evaluate(()=>({out:sent.length,rpm:$('rpm1').textContent,goal:$('goal1').textContent,val:$('slider1').value,classes:$('needle1').getAttribute('class'),other:$('needle2').classList.contains('shown')}));
  console.log('drag preview',drag);assert(!drag.out&&drag.rpm==='1900'&&drag.goal===drag.val+' RPM'&&/tracking/.test(drag.classes)&&!drag.other);
  await page.screenshot({path:path.join(__dirname,'../out/drag13.png')});
  await page.mouse.up();assert.deepEqual(await page.evaluate(()=>sent),['manual '+drag.val+' 0']);
  await page.evaluate(()=>{sampleData();sent.length=0});
  await page.mouse.move(rect.x+10,rect.y+18);await page.mouse.down();await page.mouse.move(rect.x+150,rect.y+18);
  await page.mouse.move(rect.x+10,rect.y+18);await page.mouse.up();await page.waitForTimeout(90);
  assert.deepEqual(await page.evaluate(()=>[preview,$('goal1').textContent,sent.length]),[0,'系统自动',0]);
  await page.emulateMedia({reducedMotion:'reduce'});await checkPlaying(0);
  await page.evaluate(()=>{sampleData(4500,4200);$('edit').click();$('home').click();$('theme').click();$('gear').click()});
  await page.waitForTimeout(80);assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
  await page.keyboard.press('Escape');await page.emulateMedia({reducedMotion:'no-preference'});await checkPlaying(2);
  await page.setViewportSize({width:390,height:450});await page.evaluate(()=>scrollTo(0,0));await checkPlaying(1);
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await checkPlaying(0);
  await page.evaluate(()=>pushMsg('fail|io'));await checkPlaying(0);
  assert.equal(await page.textContent('#rpm1'),'—');assert(await page.locator('#slider1').isDisabled());
  console.log('page',await page.evaluate(()=>report),'errors',errors);assert(!errors.length);
  console.log('OK · reduced motion, phase, rate reversal, immediate stop, hold, independent channels, resume, fast actions, focus restore, one commit, offline');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
