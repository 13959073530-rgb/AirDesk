const templates=[
 [1700,1700,1900,3200,4300,1700,1700,1900,3200,4300],
 [1900,2100,2400,3800,5100,1900,2100,2600,3800,5100],
 [2400,3200,3400,4300,5100,2600,3200,3400,4300,5100]
];
const names=['办公静音模式','日常模式','游戏模式','我的曲线'],temps=[45,55,65,75,82];
const sceneCmd=templates.map(p=>'curve '+p.join(' '));
const tips=['轻载时优先降低噪声','兼顾温度和噪声','提前提速，优先散热'];
// Match Plan.Want; the controller owns the floor and the delay when slowing down.
function estimate(p,k,t,floor){
 let j=temps.findIndex(v=>v>=t),offset=5*k;
 if(j<=0)return Math.max(floor,p[offset+(j<0?4:0)]);
 const start=p[offset+j-1],diff=p[offset+j]-start;
 return Math.max(floor,start+100*Math.ceil(diff*(t-temps[j-1])/(100*(temps[j]-temps[j-1]))));
}
function renderScenes(s){
 const active=sceneCmd.indexOf(s?.plan);
 templates.forEach((p,i)=>{
   const id='scene'+i,btn=$(id);
   btn.disabled=!can;pressed(id,active===i);
   if(!can){text('estimate'+i,s?'暂不可用':'等待连接');btn.title=tips[i];return}
   const heat=Math.max(s.cpu,s.gpu+10);
   const [a,b]=[0,1].map(k=>estimate(p,k,heat,s.floor));
   text('estimate'+i,(a===b?a:a+' / '+b)+' RPM');
   btn.title=tips[i]+'。综合温度 '+heat+'°C，预计风扇 1 为 '+a+' RPM，风扇 2 为 '+b+' RPM。';
 });
 return active;
}
sceneCmd.forEach((cmd,i)=>$('scene'+i).onclick=()=>{
 if(!can)return;
 preview=0;
 send(cmd);
});
let custom=templates[1].slice(),draft=custom.slice(),rules=[],picked='';
for(let id of ['template','preset'])names.forEach((name,i)=>$(id).add(new Option(name,i)));
$('template').value=3;$('preset').value=2;
function valid(p){return Array.isArray(p)&&p.length===10&&p.every((v,i)=>Number.isInteger(v)&&v>=1700&&v<=5100&&v%100===0&&(!(i%5)||v>=p[i-1]))}
function profile(i){return Number(i)===3?custom:templates[i]}
const goodName=name=>typeof name==='string'&&/^[\p{L}\p{Nd}_.() -]{1,85}$/u.test(name);
function loadPrefs(json){
 try{
  let p=JSON.parse(json);
  if(valid(p.custom)){custom=p.custom;draft=custom.slice();fillNodes()}
  if(Array.isArray(p.rules))rules=p.rules.filter(r=>goodName(r?.name)&&[0,1,2,3].includes(r.id)).slice(0,8)
 }catch{notice('保存的配置无效，已载入日常曲线。')}
}
function save(){send('save|'+JSON.stringify({custom,rules}))}
$('nodes').innerHTML='<span style="--order:0">温度</span>'+temps.map((t,i)=>'<span style="--order:'+(3+i*3)+'">'+t+'°C</span>').join('')+
 repeat(2,k=>'<b style="--order:'+(1+k)+';--color:var(--'+(k?'blue':'mint')+')">风扇 '+(k+1)+'</b>'+repeat(5,i=>'<select id="pt'+(k*5+i)+'" style="--order:'+(4+i*3+k)+'" aria-label="风扇 '+(k+1)+' 在 '+temps[i]+' 度的目标转速 RPM"></select>'));
for(let j=0;j<10;j++){
 let sel=$('pt'+j);
 for(let r=1700;r<=5100;r+=100)sel.add(new Option(r,r));
 sel.onchange=()=>{
   draft[j]=+sel.value;
   for(let i=j-1;i>=j-j%5;i--)draft[i]=Math.min(draft[i],draft[j]);
   for(let i=j+1;i<j-j%5+5;i++)draft[i]=Math.max(draft[i],draft[j]);
   if($('template').options.length===4)$('template').add(new Option('编辑中',4));
   $('template').options[4].disabled=true;$('template').selectedIndex=4;
   text('draft','已调整相邻点以保持曲线不下降。尚未应用。');
   fillNodes()
 }
}
function fillNodes(){draft.forEach((v,i)=>$('pt'+i).value=v);if(!$('curves').hidden)requestDraw()}
$('template').onchange=()=>{draft=profile(+$('template').value).slice();text('draft','已载入，点击应用后生效。');fillNodes()};
$('store').onclick=()=>{custom=draft.slice();$('template').value=3;save();text('draft','保存不改变当前调速。')};
$('apply').onclick=()=>{if(can&&valid(draft)){send('curve '+draft.join(' '));page(false);$('home').focus()}};
$('game').onclick=()=>send('pick');
function renderRules(){
 $('ruleList').replaceChildren();
 rules.forEach((r,i)=>{
   let row=document.createElement('div'),b=document.createElement('button'),label=document.createElement('span');
   row.className='between ruleItem';label.textContent=r.name+'.exe　/　'+names[r.id];b.textContent='移除';b.setAttribute('aria-label','移除 '+r.name);
   b.onclick=()=>{rules.splice(i,1);if(armed)send('release');save();renderRules();$('game').focus()};
   row.append(label,b);$('ruleList').append(row)
 });
 $('arm').disabled=!rules.length||!can;$('disarm').disabled=!armed;
 text('ruleInfo',armed?'规则已启用。修改列表会停止接管。':'同时运行时，优先使用排在前面的规则。')
}
$('add').onclick=()=>{
 if(!goodName(picked))return notice('请先选择程序文件，文件名只支持文字、数字及常用符号。');
 let found=rules.find(r=>r.name.toLowerCase()===picked.toLowerCase());
 if(!found&&rules.length>=8)return notice('最多保存 8 条规则。');
 if(armed)send('release');
 if(found)found.id=+$('preset').value;else rules.push({name:picked,id:+$('preset').value});
 picked='';text('game','选择程序文件');save();renderRules()
};
$('arm').onclick=()=>{
 if(!rules.length||!can)return;
 save();send('rule|'+rules.map(r=>r.name+'|curve '+profile(r.id).join(' ')).join('|'));$('rules').close();page(false)
};
$('disarm').onclick=()=>send('release');
function chartMode(b){
 const changed=trackTemp!==b;
 trackTemp=b;pressed('degrees',b);pressed('speeds',!b);
 text('l1',b?'CPU':'风扇 1');text('l2',b?'GPU':'风扇 2');
 $('plot').setAttribute('aria-label','最近 60 秒'+(b?'温度':'转速')+'曲线');draw()
 if(changed&&!reduced.matches){
  plot.getAnimations().forEach(a=>a.cancel());
  plot.animate({opacity:[.38,1]},{duration:200,easing:'cubic-bezier(.23,1,.32,1)'});
 }
}
$('speeds').onclick=()=>chartMode(false);$('degrees').onclick=()=>chartMode(true);
let cursor=null;
const tip=$('point'),plot=$('plot');
function moveCursor(x,defer=false){cursor=x;if(defer)requestDraw();else draw()}
plot.onpointermove=e=>{if(e.pointerType!=='touch')moveCursor(e.offsetX,true)};
plot.onpointerdown=e=>moveCursor(e.offsetX);
plot.onpointerleave=plot.onblur=()=>moveCursor(null);
plot.onkeydown=e=>{
 if(e.key==='Escape')return moveCursor(null);
 if(!['ArrowLeft','ArrowRight'].includes(e.key)||!historyList.length)return;
 e.preventDefault();
 const left=trackTemp?38:44,end=plot.clientWidth-21,step=(end-left)/60;
 const first=end-step*Math.min(60,(historyList.at(-1).t-historyList[0].t)/1000);
 moveCursor(cursor===null?end:Math.max(first,Math.min(end,cursor+(e.key==='ArrowLeft'?-step:step))));
};
const css=getComputedStyle(document.documentElement),token=k=>css.getPropertyValue('--'+k).trim();
let scheduled=0;
function requestDraw(){
 if(!scheduled&&hostVisible&&!document.hidden)scheduled=requestAnimationFrame(draw)
}
function draw(){
 if(scheduled){cancelAnimationFrame(scheduled);scheduled=0}
 if(!hostVisible||document.hidden)return;
 tip.hidden=true;
 const lastSample=live?historyList.at(-1)?.t:null;
 if(draw.sample!==lastSample){
 draw.sample=lastSample;
 const samples=live?historyList.slice(-22):[];
 for(const channel of ['cpu','gpu']){
  const vals=samples.map(s=>s[channel]);
  const low=Math.min(...vals),high=Math.max(...vals);
  $('s'+channel).setAttribute('d',samples.map((s,i)=>
    (i&&s.t-samples[i-1].t<2600?'L':'M')+(62-(samples.length-1-i)*2.85)+' '+(12-16*(s[channel]-(low+high)/2)/Math.max(12,high-low))).join(' '));
 }
 }
 const curve=!$('curves').hidden,c=$(curve?'curveChart':'plot'),w=c.clientWidth,h=c.clientHeight;
 if(!w||!h)return;
 let scale=Math.min(3,devicePixelRatio||1),g=c.getContext('2d');
 if(c.width!==Math.round(w*scale)||c.height!==Math.round(h*scale)){c.width=Math.round(w*scale);c.height=Math.round(h*scale)}
 g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,w,h);
 const temp=!curve&&trackTemp, left=temp?38:44,right=w-21,top=10,bottom=h-23;
 const labels=curve?[1500,2700,3900,5100]:temp?[20,50,80,110]:[0,1800,3600,5400];
 const y=v=>bottom-(bottom-top)*(v-labels[0])/(labels.at(-1)-labels[0]);
 const x=v=>left+v*(right-left);
 g.strokeStyle=token('line');g.fillStyle=token('muted');g.lineWidth=1;g.font='12px '+token('font');
 g.textAlign='right';g.textBaseline='middle';
 g.setLineDash([3,5]);labels.forEach(v=>{
  let row=Math.round(y(v))+.5;g.beginPath();g.moveTo(left,row);g.lineTo(right,row);g.stroke();g.fillText(v+(temp?'°':''),left-9,row)
 });
 g.textAlign='center';
 (curve?temps:w<450?[60,30,0]:[60,45,30,15,0]).forEach(v=>{
  let px=x(curve?(v-45)/37:1-v/60);
  g.fillText(curve?v+'°C':v?'-'+v+'s':'现在',px,h-7);
  if(curve){g.beginPath();g.moveTo(px,top);g.lineTo(px,bottom);g.stroke()}
 });
 const now=historyList.at(-1)?.t||Date.now();
 for(let j=0;j<2;j++){
   let col=token(j?'blue':'mint');
   let pts=curve?temps.map((t,i)=>[x((t-45)/37),y(draft[j*5+i]),t]):
    (live?historyList:[]).filter(s=>s.t>=now-60000).map(s=>[x(1-(now-s.t)/60000),y(temp?(j?s.gpu:s.cpu):s.fan[j]),s.t]);
   if(!pts.length)continue;
   g.strokeStyle=col;g.fillStyle=col;g.lineWidth=2;g.lineJoin='round';g.setLineDash(j?[6,4]:[]);
   g.beginPath();
   pts.forEach(([px,py,t],i)=>{if(!i||t-pts[i-1][2]>2600)g.moveTo(px,py);else g.lineTo(px,py)});
   g.stroke();g.setLineDash([]);
   if(!curve&&pts.length>1&&!pts.some((p,i)=>i&&p[2]-pts[i-1][2]>2600)){
     let fill=g.createLinearGradient(0,Math.min(...pts.map(p=>p[1])),0,bottom);
     fill.addColorStop(0,col+'22');fill.addColorStop(1,col+'00');
     g.lineTo(pts.at(-1)[0],bottom);g.lineTo(pts[0][0],bottom);g.closePath();
     g.fillStyle=fill;g.fill();g.fillStyle=col;
   }
   for(let [px,py] of (curve?pts:[pts.at(-1)])){g.beginPath();g.arc(px,py,j?2.7:4.1,0,Math.PI*2);g.fill()}
 }
 if(!curve&&(!live||historyList.length<2)){g.textAlign='center';g.fillStyle=token('dim');g.fillText(live?'正在积累样本':'连接后显示实时记录',w/2,h/2-4)}
 if(live&&!curve&&cursor!==null&&historyList.length>=2){
   const at=now-(right-Math.max(left,Math.min(right,cursor)))/(right-left)*60000;
   const p=historyList.reduce((a,b)=>Math.abs(a.t-at)<Math.abs(b.t-at)?a:b);
   if(Math.abs(p.t-at)>1500)return;
   const pos=x(1-(now-p.t)/60000);
   g.strokeStyle=token('muted');g.lineWidth=1;g.setLineDash([3,3]);
   g.beginPath();g.moveTo(pos,top);g.lineTo(pos,bottom);g.stroke();g.setLineDash([]);
   tip.children[0].textContent=new Date(p.t).toTimeString().slice(0,8);
   [0,1].forEach(i=>{
    const v=temp?(i?p.gpu:p.cpu):p.fan[i];
    tip.children[i+1].textContent=$('l'+(i+1)).textContent+'　'+v+(temp?'°C':' RPM');
    g.fillStyle=token(i?'blue':'mint');g.beginPath();g.arc(pos,y(v),3,0,Math.PI*2);g.fill();
   });
   tip.hidden=false;tip.style.top=(c.offsetTop+1)+'px';
   tip.style.left=(c.offsetLeft+(pos<w/2?pos+10:pos-tip.offsetWidth-10))+'px';
 }
}
const watchPlots=new ResizeObserver(()=>draw());
watchPlots.observe($('plot'));watchPlots.observe($('curveChart'));
fillNodes();
if(bridge){bridge.addEventListener('message',e=>receive(e.data));send('hello')}
else offline('请从 AirDesk.exe 打开风衡，浏览器预览无法操作硬件。',false);
