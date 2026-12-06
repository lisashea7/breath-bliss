function holdDotOpacity(duration,within,index){const t=Math.max(0,Math.min(1,(duration-index-within)/.8));return t*t*(3-2*t)}
'use strict';
const $=id=>document.getElementById(id);
const presets=[['Prepare for sleep','Gentle slow breathing','#f9e9c5','#FF7810','#FFC040',.58,[4,0,6,0]],['Relax','Slow breathing','#f9e5ca','#FF9630','#FFD060',.75,[4,0,6,0]],['Release stress','Extended exhalation','#e1eed8','#57984F','#A5D88B',.84,[3,0,6,0]],['Restore balance','Resonance-paced breathing','#dceee5','#369C80','#91DEC0',.9,[5,0,5,0]],['Regain focus','Box breathing','#dcecf0','#4691D7','#6EC1F0',1,[4,4,4,4]],['Refresh','Daytime breathing','#e0ecfa','#529EE8','#B2E5FF',1,[3,0,3,0]]];
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const total=d=>d.reduce((a,b)=>a+b,0);
function phaseAt(t,d){let cycle=Math.floor(t/total(d)),within=t-cycle*total(d);for(let phase=0;phase<4;phase++){if(d[phase]>0&&within<d[phase])return {cycle,phase,within,duration:d[phase]};within-=d[phase]}return {cycle:cycle+1,phase:0,within:0,duration:d[0]}}
let selected=1,mode='cycles',choice={minutes:'5',cycles:'10'},custom={minutes:15,cycles:30},state='menu',elapsed=-5,last=0,marker='',frame=0,session=null,ctx=null,voice=null;
const explanations=['A gentle rhythm for winding down before bed. It is not proven to induce sleep.','Slow, comfortable breathing may support relaxation. Benefits vary.','A longer exhale offers a different rhythm for a stressful moment; it is not proven superior to equal breathing.','Six breaths per minute is near typical cardiovascular resonance. Your individual resonance is not measured.','Four equal phases provide a structured attention exercise. Shorten or omit holds if uncomfortable.','A gentle daytime pause at ten breaths per minute. Increased alertness is not established.'];
function warning(d){return total(d)>20||d[1]>5||d[3]>5||d[0]>10||d[2]>10||total(d)<5?'This rhythm may be demanding. Shorten long phases or holds, or slow a rapid rhythm. Never force breathing. These are comfort reminders, not medical safety limits.':''}
function showWarning(id,d){let w=warning(d);$(id).textContent=w;$(id).hidden=!w}
const originals=presets.map(p=>p[6].slice());let once=null,draft=null;
const key='breath-bliss-v02';
function read(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
function save(){try{localStorage.setItem(key,JSON.stringify({selected,mode,choice,custom,version:3,patterns:presets.map(p=>p[6]),settings:Object.fromEntries(['guided','sound','volume','brightness','palette'].map(k=>[k,k==='guided'?$(k).checked:$(k).value])),interrupted:session&&elapsed<session.target?{session,elapsed}:null}))}catch{}}
function pattern(){return once&&once.i===selected?once.d:presets[selected][6]}
const palettes={amber:['#FF9630','#FFD060'],blue:['#4691D7','#6EC1F0'],green:['#57984F','#A5D88B'],teal:['#369C80','#91DEC0']};
function chosen(){let p=presets[selected].slice();p[6]=pattern().slice();let c=palettes[$('palette').value];if(c){p[3]=c[0];p[4]=c[1]}return p}
function panel(){let yes=!!session&&elapsed<session.target;$('resumePanel').hidden=!yes;$('begin').textContent=yes?'Begin new session':'Begin';if(yes)$('resumeInfo').textContent=`${session.p[0]} · ${Math.max(0,Math.floor(elapsed/session.length))} of ${session.count} cycles completed`}
function durationSpec(){return {mode,value:choice[mode]==='custom'?custom[mode]:Number(choice[mode])}}
function countFor(spec,d){return spec.mode==='minutes'?Math.ceil(spec.value*60/total(d)):spec.value}
function count(){return countFor(durationSpec(),pattern())}
function applySessionEdit(kind){
 if(!session||elapsed>=session.target||session.p[0]!==presets[selected][0])return;
 const completed=Math.max(0,Math.floor(elapsed/session.length)), settling=elapsed<0;
 if(kind==='pattern'){session.p[6]=pattern().slice();session.length=total(session.p[6]);once=null;}
 if(kind==='duration')session.durationSpec=durationSpec();
 if(session.durationSpec)session.count=countFor(session.durationSpec,session.p[6]);
 session.target=session.count*session.length;
 elapsed=settling?-5:completed*session.length;
 if(completed>=session.count){session=null;elapsed=-5;$('sessionNotice').textContent='Your revised duration is already complete.';$('sessionNotice').hidden=false;}
 save();
}
function refreshSessionSettings(){
 const i=presets.findIndex(p=>p[0]===session.p[0]);
 if(i>=0){const colors=palettes[$('palette').value]||presets[i].slice(3,5);session.p[3]=colors[0];session.p[4]=colors[1];}
 session.guided=$('guided').checked;session.sound=$('sound').value;session.volume=Number($('volume').value)/100;session.brightness=Number($('brightness').value)/100;
}
function render(){ $('intentions').replaceChildren();presets.forEach((p,i)=>{let b=document.createElement('button');b.className='intention';b.style.background=p[2];b.setAttribute('aria-pressed',i===selected);let s=document.createElement('strong');s.textContent=p[0];let sub=document.createElement('small');sub.textContent=p[1];b.append(s,sub);b.onclick=()=>{selected=i;once=null;render()};$('intentions').append(b)});$('whyText').textContent=explanations[selected];showWarning('menuWarning',pattern());$('pattern').textContent='Inhale / hold / exhale / hold: '+pattern().join(' / ')+' sec';document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));$('durations').replaceChildren();(mode==='minutes'?['2','5','10','custom']:['5','10','20','custom']).forEach(n=>{let b=document.createElement('button');b.textContent=n==='custom'?'Custom':n;b.setAttribute('aria-pressed',choice[mode]===n);b.onclick=()=>{choice[mode]=n;if(n!=='custom')applySessionEdit('duration');render()};$('durations').append(b)});$('customWrap').hidden=choice[mode]!=='custom';$('custom').value=custom[mode];estimate();panel();save()}
function estimate(){let n=count(),s=n*total(pattern());$('estimate').textContent=`${n} cycles · ${Math.floor(s/60)}m ${s%60}s (+ settling and fade)`}
function show(id){for(let name of ['menu','preferences','customPage','science','screen'])$(name).hidden=name!==id}
function silence(){if(voice){try{voice.stop()}catch{}voice=null}}
function cue(inward){if(!ctx||ctx.state!=='running'||session.volume===0)return;silence();try{let t=ctx.currentTime,d=1.5,o=ctx.createOscillator(),g=ctx.createGain(),curve=new Float32Array(128);for(let j=0;j<128;j++){let x=j/127;curve[j]=(inward?x**1.5*Math.min(1,(1-x)/.18):(1-x)**1.5*Math.min(1,x/.18))*session.volume*.12}o.type='sine';o.frequency.value=294;g.gain.setValueCurveAtTime(curve,t,d);o.connect(g);g.connect(ctx.destination);voice=o;o.onended=()=>{if(voice===o)voice=null;o.disconnect();g.disconnect()};o.start(t);o.stop(t+d)}catch{}}
function controls(){let paused=state==='paused',done=state==='done';$('home').hidden=!(paused||done);$('play').hidden=!paused;$('progress').hidden=!paused;$('surface').setAttribute('aria-label',paused?'Resume breathing':done?'Session complete':'Pause breathing');if(paused||done){$('words').style.opacity=0;$('dots').style.opacity=0}if(paused)$('progress').textContent=`${Math.max(0,Math.floor(elapsed/session.length))} of ${session.count} cycles completed`}
function rgb(h){return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16))}
function paint(u){let p=session.p,s=smooth(u),a=rgb(p[3]),b=rgb(p[4]),c=a.map((v,i)=>Math.round(v+(b[i]-v)*s)).join(','),alpha=(.48+.52*s)*p[5]*session.brightness,r=50+46*s;$('glow').style.background=`radial-gradient(ellipse ${r}% ${r*.9}% at center,rgba(${c},${alpha}) 0%,rgba(${c},${alpha*.8}) 30%,rgba(${c},${alpha*.3}) 65%,transparent 100%)`}
function draw(now){if(state!=='running')return;elapsed+=(now-last)/1000;last=now;let w=$('words'),dots=$('dots');if(elapsed>=session.target+2){state='done';save();$('glow').style.opacity=0;silence();controls();return}if(elapsed>=session.target){paint(0);$('glow').style.opacity=Math.max(0,1-(elapsed-session.target)/2);w.style.opacity=0;dots.style.opacity=0}else if(elapsed<0){paint(0);w.textContent='Settle in';w.style.top='47%';w.style.opacity=.85*smooth(Math.min((elapsed+5)/1.2,-elapsed/1.2));dots.style.opacity=0}else{let {cycle,phase,within,duration}=phaseAt(elapsed,session.p[6]),x=within/duration,hold=phase===1||phase===3,guided=session.guided&&cycle<2;paint(phase===0?x:phase===1?1:phase===2?1-x:0);w.textContent=['Breathe in','Hold','Breathe out','Hold'][phase];w.style.top=hold?'42%':'47%';w.style.opacity=guided?.85*smooth(Math.min(within/.6,(duration-within)/1.2)):0;if(hold&&dots.children.length!==duration)dots.replaceChildren(...Array.from({length:duration},()=>document.createElement('i')));dots.style.top=guided&&hold?'54%':'50%';dots.style.opacity=hold?.30*smooth(Math.min(within/.8,1)):0;if(hold)for(let i=0;i<duration;i++)dots.children[i].style.opacity=holdDotOpacity(duration,within,i);let m=`${cycle}:${phase}`;if(m!==marker){if((phase===0||phase===2)&&(session.sound==='all'||(session.sound==='two'&&cycle<3)))cue(phase===0);marker=m;save()}}frame=requestAnimationFrame(draw)}
function begin(){if(session&&elapsed<session.target){$('replaceDialog').showModal();return}startNew()}
function startNew(){$('sessionNotice').hidden=true;let p=chosen(),n=count();once=null;session={p,durationSpec:durationSpec(),count:n,length:total(p[6]),target:n*total(p[6]),guided:$('guided').checked,sound:$('sound').value,volume:Number($('volume').value)/100,brightness:Number($('brightness').value)/100};if(session.sound!=='none'){try{ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{})}catch{}}elapsed=-5;marker='';state='running';save();$('glow').style.opacity=1;show('screen');controls();last=performance.now();frame=requestAnimationFrame(draw)}
function pause(){if(state!=='running')return;state='paused';cancelAnimationFrame(frame);silence();controls();save()}
function resume(){if(!session||elapsed>=session.target)return;refreshSessionSettings();try{if(session.sound!=='none'){ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{})}}catch{}elapsed=elapsed<0?-5:Math.floor(elapsed/session.length)*session.length;marker='';state='running';$('glow').style.opacity=1;show('screen');controls();last=performance.now();save();frame=requestAnimationFrame(draw)}
$('surface').onclick=()=>{if(state==='running')pause();else if(state==='paused')resume()};
$('home').onclick=()=>{cancelAnimationFrame(frame);silence();if(elapsed>=session.target)session=null;state='menu';show('menu');render()};
$('resume').onclick=resume;$('end').onclick=()=>{session=null;elapsed=-5;render()};$('begin').onclick=begin;
$('replaceNo').onclick=()=> $('replaceDialog').close();
$('replaceYes').onclick=()=>{ $('replaceDialog').close();startNew() }; 
function preview(){let p=chosen(),c=p[4],a=Number($('brightness').value)/100*p[5];$('preview').style.background=`radial-gradient(ellipse 75% 90% at center,${c}${Math.round(a*255).toString(16).padStart(2,'0')} 0%,transparent 100%),#000`}
$('settings').onclick=()=>{show('preferences');preview()};$('back').onclick=()=>{show('menu');render()};
for(let k of ['guided','sound','volume','brightness','palette'])$(k).oninput=()=>{preview();save()};
$('restore').onclick=()=>{$('guided').checked=true;$('sound').value='two';$('volume').value=40;$('brightness').value=75;$('palette').value='auto';preview();save()};
$('night').onclick=()=>{$('brightness').value=25;$('palette').value='amber';preview();save()};
$('scienceOpen').onclick=$('scienceFromWhy').onclick=()=>{show('science');window.scrollTo(0,0)};$('scienceBack').onclick=()=>{show('menu');render()};
function edit(){showWarning('draftWarning',draft); $('customTitle').textContent=presets[selected][0];$('phaseControls').replaceChildren();['Breathe in','Hold after inhale','Breathe out','Hold after exhale'].forEach((name,i)=>{let row=document.createElement('div');row.className='phaseRow';let label=document.createElement('span');label.textContent=name;row.append(label);for(let delta of [-1,0,1]){if(!delta){let o=document.createElement('output');o.textContent=draft[i];row.append(o);continue}let b=document.createElement('button');b.textContent=delta<0?'−':'+';b.setAttribute('aria-label',`${delta<0?'Decrease':'Increase'} ${name}`);b.disabled=delta<0?draft[i]<=(i%2?0:1):draft[i]>=15;b.onclick=()=>{draft[i]+=delta;edit()};row.append(b)}$('phaseControls').append(row)});$('rate').textContent=`${total(draft)} seconds per cycle · ${(60/total(draft)).toFixed(1)} breaths/min`}
$('customize').onclick=()=>{draft=pattern().slice();edit();show('customPage')};$('cancelCustom').onclick=()=>show('menu');$('savePattern').onclick=()=>{presets[selected][6]=draft.slice();once=null;applySessionEdit('pattern');show('menu');render()};$('oncePattern').onclick=()=>{once={i:selected,d:draft.slice()};applySessionEdit('pattern');show('menu');render()};$('resetPattern').onclick=()=>{presets[selected][6]=originals[selected].slice();once=null;draft=pattern().slice();applySessionEdit('pattern');edit();save()};
$('modes').onclick=e=>{if(e.target.dataset.mode){mode=e.target.dataset.mode;if(choice[mode]!=='custom')applySessionEdit('duration');render()}};$('custom').oninput=()=>{custom[mode]=Math.max(1,Math.min(120,Math.floor(Number($('custom').value)||1)));estimate();save()};$('custom').onchange=()=>{$('custom').value=custom[mode];applySessionEdit('duration');panel();save()};document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();save()}});window.addEventListener('pagehide',()=>{pause();save()});
let stored=read();if(Number.isInteger(stored.selected)&&presets[stored.selected])selected=stored.selected;if(['minutes','cycles'].includes(stored.mode))mode=stored.mode;if(stored.choice)choice=stored.choice;if(stored.custom)custom=stored.custom;if(Array.isArray(stored.patterns))stored.patterns.forEach((d,i)=>{if(presets[i]&&Array.isArray(d)&&d.length===4&&d.every((v,j)=>Number.isInteger(v)&&v>=(j%2?0:1)&&v<=15))presets[i][6]=(stored.version!==3&&i===0&&d.join()==='4,0,8,0')?originals[0].slice():d});if(stored.settings)for(let k of ['guided','sound','volume','brightness','palette'])if(k in stored.settings){if(k==='guided')$(k).checked=!!stored.settings[k];else $(k).value=stored.settings[k]}if(stored.interrupted?.session && Number.isFinite(stored.interrupted.elapsed) && stored.interrupted.session.target>stored.interrupted.elapsed){session=stored.interrupted.session;elapsed=stored.interrupted.elapsed}render();

// PWA integration: no changes to breathing timing or saved preferences.
let wake=null, wakePending=false;
async function syncWake(){const wanted=state==='running'&&!document.hidden;if(!wanted){if(wake){const old=wake;wake=null;try{await old.release()}catch{}}return;}if(wake||wakePending||!navigator.wakeLock)return;wakePending=true;try{const lock=await navigator.wakeLock.request('screen');if(state!=='running'||document.hidden){await lock.release();return;}wake=lock;lock.addEventListener('release',()=>{if(wake===lock)wake=null;});}catch{}finally{wakePending=false;}}
const originalControls=controls;controls=function(){originalControls();void syncWake();};
document.addEventListener('visibilitychange',()=>void syncWake());
window.addEventListener('pagehide',()=>void syncWake());
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
 const status=$('offlineStatus');
 navigator.serviceWorker.register('./sw.js').then(reg=>{
  function updateNotice(){if(reg.waiting&&navigator.serviceWorker.controller)status.textContent='Update ready. Close all Breath Bliss windows and reopen after your session.';}
  reg.addEventListener('updatefound',()=>{const worker=reg.installing;if(worker)worker.addEventListener('statechange',updateNotice);});
  navigator.serviceWorker.ready.then(()=>{status.textContent='Offline files saved on this device.';updateNotice();});
  window.addEventListener('online',()=>reg.update().catch(()=>{}));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state!=='running')reg.update().catch(()=>{});});
 }).catch(()=>{status.textContent='Offline setup unavailable. You can still use Breath Bliss online.';});
}
