'use strict';
const $=id=>document.getElementById(id), all=q=>Array.from(document.querySelectorAll(q));
const bridge=window.chrome?.webview, send=s=>bridge?.postMessage(s);
const icons={
 home:'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z',
 chart:'M3 3v17h18M6 15c7 0 5-8 12-8h3M12 11h.1',
 apps:'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11M12 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M10 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 cpu:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 gpu:'M2 5h19v13H2zM5 18v2h9v-2m2-9h2m-2 4h2M12 11.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 activity:'M2 12h5l3-9 4 18 3-9h5',
 check:'m5 12 5 5L20 7',
 quiet:'M20 14a9 9 0 0 1-10-11A9.2 9.2 0 1 0 20 14Z',
 daily:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 gamepad:'M8 6h8q4 0 5 6l1 5q0 4-3 2l-4-4H9l-4 4q-3 2-3-2l1-5q1-6 5-6ZM6 11h4m-2-2v4m7-1h.2m2-2h.2',
 tray:'M4 14v5h16v-5M12 3v12m-5-5 5 5 5-5',
 gear:'M10 3h4l1 2 2 1 2-.3 2 3.5-1.5 1.6v2.4l1.5 1.6-2 3.5-2-.3-2 1-1 2h-4l-1-2-2-1-2 .3-2-3.5 1.5-1.6v-2.4L3 9.2l2-3.5 2 .3 2-1z M15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
 wind:'M3 8h10a2.5 2.5 0 1 0-2.5-2.5M2 12h17a2.4 2.4 0 1 0-2.4-2.4M5 16h9a2.5 2.5 0 1 1-2.5 2.5',
 reset:'M3 5v6h6M3 11a9 9 0 1 1 2 7',
 close:'M5 5l14 14M19 5 5 19',
 ac:'M8 3v5m8-5v5M5 8h14v3a7 7 0 0 1-14 0zM12 18v4',
 shield:'M12 2 3 5v6q1 7 9 11 8-4 9-11V5zM8 11l3 3 5-5',
 battery:'M2 6h17v12H2zM22 10v4M5 9v6M8 9v6'
};
function icon(key){return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[key]+'"/></svg>'}
all('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.i)));
$('stateRow').insertAdjacentHTML('afterbegin',icon('shield'));
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
for(let i=0;i<3;i++){
 const b=$('scene'+i);
 b.insertAdjacentHTML('afterbegin',scenery(i));
 b.insertAdjacentHTML('beforeend','<span class="tick">'+icon('check')+'</span>');
}
function skin(day,interactive=false){
 document.documentElement.dataset.theme=day?'day':'night';
 const b=$('theme');b.innerHTML=icon(day?'quiet':'daily');
 if(interactive)b.firstElementChild.classList.add('turn');
 b.title=day?'切换至深色':'切换至浅色';b.setAttribute('aria-label',b.title);
 if(interactive)draw();else requestDraw()
}
let themeReveal=null,dayRequested=false;
function chooseTheme(day,interactive){
 dayRequested=day;
 if(themeReveal){themeReveal.skipTransition();themeReveal=null}
 if(!interactive||reduced.matches||!document.startViewTransition||!hostVisible||document.hidden){
  skin(day,interactive);return;
 }
 const r=$('theme').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
 const root=document.documentElement;
 const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
 root.style.setProperty('--x',x+'px');root.style.setProperty('--y',y+'px');
 root.style.setProperty('--radius',Math.ceil(radius)+'px');
 const reveal=document.startViewTransition(()=>{if(reveal===themeReveal)skin(day,true)});
 themeReveal=reveal;
 reveal.ready.catch(()=>{});
 reveal.finished.finally(()=>{if(themeReveal===reveal)themeReveal=null});
}
$('theme').onclick=()=>{
 const day=!dayRequested;
 chooseTheme(day,true);send('theme|'+(day?'day':'night'))
};
$('fans').innerHTML=repeat(2,i=>{
 const n=i+1,title='风扇 '+n;
 return '<section class="fan" aria-label="'+title+'"><div class="instrument"><div class="readout"><h2><span class="mark"></span>'+title+'</h2><div class="dial"><strong id="rpm'+n+'" class="rpm">···</strong><span class="unit">RPM</span></div><div class="aim">目标转速 <b id="goal'+n+'">···</b></div></div>'+rotor(n)+'</div><div class="between adjust"><div class="tabset"><button disabled id="auto'+n+'" aria-label="'+title+'自动" aria-pressed="true">自动</button><button disabled id="manual'+n+'" aria-label="'+title+'手动" aria-pressed="false">手动</button></div><p class="hint" id="hint'+n+'">等待实时读数</p></div>'+
 '<div class="control"><button disabled id="minus'+n+'" aria-label="'+title+'降低 100 RPM">−</button><div class="track"><input disabled type="range" aria-label="'+title+'目标转速" id="slider'+n+'" min="1700" max="5100" step="100" value="1700"></div><button disabled id="plus'+n+'" aria-label="'+title+'提高 100 RPM">+</button></div>'+
 '<div class="ends"><span>1700</span><span>5100</span></div></section>';
});
const text=(id,s)=>{if($(id).textContent!==String(s))$(id).textContent=s};
const pressed=(id,b)=>{if($(id).getAttribute('aria-pressed')!==String(b))$(id).setAttribute('aria-pressed',String(b))};
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let hostVisible=true;
const wheels=[new Impeller(1),new Impeller(2)];
function refreshMotion(){for(const f of wheels)f.refresh()}
function refreshView(){refreshMotion();if(hostVisible&&!document.hidden)requestDraw()}
const wheelObserver=new IntersectionObserver(list=>{
 for(const entry of list){
  const f=wheels.find(f=>f.el===entry.target);
  if(f){f.inView=entry.isIntersecting;f.refresh()}
 }
});
wheels.forEach(f=>wheelObserver.observe(f.el));
document.addEventListener('visibilitychange',refreshView);
reduced.addEventListener('change',refreshMotion);
const modalObserver=new MutationObserver(refreshMotion);
all('dialog').forEach(d=>modalObserver.observe(d,{attributeFilter:['open']}));
let toastTimer,live=false,can=false,last=null,preview=0,values=[0,0],trackTemp=false,historyList=[],armed=false;
const messages={
 battery:'已切换到电池供电。接通适配器后可手动调速。',mode:'当前由联想模式调速。选择均衡模式后可手动调速。',boost:'检测到固件强冷，请先在联想软件中关闭强冷。',sensor:'传感器读数不可用。确认独显和联想接口正常后重试。',hot:'温度达到保护阈值，已交还固件调速。请等待降温。',gap:'监测中断，已交还自动控制。',drift:'实际转速持续偏离目标，已交还自动控制。请检查其他调速工具。',applied:'已下发目标，转速将逐步变化。',restored:'已发送恢复自动调速指令。',modeok:'联想模式已切换。',modefail:'模式切换未确认，请检查供电或使用 Fn + Q。',
 uac:'未获得管理员权限。允许 AirGuard 运行后才能读取温度和调速。',start:'控制进程未启动。确认没有其他实例，再尝试连接。',binary:'控制程序缺失或校验失败，请重新解压完整软件包。',device:'设备、BIOS 或联想接口不匹配。为保护硬件，已禁用控制。',watch:'无法启动保护进程，已停止接管。',io:'控制连接中断，请检查转速。若风扇异常，请停止高负载并重启。',timeout:'硬件响应超时。请检查转速，必要时重启电脑。',release:'未确认恢复自动！请停止高负载并重启电脑。',settings:'设置保存或读取失败。请检查本地账户权限。',startup:'无法更改登录启动项。',rule:'无法启用规则，请重新选择程序。'
};
function notice(s){
 if($('rules').open){text('ruleInfo',s);return}
 if($('settings').open){text('settingInfo',s);return}
 text('feedback',s);$('feedback').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('feedback').hidden=true,2900)
}
function alertBox(s='',retry=false,waiting=false){$('alert').classList.toggle('waiting',waiting);$('alert').hidden=!s;text('problem',s);$('retry').hidden=!retry}
function setAllowed(ok){
 can=ok;
 for(let id of ['max','apply','linked'])$(id).disabled=!ok;
 $('arm').disabled=!ok||!rules.length;
 $('reset').disabled=!live;
 $('disarm').disabled=!live||!armed;
 for(let n of [1,2]){
  for(let k of ['slider','minus','plus','manual'])$(k+n).disabled=!ok;
  $('auto'+n).disabled=!ok||!last?.goals[n-1];
 }
}
function paintSlider(n,v){
 const el=$('slider'+n);el.value=v;el.style.setProperty('--pct',(+el.value-1700)/34+'%');
 el.setAttribute('aria-valuetext',el.value+' RPM');
 if(can){$('minus'+n).disabled=+el.value<=1700;$('plus'+n).disabled=+el.value>=5100}
}
const linked=()=>$('linked').checked;
function showPreview(n){
 if(!can)return;
 preview=n;const v=+$('slider'+n).value;
 for(let i of [1,2])if(i===n||linked()){
   paintSlider(i,v);wheels[i-1].mark(v,true,v<last.floor);
   text('goal'+i,v+' RPM');text('hint'+i,v<last.floor?'受温度保护，本次最低 '+last.floor+' RPM':'松开后应用 '+v+' RPM');
 }
}
function change(n,v){
 if(!can)return;
 preview=0;
 let next=last.plan.startsWith('curve')?[0,0]:values.slice();next[n-1]=v;
 if(linked())next=[v,v];
 values=next;
 send(next.some(Boolean)?'manual '+next.join(' '):'auto');
}
for(let n of [1,2]){
 let el=$('slider'+n);
 el.oninput=()=>showPreview(n);
 el.onchange=()=>change(n,+el.value);
 el.onpointercancel=()=>{preview=0;if(last)display(last)};
 // Returning the thumb to the starting value may not fire a change event.
 el.onpointerup=()=>requestAnimationFrame(()=>{if(preview===n&&last){preview=0;display(last)}});
 el.onblur=()=>{if(preview){preview=0;if(last)display(last)}};
 $('auto'+n).onclick=()=>change(n,0);
 $('manual'+n).onclick=()=>change(n,+el.value);
 $('minus'+n).onclick=()=>change(n,Math.max(1700,+el.value-100));
 $('plus'+n).onclick=()=>change(n,Math.min(5100,+el.value+100));
 paintSlider(n,1700)
}
$('linked').onchange=()=>notice(linked()?'下一次调节将同步两台风扇。':'现在可分别调节两台风扇。');
$('max').onclick=()=>send('manual 5100 5100');
$('reset').onclick=()=>{preview=0;send('auto')};
$('retry').onclick=()=>send('connect');
$('mode').onchange=()=>send('mode '+$('mode').value);
$('hide').onclick=()=>send('tray');
$('startup').onchange=()=>send('startup|'+Number($('startup').checked));
$('gear').onclick=()=>$('settings').showModal();
$('apps').onclick=()=>{renderRules();$('rules').showModal()};
all('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
function page(curve){
 const idx=sceneCmd.indexOf(last?.plan);
 if(curve&&idx>=0&&$('template').selectedIndex!==4){
  $('template').value=idx;draft=templates[idx].slice();fillNodes();
  text('draft','已载入当前方案，可调整节点后另存为我的曲线。')
 }
 if($('dash').hidden!==curve){
  const next=curve?$('curves'):$('dash');
  next.classList.add('switchPage');
 }
 $('curves').hidden=!curve;$('dash').hidden=curve;
 pressed('home',!curve);pressed('edit',curve);refreshMotion();draw()
}
$('home').onclick=()=>page(false);$('edit').onclick=()=>page(true);
function display(s){
 const curve=s.plan.startsWith('curve'),manual=s.plan.startsWith('manual');
 values=manual?s.plan.split(' ').slice(1).map(Number):s.goals.slice();
 if(s.block!=='ok')preview=0;
 setAllowed(s.block==='ok');
 const activeScene=renderScenes(s);
 $('mode').disabled=!s.ac||!!s.boost||['hot','sensor'].includes(s.block);
 if(document.activeElement!==$('mode')||$('mode').value!=s.mode)$('mode').value=[1,2,3,255,224].includes(s.mode)?s.mode:0;
 const ac=s.ac?'ac':'battery';
 if($('power').dataset.src!==ac){$('power').dataset.src=ac;$('power').innerHTML=icon(ac)+'<span>'+(s.ac?'已接电':'电池供电')+'</span>'}
 for(let [id,v,warn] of [['cpu',s.cpu,80],['gpu',s.gpu,70]]){
    text(id,v>0&&v<=115?v+'°C':'—');$(id).classList.toggle('hot',v>=warn)
 }
 for(let n of [1,2]){
    const a=s.fan[n-1],target=s.goals[n-1],want=values[n-1],real=a>=0&&a<=5500;
    text('rpm'+n,real?a:'—');
    wheels[n-1].measure(real?a:0);
    pressed('auto'+n,!target);pressed('manual'+n,!!target&&!curve);
    if(preview===n||(preview&&linked()))continue;
    wheels[n-1].mark(target,false,want>0&&want<target);
    paintSlider(n,want||Math.max(1700,Math.min(5100,a||1900)));
    text('goal'+n,target?target+' RPM':'系统自动');
    text('hint'+n,!can?'由联想固件控制':!target?'拖动滑块切换手动':curve?'曲线调速中':want<target?'已设 '+want+'，保护中':Math.abs(a-target)>200?'正在调节到 '+target+' RPM':'手动调速中');
 }
 text('status',(activeScene>=0?names[activeScene]:curve?'温控曲线':manual?'手动调速':'系统自动调速')+'　每秒更新');
 text('protect',can?'保护下限 '+s.floor+' RPM':'手动调速已锁定');
 alertBox(messages[s.block]||'');
}
function offline(s,retry){
 live=false;preview=0;last=null;values=[0,0];armed=false;setAllowed(false);
 renderScenes(null);
 for(let id of ['cpu','gpu','rpm1','rpm2','goal1','goal2'])text(id,'—');
 for(let n of [1,2]){
   wheels[n-1].measure(0);wheels[n-1].mark(0);text('hint'+n,'等待读取转速');
   paintSlider(n,1700);pressed('auto'+n,false);pressed('manual'+n,false)
 }
 $('mode').disabled=true;$('mode').value=0;$('power').innerHTML='';$('power').dataset.src='';
 text('status',retry?'未连接':'正在连接');text('protect','手动调速已锁定');text('ruleState','');alertBox(s,retry,!retry&&!!bridge)
 requestDraw()
}
function receive(raw){
 const a=raw.split('|'),k=a[0],v=a[1];
 if(k==='data'){
  let s={fan:[+a[1],+a[2]],cpu:+a[3],gpu:+a[4],mode:+a[5],boost:+a[6],ac:+a[7],goals:[+a[8],+a[9]],floor:+a[10],block:a[11],note:a[12],plan:a[13],t:Date.now()};
  live=true;last=s;display(s);
  if(!historyList.length||s.t-historyList.at(-1).t>500)historyList.push(s);
  historyList=historyList.filter(x=>x.t>s.t-61000);
  if(s.note!=='ok'&&messages[s.note])notice(messages[s.note]);
  requestDraw();return
 }
 if(k==='connecting')offline('正在连接联想控制接口，请留意管理员提示。',false);
 if(k==='fail')offline(messages[v]||messages.io,true);
 if(k==='theme')chooseTheme(v==='day',false);
 if(k==='visible'){hostVisible=v==='1';refreshView()}
 if(k==='startup')$('startup').checked=v==='1';
 if(k==='picked'){picked=v;text('game',picked+'.exe')}
 if(k==='warn')notice(messages[v]||messages.settings);
 if(k==='prefs')loadPrefs(raw.slice(6));
 if(k==='saved')notice('已保存到本机。');
 if(k==='rule'){
    armed=v!=='off';$('disarm').disabled=!armed;
    text('ruleState',v==='active'?'应用规则　'+a[2]:v==='wait'?'等待应用启动':'');
    if($('rules').open)text('ruleInfo',armed?'规则已启用。':'规则已停用。')
 }
}
