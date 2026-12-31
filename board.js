// The plain control board on the CSC 720 page: a week slider, the topic map, and what each week or topic covers.
// Topics, arrows and texts come from board-data.js. FIRST is the week shown on arrival; raise it as the term goes on, along with the one in the 3D board.
const board720=(()=>{
const FIRST=1,{areas,topics,weeks,breaks,layout:L}=BOARD720,rooms=COURSE720.rooms;
const $=i=>document.getElementById('b-'+i),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const T=Object.fromEntries(topics.map(t=>[t.id,t])),col=id=>`--c:var(--a${T[id].area})`,and=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const leads=id=>topics.filter(t=>t.needs.includes(id)).map(t=>t.id),before=id=>{const s=new Set([id]);for(const v of s)T[v].needs.forEach(n=>s.add(n));return s};
const text=(w,id)=>weeks[w-1].texts.find(x=>x.topic===id)?.text,small=matchMedia('(max-width:760px)');
// Slider stops: 0 is all weeks, 1 to 15 are weeks, and a break after week 9 is 9.5.
const off=Object.fromEntries(breaks.map(b=>[b.after+.5,b])),stops=weeks.flatMap(w=>off[w.week+.5]?[w.week,w.week+.5]:[w.week]);
const label=w=>w?off[w]?.name||'Week '+w:'All weeks',lower=w=>label(w).replace(/^[AWS]/,c=>c.toLowerCase());
let week=FIRST,pick='';
$('areas').innerHTML=areas.map(a=>`<li style="--c:var(--a${a.id})"><b>${a.id}</b>${esc(a.name)}</li>`).join('');
$('ticks').innerHTML=stops.map(w=>off[w]?'<span>Break</span>':`<span class="${w%2?off[w+.5]?'by':'':'even'}">${w}</span>`).join('');
$('week').max=stops.length;
$('words').insertAdjacentHTML('beforeend',areas.map(a=>`<h3>${esc(a.name)}</h3><ul>${topics.filter(t=>t.area===a.id).map(t=>`<li><b>${t.id} ${esc(t.name)}.</b> Week${t.weeks.length>1?'s':''} ${and(t.weeks)}. ${t.needs.length?'Builds on '+and(t.needs.map(n=>esc(T[n].name)+' ('+n+')')):'A starting point'}.</li>`).join('')}</ul>`).join(''));
function build(){const l=small.matches?L.narrow:L.wide,m=$('map'),p=(v,t)=>(v/t*100).toFixed(3)+'%';m.style.setProperty('--r',l.w/l.h);m.style.setProperty('--w',l.w);
 m.innerHTML=`<svg viewBox="0 0 ${l.w} ${l.h}" aria-hidden="true"><defs><marker id="b-tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L8 4L0 8Z"/></marker></defs>${l.edges.map(([a,b,d])=>`<path data-b="${b}" d="${d}" marker-end="url(#b-tip)"/>`).join('')}</svg>`
 +topics.map(t=>{const [x,y]=l.at[t.id];return`<button type="button" data-id="${t.id}" style="${col(t.id)};left:${p(x,l.w)};top:${p(y,l.h)};width:${p(l.nw,l.w)};height:${p(l.nh,l.h)}"><b>${t.id}</b><span>${esc(t.name)}</span></button>`}).join('')}
const head=id=>`<h3><button type="button" data-id="${id}" style="${col(id)}"><b class="num">${id}</b><span>${esc(T[id].name)}</span></button></h3>`;
const list=a=>`<ul>${a.map(i=>`<li><button type="button" data-id="${i}" style="${col(i)}"><b class="num">${i}</b>${esc(T[i].name)}</button></li>`).join('')}</ul>`;
const state=(id,w)=>off[w]?pick?'past':'off':T[id].weeks.includes(w)?'now':T[id].weeks[0]<w?'past':'off',say={now:'covered this week',past:'covered earlier',off:'still ahead'};
const note=w=>w.review?`<p class="note"><b>Review week</b>${esc(w.review)}</p>`:'';
const seen=(w,id)=>{const a=T[id].weeks.filter(v=>v<w.week&&!weeks[v-1].review);return w.review&&a.length?`<p class="seen">Review from week${a.length>1?'s':''} ${and(a)}</p>`:''};
const links=n=>{const r=rooms[n];return r?`<p>${r.list?`<a href="#list-${n}">${n==='break'?'Optional extras':'What to watch and read'}</a><br>`:''}<a href="#in-720-${r.id}">${esc(r.title)}, in 3D</a></p>`:''};
function draw(){const tr=pick?before(pick):null,m=$('map'),k=$('key');
 $('now').textContent=label(week);if(week)$('week').value=stops.indexOf(week)+1;$('week').setAttribute('aria-valuetext',label(week));
 $('all').setAttribute('aria-pressed',!week);$('prev').disabled=week===1;$('next').disabled=week===stops.at(-1);
 [...$('ticks').children].forEach((s,i)=>s.classList.toggle('on',stops[i]===week));
 m.classList.toggle('trace',!!pick);$('jump').textContent='Read about '+(pick?pick+' '+T[pick].name:lower(week));
 for(const b of m.querySelectorAll('button')){const id=b.dataset.id,s=week?state(id,week):'past';b.className=s+(tr?.has(id)?' in':'')+(id===pick?' pick':'');b.setAttribute('aria-pressed',id===pick);b.setAttribute('aria-label',`${id} ${T[id].name}, ${week&&!off[week]?say[s]:'week'+(T[id].weeks.length>1?'s ':' ')+and(T[id].weeks)}${tr?.has(id)&&id!==pick?', needed for '+pick:''}`)}
 for(const e of m.querySelectorAll('svg>path'))e.setAttribute('class',(week?state(e.dataset.b,week):'past')+(tr?.has(e.dataset.b)?' in':''));
 if(pick){const t=T[pick],n=tr.size-1,on=leads(pick);
  k.innerHTML=`<button type="button" class="go" data-back>Back to ${lower(week)}</button>${head(pick)}<p>${esc(areas[t.area].name)}. ${n?`The map shows the ${n} topic${n>1?'s':''} it builds on.`:'This is a starting point.'}</p>`
  +[...t.weeks].sort((a,b)=>(b===week)-(a===week)||a-b).map(w=>`<p class="wk"><button type="button" class="go" data-week="${w}">Week ${w}</button></p><p>${esc(text(w,pick))}</p>`).join('')
  +`<dl>${t.needs.length?`<dt>Directly builds on</dt><dd>${list(t.needs)}</dd>`:''}${on.length?`<dt>Leads to</dt><dd>${list(on)}</dd>`:''}</dl>`}
 else if(off[week])k.innerHTML=`<h3>${esc(label(week))}</h3><p>${esc(off[week].text)}</p>${links('break')}`;
 else if(week)k.innerHTML=`<h3>Week ${week}</h3>${links(week)}${note(weeks[week-1])}`+weeks[week-1].texts.map(x=>`<article>${head(x.topic)}${seen(weeks[week-1],x.topic)}<p>${esc(x.text)}</p></article>`).join('');
 else k.innerHTML=stops.map(w=>off[w]?`<section><h3>${esc(label(w))}</h3><p>${esc(off[w].text)}</p></section>`:`<section><h3><button type="button" class="go" data-week="${w}">Week ${w}</button></h3>${weeks[w-1].review?'<p class="seen">Review week</p>':''}${list(weeks[w-1].texts.map(x=>x.topic))}</section>`).join('');
 k.scrollTop=0}
const go=w=>{week=w;pick='';draw()},step=d=>go(week?stops[stops.indexOf(week)+d]:d>0?1:stops.at(-1)),read=()=>$('key').focus({preventScroll:true});
const unpick=()=>{const p=pick;pick='';draw();$('map').querySelector(`[data-id="${p}"]`).focus({preventScroll:true})};
$('jump').onclick=()=>{$('key').scrollIntoView();read()};$('week').oninput=e=>go(stops[e.target.value-1]);
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('all').onclick=()=>go(week?0:stops[$('week').value-1]);
$('map').onclick=e=>{const id=e.target.closest('button')?.dataset.id;if(id){pick=pick===id?'':id;draw()}};
$('key').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('back' in b.dataset)unpick();else{if(b.dataset.week)go(+b.dataset.week);else{pick=b.dataset.id;draw()}read()}};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&pick&&$('map').offsetParent)unpick()});
small.addEventListener('change',()=>{build();draw()});build();draw();
return{go(w){w=w==='break'?+Object.keys(off)[0]:+w;if(stops.includes(w))go(w)}}})();
