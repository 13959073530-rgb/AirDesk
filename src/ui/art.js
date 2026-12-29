function scenery(type){
 let seed=871+type;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const paint=(id,stops,dir='x2="0" y2="1"')=>`<linearGradient id="${id}" ${dir}>${stops.map((c,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
 const haze=(cx,cy,r,c)=>`<radialGradient id="haze${type}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"><stop stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><rect width="320" height="94" fill="url(#haze${type})"/>`;
 const stars=()=>repeat(62,i=>`<circle cx="${108+random()*215}" cy="${random()*49}" r="${i%7===0?.88:.44}" fill="white" opacity="${.2+random()*.65}"/>`);
 const mountain=(heights,amp,color)=>{let path='';
    heights.slice(1).forEach((y,i)=>{let x0=heights[i][0],y0=heights[i][1];
      for(let x=x0;x<y[0];x+=1.55)path+=`${x.toFixed(1)},${(y0+(y[1]-y0)*(x-x0)/(y[0]-x0)+amp*(random()-.5)).toFixed(1)} `;
    });
    return `<polygon points="${path}322,95 0,95" fill="${color}"/>`
 };
 const pines=(x,y,n,h,c)=>repeat(n,i=>{
   const k=random()*.8+.2;
   return `<path fill="${c}" transform="translate(${x+i*2.6} ${y+Math.cos(i*.3)*4}) scale(${(h*k)/24})" d="M0-27L-3-17L-1-18L-4-12L-2-13L-5-7L-3-8L-6 0H6L3-8L5-7L2-13L4-12L1-18L3-17Z"/>`
 });
 let s='';
 if(type===0){
   s=paint('night',['#192959','#2868a2','#56d5d5','#224371'])+
    `<path fill="url(#night)" d="M0 0H320V94H0Z"/>`+
    haze(222,50,79,'#78e6d8')+stars()+
    `<path d="M237 10a13 13 0 1 0 14.3 20A14 14 0 0 1 237 10" fill="#ebfcff"/>
    <path fill="#8ffaff" fill-opacity=".16" d="M70 38C160 35 171 43 227 23S287 9 320 0V15C221 27 207 47 70 38Z"/>
    <g class="skyTrace" stroke="#e1ffff" stroke-linecap="round">
    <path d="M154 26l28 -10" opacity=".64"/><path d="M154 26l8 -2.9" stroke-width="1.5"/>
    <path d="M182 35l18 -6.5" opacity=".36"/></g>`+
    mountain([[0,70],[152,34],[176,50],[199,42],[216,51],[234,47],[244,51],[267,35],[274,38],[302,20],[322,32]],3,'#387fa2')+
    mountain([[0,50],[159,45],[186,59],[214,53],[249,62],[268,50],[279,52],[318,32],[322,35]],2.6,'#235680')+
    `<path d="M0 60H320V94H0Z" fill="#4082a3"/>`+repeat(50,()=>`<rect x="${164+random()*115}" y="${61+random()*28}" width="${2+random()*26}" height=".7" fill="#a4f7ff" opacity="${.15+random()*.4}"/>`)+
    `<path fill="#163455" d="M0 43L130 46L179 54L212 62L248 69H0Z"/>`+pines(144,60,24,19,'#163455')+
    `<path fill="#101f3b" d="M0 58L162 64L267 94H0ZM320 61L216 94H320Z"/>`+
    pines(268,81,24,35,'#101f3b')+pines(139,76,26,31,'#101f3b')+pines(295,94,13,60,'#0b172b');
 }else if(type===1){
   s=paint('day',['#3862a3','#f2a579','#ffe39b','#ff9a67'])+
    `<path fill="url(#day)" d="M0 0H320V94H0Z"/>`+haze(239,48,82,'#ffda97')+
    `<circle cx="236" cy="41" r="17" fill="#fff5c4"/>
    <g fill="#ffe3c5" opacity=".63"><path d="M108 29L180 24L196 26L215 27ZM250 19L303 13H320V17ZM266 30L300 26L320 28Z"/></g>`+
    mountain([[0,61],[146,50],[160,34],[174,43],[189,37],[211,51],[223,47],[249,57],[295,26],[322,36]],3,'#c37468')+
    `<path fill="#ffdaa0" d="M295 26L287 37L291 35L283 42L284 38L269 44ZM188 37L207 49L191 43L194 46L184 42Z"/>`+
    mountain([[0,50],[170,42],[211,60],[233,54],[246,58],[283,46],[302,31],[322,44]],2.2,'#965669')+
    mountain([[0,38],[147,34],[208,65],[245,69],[276,55],[291,56],[322,39]],2,'#583e61')+
    `<path fill="#ef9678" d="M115 65H320V94H115Z"/><path fill="#ffd28d" d="M225 65h20l12 29h-47z"/>`+
    repeat(48,()=>`<rect x="${174+random()*120}" y="${65+random()*28}" width="${3+random()*24}" height=".85" fill="#994761" opacity="${random()*.8}"/>`)+
    `<path fill="#352f50" d="M0 48L134 41L194 64L234 73H0ZM320 53L253 70L234 76H320Z"/>
    <g class="birds" fill="none" stroke="#542f49" stroke-width="1.1"><path d="M203 18q4 0 6 3q1-4 6-5M214 25q3-1 4 1q1-3 4-3M269 14q3 0 5 2q1-3 4-3"/></g>`+
    pines(284,74,18,16,'#352f50')+
    `<path fill="#1b1b31" d="M0 54L130 53L180 72L262 94H0ZM320 66L254 94H320Z"/>`+
    pines(151,79,22,32,'#1b1b31')+pines(288,95,16,42,'#1b1b31');
 }else{
   s=paint('synth',['#251859','#713490','#ff6885','#582066'])+
    `<path fill="url(#synth)" d="M0 0H320V94H0Z"/>`+haze(230,44,86,'#fa649a')+stars()+
    paint('sun',['#ffce87','#ff678d','#ec378b'])+
    `<clipPath id="horizon"><circle cx="235" cy="42" r="27"/></clipPath><g clip-path="url(#horizon)" fill="url(#sun)"><path d="M204 14H267V36H204Z M204 37H267V41H204Z M204 43H267V47H204Z M204 50H267V53H204Z M204 56H267V60H204Z"/></g>`+
    repeat(2,j=>repeat(38,i=>{
      let x=108+i*6,h=5+(Math.min(1,Math.abs(x-235)/68))*random()*42-j*4,y=66-h;
      return `<rect x="${x}" y="${y}" width="${4+random()*10}" height="${h}" fill="${j?'#161638':'#482765'}"/><path stroke="${i%2?'#ff6fa8':'#65bbff'}" stroke-width=".8" d="M${x} ${y}v${h*.52}" opacity=".85"/>`+repeat(Math.max(0,Math.floor(h/5)),k=>`<path d="M${x+2} ${y+3+k*4}h${random()*4}" stroke="#ef95ed" stroke-width=".7" opacity="${random()*.76}"/>`)
    }))+
    `<path fill="#130f32" d="M0 63H320V94H0Z"/>
    <path d="M235 63L115 94H315Z" fill="#422459"/>
    <path fill="#ff4e9c" d="M235 63L129 94H100ZM235 63L320 84V91Z"/>
    <path fill="#8babff" d="M235 63L320 93V94H304ZM235 63L142 94H135Z"/>
    <path d="M235 63L264 94H257ZM235 63L194 94H184Z" fill="#ffd2ff"/>
    <path d="M120 74L235 63L320 70M235 63L320 78" fill="none" stroke="#c592ff"/>
    <path d="M288 41v-29l7-4v36M284 46V28L281 30V48" fill="#1c143e" stroke="#f44c9f"/>
    <g class="streaks" stroke-linecap="round" fill="none" stroke-width="2">
    <path d="M230 65L111 96M241 65L340 96" stroke="#ffe3fb" pathLength="100"/>
    <path d="M229 67L171 96M241 67L292 96" stroke="#bbffff" pathLength="100"/></g>`;
 }
 return `<svg class="land" aria-hidden="true" viewBox="0 0 320 94" preserveAspectRatio="xMaxYMid slice">${s}</svg>`
}
function rotor(n){
 const tag=s=>s+n;
 const ref=s=>'url(#'+tag(s)+')';
 const path='M97 68C95 52 90 37 65 22Q72 18 82 18C104 37 107 52 104 68Z';
 return `<div class="rotor" id="rotor${n}" aria-hidden="true"><svg viewBox="0 0 200 200">
 <defs>
 <linearGradient id="${tag('blade')}" x1="0" x2=".97" y1="0" y2=".42">
 <stop stop-color="#142030"/><stop offset=".28" stop-color="currentColor" stop-opacity=".9"/><stop offset=".48" stop-color="#517093"/><stop offset=".7" stop-color="#24364e"/><stop offset="1" stop-color="#080f1b"/>
 </linearGradient>
 <radialGradient id="${tag('cone')}"><stop offset=".38" stop-color="#000811" stop-opacity=".8"/><stop offset=".67" stop-color="#111b27" stop-opacity="0"/><stop offset=".93" stop-color="#08101e" stop-opacity=".19"/><stop offset="1" stop-color="#030a17" stop-opacity=".89"/></radialGradient>
 <linearGradient id="${tag('metal')}" x1="0" x2=".75" y1=".05" y2="1"><stop stop-color="#9aabbe"/><stop offset=".17" stop-color="#4c596e"/><stop offset=".47" stop-color="#232e40"/><stop offset=".76" stop-color="#111927"/><stop offset="1" stop-color="#414b5b"/></linearGradient>
 <linearGradient id="${tag('rim')}" x1="0" x2=".85" y1="0" y2="1"><stop stop-color="#182131"/><stop offset=".23" stop-color="#70839a"/><stop offset=".48" stop-color="#141b2a"/><stop offset=".87" stop-color="#414c61"/><stop offset="1" stop-color="#8d9bb2"/></linearGradient>
 <linearGradient id="${tag('gloss')}" x1="0" x2=".75" y1=".1" y2=".9"><stop stop-color="currentColor" stop-opacity=".22"/><stop offset=".45" stop-color="currentColor" stop-opacity="0"/><stop offset="1" stop-color="#050719" stop-opacity=".58"/></linearGradient>
 </defs>
 <circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="1.55 3.48" stroke-width="4"/>
 <circle id="arc${n}" cx="100" cy="100" r="96" pathLength="100" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" transform="rotate(-90 100 100)" stroke-dasharray="100 100" stroke-dashoffset="100" opacity="0"/>
 <circle cx="100" cy="100" r="88" stroke="${ref('rim')}" stroke-width="2" fill="#070c16"/>
 <circle cx="100" cy="100" r="85" stroke="currentColor" stroke-opacity=".4" fill="none"/>
 </svg>
 <svg viewBox="0 0 200 200" class="rotating">
 <clipPath id="${tag('aperture')}"><circle cx="100" cy="100" r="84"/></clipPath>
 <g clip-path="${ref('aperture')}">
 ${repeat(29,i=>`<g transform="rotate(${360*i/29} 100 100)"><path d="${path}" fill="${ref('blade')}" stroke="#000616" stroke-width="1.3"/><path d="M67 21C86 31 98 48 98 68" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".86"/></g>`)}
 </g></svg>
 <svg viewBox="0 0 200 200">
 <circle cx="100" cy="100" r="85" fill="${ref('cone')}"/><circle cx="100" cy="100" r="85" fill="${ref('gloss')}"/>
 <circle cx="100" cy="100" r="34" stroke="#080b12" stroke-width="3" fill="${ref('rim')}"/><circle cx="100" cy="100" r="32" fill="${ref('metal')}"/>
 ${repeat(12,i=>`<circle cx="100" cy="100" r="${18+i*1.1}" stroke="#fff" stroke-width=".4" stroke-opacity=".12" fill="none"/>`)}
 <g fill="currentColor" transform="translate(100 100) scale(.165)">
 ${repeat(6,i=>`<path transform="rotate(${60*i})" d="M-4 -22C-15 -51 -40 -53 -70 -59Q-77 -61 -69 -69Q-45 -95 -16 -95C5 -95 25 -57 12 -19Q5 -24 -4 -22Z"/>`)}
 <circle r="14"/></g>
 <g class="needle" id="needle${n}"><circle cx="100" cy="4" r="7.5" fill="#0b1421" stroke="currentColor" stroke-width="2.5"/>
 <circle cx="100" cy="4" r="4.3" fill="#fff"/></g>
 </svg></div>`
}

// Render steady rotation on the compositor. Only rebuild the short acceleration
// segment when the measured RPM changes. Angular position is in turns, time in ms.
class Impeller {
 constructor(n){
  this.el=$('rotor'+n);
  this.wheel=this.el.querySelector('.rotating');
  this.arc=$('arc'+n);
  this.pointer=$('needle'+n);
  this.angle=0;this.rate=0;this.from=0;this.started=0;
  this.rpm=0;this.inView=false;this.tracks=[];
 }
 sample(t){
  const dt=Math.max(0,t-this.started),ramp=Math.min(dt,440);
  const rate=this.from+(this.rate-this.from)*ramp/440;
  return {angle:(this.angle+(this.from+rate)*ramp/2+(dt-ramp)*this.rate)%1, rate};
 }
 refresh(){
  const play=hostVisible&&!document.hidden&&this.inView&&!$('dash').hidden&&
    !reduced.matches&&!$('settings').open&&!$('rules').open&&this.rpm>0;
  // Deliberately slower than the physical rotor so individual blades remain legible.
  const rate=play?this.rpm/17000000:0;
  if(this.rate===rate)return;
  const now=document.timeline.currentTime??performance.now(),prev=this.sample(now);
  for(const a of this.tracks)a.cancel();
  this.tracks=[];
  this.from=play?prev.rate:0;this.rate=rate;this.angle=prev.angle;this.started=now;
  const spin=t=>'rotate('+t+'turn)';
  this.wheel.style.transform=spin(prev.angle);
  if(!play)return;
  // A quadratic distance curve gives a linear speed ramp without resetting phase.
  const sum=this.from+rate, end=prev.angle+sum*220;
  const easing='cubic-bezier(0.333333,'+(this.from*2/(sum*3))+',0.666667,'+(1-rate*2/(sum*3))+')';
  const start=this.wheel.animate({transform:[spin(prev.angle),spin(end)]},{duration:440,easing});
  const cruise=this.wheel.animate({transform:[spin(end),spin(end+1)]},{delay:440,duration:1/rate,iterations:Infinity,easing:'linear'});
  start.startTime=cruise.startTime=now;
  this.tracks=[start,cruise];
 }
 measure(rpm){
  if(this.rpm===rpm)return;
  this.rpm=rpm;
  this.arc.style.strokeDashoffset=String(100-Math.min(rpm/51,100));
  this.arc.style.opacity=rpm?'1':'0';
  this.refresh();
 }
 mark(rpm,drag=false,limited=false){
  const p=this.pointer;
  p.classList.toggle('follow',!!rpm&&p.classList.contains('shown')&&!drag);
  p.classList.toggle('shown',rpm>0);
  p.classList.toggle('tracking',drag);
  p.classList.toggle('limited',limited);
  if(rpm>0)p.style.transform='rotate('+Math.min(1,rpm/5100)+'turn)';
 }
}
