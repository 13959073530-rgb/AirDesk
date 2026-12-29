// Record a local copy with a fake WebView bridge. Only the running Chromium tab is captured.
const {chromium}=require('../.cache/package'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process'),{once}=require('node:events');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']});
 let frames=[];
 try{
  const page=await browser.newPage({viewport:{width:1030,height:750},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.addInitScript(()=>{
   window.sent=[];window.chrome=window.chrome||{};
   window.chrome.webview={postMessage:s=>{sent.push(s);if(window.applyDemo)applyDemo(s)},addEventListener:(type,cb)=>window.pushMsg=s=>cb({data:s})};
  });
  await page.goto(pathToFileURL(path.resolve(__dirname,'../out/index.html')).href);
  await page.evaluate(()=>{
   const mouse=document.createElement('div');
   mouse.style='position:fixed;left:0;top:0;pointer-events:none;z-index:99;filter:drop-shadow(0 1px 2px #03070e88);transform:translate(800px,311px)';
   mouse.innerHTML='<svg width="19" height="25" viewBox="0 0 19 25"><path d="M1 1L1.6 19L6.2 15L10 23.3L14.5 21.1L10.7 13.1L17.1 12.6Z" fill="#fff" stroke="#121827" stroke-width="1.5" stroke-linejoin="round"/></svg>';
   document.body.appendChild(mouse);
   document.addEventListener('pointermove',e=>mouse.style.transform='translate('+(e.clientX-1)+'px,'+(e.clientY-1)+'px)');
   document.addEventListener('pointerdown',()=>mouse.firstElementChild.style.scale='.87');
   document.addEventListener('pointerup',()=>mouse.firstElementChild.style.scale='1');
   document.querySelector('footer>span').textContent='界面演示　/　模拟读数';
   pushMsg('theme|night');
   for(let i=60;i>0;i--){
    const pulse=Math.exp(-Math.pow((i-39)/8,2)),pulse2=Math.exp(-Math.pow((i-15)/5,2));
    historyList.push({t:Date.now()-i*1000,cpu:Math.round(64+6*pulse+2*Math.sin(i/2)),gpu:Math.round(52+12*pulse2+Math.sin(i*.4)),fan:[2100+Math.round(13*pulse+4*pulse2)*100,1900+Math.round(8*pulse+12*pulse2)*100]});
   }
   const state={rpm:[2100,1900],goals:[0,0],plan:'auto'};
   function broadcast(){
    pushMsg(['data',...state.rpm,64,52,2,0,1,...state.goals,1900,'ok','ok',state.plan].join('|'))
   }
   window.applyDemo=s=>{
    if(s.startsWith('curve '))state.goals=[0,1].map(i=>estimate(s.split(' ').slice(1).map(Number),i,64,1900));
    else if(s.startsWith('manual '))state.goals=s.split(' ').slice(1).map(Number);
    else if(s==='auto')state.goals=[0,0];
    else return;
    state.plan=s;broadcast()
   };
   broadcast();
   setInterval(()=>{
    state.rpm=state.rpm.map((v,i)=>v+Math.max(-1100,Math.min(1100,(state.goals[i]||[2100,1900][i])-v)));
    broadcast()
   },880)
  });
  let x=800,y=311;
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const move=async (nx,ny,ms)=>{
   const t0=performance.now(),sx=x,sy=y;
   while(true){
    const t=Math.min(1,(performance.now()-t0)/ms),f=t*t*(3-2*t);
    x=sx+(nx-sx)*f;y=sy+(ny-sy)*f;
    await page.mouse.move(x,y);
    if(t===1)break;
    await sleep(7)
   }
  };
  async function hit(id,duration,stay=180){
   const r=await page.locator('#'+id).boundingBox();
   await move(r.x+r.width/2,r.y+r.height/2,duration);await sleep(stay);
   await page.mouse.down();await sleep(95);await page.mouse.up()
  }
  await page.mouse.move(x,y);await sleep(900);
  const cdp=await page.context().newCDPSession(page);
  cdp.on('Page.screencastFrame',e=>{
    cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});
    const time=e.metadata.timestamp;
    if(!frames.length||time-frames.at(-1).time>.012)frames.push({time,data:Buffer.from(e.data,'base64')});
  });
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:97,maxWidth:1030,maxHeight:750,everyNthFrame:1});
  await sleep(600);await hit('scene2',490,415);await sleep(1200);
  const r=await page.locator('#slider1').boundingBox(),sy=r.y+r.height/2,px=p=>r.x+10+(r.width-20)*p;
  const current=+await page.inputValue('#slider1');
  await move(px((current-1700)/3400),sy,650);await sleep(170);await page.mouse.down();await sleep(110);
  await move(px(.84),sy,850);await move(px(.76),sy,300);await sleep(130);await page.mouse.up();
  await sleep(780);await hit('degrees',650,130);await sleep(540);
  await hit('theme',710,200);await sleep(850);
  await hit('reset',375,110);await move(646,370,620);await sleep(1200);
  await cdp.send('Page.stopScreencast');
  console.log('demo commands',await page.evaluate(()=>sent),errors);
  if(errors.length||!frames.length)throw Error('Preview capture failed');
 }finally{await browser.close()}
 const output=path.resolve(__dirname,'../out/motion13.mp4');
 const proc=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','3','-crf','15','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',output],{windowsHide:true,stdio:['pipe','inherit','inherit']});
 const result=once(proc,'exit');let i=0,n=0,repeat=0,last=-1;
 for(let t=frames[0].time;t<=frames.at(-1).time;t+=1/30){
   while(i+1<frames.length&&frames[i+1].time<=t+1/60)i++;
   if(last===i)repeat++;
   if(!proc.stdin.write(frames[i].data))await once(proc.stdin,'drain');
   last=i;n++
 }
 proc.stdin.end();
 const [exit]=await result;
 if(exit)throw Error('Video encoding failed');
 console.log({captured:frames.length,encoded:n,repeat})
})().catch(e=>{console.error(e);process.exitCode=1})
