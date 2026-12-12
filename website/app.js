'use strict';
const $ = id => document.getElementById(id);
const names = ['Grouped', 'Buffered', 'Per lane'];
const source = 'aeb3e323e43b152e2d4a0bb490568bb2495be55e';
let atlas, selected, arm = 0, cycle = 0, timer, remaining = 0, oldNote = null;
let notes = {};
try { notes = JSON.parse(localStorage.getItem('backpressure-notes-v1') || '{}'); } catch { $('notice').textContent = 'Saved notes could not be read. New notes can still be exported.'; }
function stop() { clearInterval(timer); timer = null; $('play').textContent = 'Play 16 cycles'; }
function candidates() { return atlas.cases.filter(c => $('filter').value === 'all' || Boolean(c.arms[0].nonservice.length) === ($('filter').value === 'uneven')); }
function options() {
 const choices = candidates();
 $('pattern').replaceChildren(...choices.map(c => new Option(`${c.word} · ${c.arms[0].nonservice.length ? 'uneven' : 'no nonservice'}`, c.id)));
 if (!choices.some(c => c.id === selected?.id)) selected = choices[0];
 $('pattern').value = selected.id;
 $('selection').textContent = `${choices.length} patterns in this view. Rotations retain their reset phase.`;
 render();
}
function svgNode(tag, attrs, text) {
 const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
 for (const [key, val] of Object.entries(attrs)) node.setAttribute(key, val);
 if (text !== undefined) node.textContent = text;
 return node;
}
function draw() {
 const dark = document.documentElement.dataset.theme === 'dark';
 const ink = dark ? '#edf2f1' : '#253d4b', idle = dark ? '#70838c' : '#b8c4c9', active = dark ? '#b4cbe6' : '#304f70';
 const record = selected.arms[arm].trace[cycle];
 const svg = $('flow');
 svg.replaceChildren(svgNode('title', {id:'flow-title'}, 'Selected-cycle arbitration flow'),svgNode('desc',{id:'flow-desc'},'Inputs 0 and 2 feed lane 0. Inputs 1 and 3 feed lane 1. Dark rails indicate accepted tokens.'));
 const defs=svgNode('defs',{}), gradient=svgNode('linearGradient',{id:'panel-shade',x1:'0%',x2:'100%'});
 gradient.append(svgNode('stop',{offset:'0%','stop-color':dark?'#344e5e':'#e2e8ec'}),svgNode('stop',{offset:'100%','stop-color':dark?'#2c404c':'#fbfcfa'}));defs.append(gradient);svg.append(defs);
 svg.append(svgNode('rect',{x:248,y:55,width:130,height:190,rx:10,fill:'url(#panel-shade)',stroke:idle}));
 svg.append(svgNode('text',{x:313,y:135,'text-anchor':'middle',fill:ink,'font-size':16},arm===2?'Per-lane':'Shared group'));
 svg.append(svgNode('text',{x:313,y:159,'text-anchor':'middle',fill:ink,'font-size':13},arm===1?'2-slot outputs':arm===2?'round-robin':'round-robin'));
 for(let src=0;src<4;src++) {
  const lane=src%2,y=48+src*65, end=lane?210:90, fire=record[lane+1]===src;
  const group=svgNode('g',fire?{class:'rail-pulse'}:{});
  group.append(svgNode('path',{d:`M 135 ${y} C 210 ${y} 205 ${end} 270 ${end} L 470 ${end}`,fill:'none',stroke:fire?active:idle,'stroke-width':fire?5:1.5,'stroke-dasharray':fire?'none':'4 5'}));
  group.append(svgNode('rect',{x:23,y:y-18,width:110,height:36,rx:6,fill:fire?active:'none',stroke:fire?active:idle}));
  group.append(svgNode('text',{x:78,y:y+5,'text-anchor':'middle',fill:fire?(dark?'#233440':'#ffffff'):ink,'font-size':14},`Input ${src}`));
  for(let tick=0;tick<3;tick++) group.append(svgNode('line',{x1:146+tick*10,y1:y-3,x2:146+tick*10,y2:y+3,stroke:idle}));
  svg.append(group);
 }
 for(let lane=0;lane<2;lane++) {
  const y=lane?210:90,ready=Boolean(record[0]&(1<<lane));
  svg.append(svgNode('rect',{x:470,y:y-27,width:145,height:54,rx:7,fill:'none',stroke:ready?active:idle,'stroke-width':ready?2:1}));
  svg.append(svgNode('text',{x:542,y:y-2,'text-anchor':'middle',fill:ink,'font-size':15},`Lane ${lane}`));
  svg.append(svgNode('text',{x:542,y:y+17,'text-anchor':'middle',fill:ink,'font-size':12},ready?'Ready':'Paused'));
 }
 svg.append(svgNode('text',{x:320,y:285,'text-anchor':'middle',fill:ink,'font-size':12},`Saved measured cycle ${cycle+1} · ${names[arm]}`));
}
function render() {
 stop();
 const a=selected.arms[arm];
 $('case-title').textContent = `Pattern ${selected.word} · period ${selected.word.length}`;
 $('verdict').textContent = a.nonservice.length ? `${a.nonservice.length===1?'Input':'Inputs'} ${a.nonservice.join(' and ')} received no tokens in the measured window despite readiness on their lane.` : 'Every input with a ready opportunity received tokens in the measured window.';
 $('comparison').replaceChildren(...selected.arms.map((s,i)=>{const d=document.createElement('div');d.className='compact';const n=document.createElement('span');n.textContent=names[i];const v=document.createElement('strong');v.textContent=`${s.nonservice.length} unserved`;d.append(n,v);return d;}));
 $('counts').replaceChildren(...a.counts.map((n,i)=>{const d=document.createElement('div');d.className=`count${a.nonservice.includes(i)?' zero':''}`;const label=document.createElement('span');label.textContent=`Input ${i}`;const value=document.createElement('strong');value.textContent=n;const unit=document.createElement('span');unit.textContent=a.opportunities[i%2]?'tokens':'lane never ready';d.append(label,value,unit);return d;}));
 document.querySelectorAll('[data-arm]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.arm)===arm));
 $('note-text').textContent=notes[selected.word]||'No note for this pattern.';
 tick();
}
function tick() {
 $('cycle').value=cycle;$('cycle-number').textContent=`${cycle+1} / 128`;
 $('prev').disabled=cycle===0;$('next').disabled=cycle===127;
 $('tape').replaceChildren(...[...selected.word].map((mask,i)=>{const span=document.createElement('span');span.textContent=mask;span.className=i===(32+cycle)%selected.word.length?'current':'';return span;}));
 const t=selected.arms[arm].trace[cycle];
 $('cycle-status').textContent=`Cycle ${cycle+1}: ${[0,1].map(l=>`lane ${l} ${t[l+1]>=0?`accepted input ${t[l+1]}`:t[0]&(1<<l)?'ready, no transfer':'paused'}`).join('; ')}.`;
 draw();
}
async function load() {
 $('error').hidden=true;$('load').hidden=false;
 try {
  const response=await fetch('atlas.json');if(!response.ok)throw Error(response.status);
  atlas=await response.json();if(atlas.cases.length!==316)throw Error('incomplete atlas');
  selected=atlas.cases.find(c=>c.word==='13')||atlas.cases.find(c=>c.arms[0].nonservice.length);
  $('workspace').hidden=false;$('export').disabled=false;options();
 } catch { $('error').hidden=false; } finally { $('load').hidden=true; }
}
$('retry').addEventListener('click',load);
$('filter').addEventListener('change',options);
$('pattern').addEventListener('change',()=>{selected=atlas.cases[Number($('pattern').value)];cycle=0;render();});
document.querySelectorAll('[data-arm]').forEach(b=>b.addEventListener('click',()=>{arm=Number(b.dataset.arm);render();}));
$('prev').addEventListener('click',()=>{stop();cycle=Math.max(0,cycle-1);tick();});
$('next').addEventListener('click',()=>{stop();cycle=Math.min(127,cycle+1);tick();});
$('cycle').addEventListener('input',()=>{stop();cycle=Number($('cycle').value);tick();});
$('play').addEventListener('click',()=>{
 if(timer){stop();return;}
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){$('notice').textContent='Reduced motion is enabled. Use Previous, Next or the cycle slider.';return;}
 if(cycle===127)cycle=0;
 remaining=Math.min(16,127-cycle);$('play').textContent='Pause';
 timer=setInterval(()=>{cycle++;remaining--;tick();if(!remaining||cycle===127)stop();},450);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stop();}).observe($('flow'));
$('edit').addEventListener('click',()=>{stop();$('note').value=notes[selected.word]||'';$('ui-editor-modal').showModal();});
$('ui-editor-modal').addEventListener('close',()=>{
 if($('ui-editor-modal').returnValue!=='save')return;
 oldNote={word:selected.word,value:notes[selected.word]};notes[selected.word]=$('note').value;
 persist();$('undo').disabled=false;$('note-text').textContent=notes[selected.word]||'No note for this pattern.';
});
function persist(){try{localStorage.setItem('backpressure-notes-v1',JSON.stringify(notes));$('notice').textContent='Note saved in this browser.';}catch{$('notice').textContent='Browser storage is unavailable. Export the regression to retain your note.';}}
$('undo').addEventListener('click',()=>{if(!oldNote)return;if(oldNote.value===undefined)delete notes[oldNote.word];else notes[oldNote.word]=oldNote.value;persist();oldNote=null;$('undo').disabled=true;render();$('notice').textContent='Last note save undone.';});
$('export').addEventListener('click',()=>{
 const packet={title:'Backpressure atlas regression',upstream_commit:source,protocol_commit:'8d20ce6',aggregation_freeze:'b75790f',case_id:selected.id,ready_word:selected.word,reset_cycles:2,warmup_cycles:32,measured_cycles:128,drain_cycles:16,selected_configuration:names[arm],selected_cycle:cycle+1,arms:selected.arms.map((a,i)=>({configuration:names[i],...a})),reviewer_note:notes[selected.word]||'',limits:'Saved CPU RTL component traces; no full-GPU speedup or infinite-starvation claim.'};
 const url=URL.createObjectURL(new Blob([JSON.stringify(packet,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download=`backpressure-pattern-${selected.word}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('notice').textContent='Regression JSON exported with all three saved traces.';
});
$('theme').addEventListener('click',()=>{const dark=document.documentElement.dataset.theme!=='dark';document.documentElement.dataset.theme=dark?'dark':'light';$('theme').textContent=dark?'Light':'Dark';$('theme').setAttribute('aria-pressed',dark);if(selected)draw();});
let scale=1;$('font').addEventListener('click',()=>{scale=scale===1?1.15:scale===1.15?1.3:1;document.documentElement.style.setProperty('--font-scale',scale);$('font').textContent=scale===1?'A+':`${Math.round(scale*100)}%`;});
load();
