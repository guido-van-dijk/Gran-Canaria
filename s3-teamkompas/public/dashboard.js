/* dashboard: tab #overzicht. Eerst wat nu aandacht vraagt, met een knop erheen, en de kringen als cirkels met hun status.
   Daaronder de weg van spanning tot besluit en de komende 30 dagen. Tabellen en tijdlijn staan ingeklapt onder 'Alle cijfers'. */
{
const S3=window.S3;
const S=S3.state;
const {esc,nl,today,plusDays,parse,title,stageOf,overdue,STAGES,kSlot,segbar,stageBar}=S3.util;
const D=S3.data;
const U={scope:'org',alles:false,cijfers:false};
const OPEN=['spanning','driver','voorstel','consent'];

const css=`
.db-start{margin:0 0 20px;border-top:4px solid var(--acc)}
.db-start h3{font-size:20px;margin:0 0 2px}
.db-route{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:0}
.db-route li{display:grid;grid-template-columns:32px minmax(0,1fr) auto;gap:4px 14px;align-items:center;padding:12px 0;border-top:1px solid var(--line)}
.db-route li p{margin:2px 0 0}
.db-route li>i{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:700;border:2px solid var(--field);color:var(--mut)}
.db-route li.ok>i{background:var(--okbg);border-color:var(--okbg);color:var(--okfg)}
.db-route li.ok b{color:var(--mut)}
.db-route li.nu>i{background:var(--accbg);border-color:var(--accbg);color:var(--accfg)}
@media(max-width:600px){.db-route li{grid-template-columns:32px minmax(0,1fr)}.db-route li>.b{grid-column:2;justify-self:start}}
body.meet .db-start{display:none}
.db-head{display:flex;flex-wrap:wrap;gap:12px 20px;align-items:flex-end;justify-content:space-between;margin-bottom:18px}
.db-head h2{margin:0;font-size:28px;letter-spacing:-.02em}
.db-scope{display:inline-flex;border:1px solid var(--field);border-radius:10px;overflow:hidden;background:var(--card)}
.db-scope button{font:inherit;font-size:15px;font-weight:500;min-height:44px;padding:6px 14px;border:0;background:transparent;color:var(--ink);cursor:pointer;max-width:60vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.db-scope button+button{border-left:1px solid var(--line)}
.db-scope button[aria-pressed=true]{background:var(--ink);color:var(--bg)}
.db-scope button:focus-visible{outline:2px solid var(--acc);outline-offset:-3px}
@media(max-width:600px){.db-scope{display:flex;width:100%}.db-scope button{flex:1 1 50%;white-space:normal;max-width:none;line-height:1.25}
.db-k,.db-a{grid-template-columns:repeat(3,minmax(0,1fr));column-gap:12px}.db-k td:nth-child(1),.db-k td:nth-child(2),.db-k td:nth-child(6),.db-a td:nth-child(1){grid-column:1/-1}.db-k td:nth-child(7){grid-column:1/-1}.db-ev li>.b{justify-self:start}}
.db-grid{display:grid;gap:20px;grid-template-columns:minmax(0,1fr);margin-bottom:20px;align-items:start}
@media(min-width:1000px){.db-grid.two{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)}}
.db-card h2{font-size:19px;margin:0 0 2px}
.db-card .why{margin-bottom:14px}
.db-kname{display:flex;align-items:baseline;gap:0;font-weight:500}.db-kname .kdot{position:relative;top:1px}
.db-k td{vertical-align:middle}
.db-k .segbar.thin{min-width:90px;margin:4px 0 2px}
.db-why{display:block;font-size:13px;color:var(--mut);margin-top:3px}
.db-num{font-variant-numeric:tabular-nums}
/* tijdlijn */
.db-tl{position:relative;margin:26px 4px 30px;border-top:1px solid var(--axis)}
.db-tl .tk{position:absolute;top:-1px;bottom:0;width:1px;background:var(--grid)}
.db-tl .tk span{position:absolute;top:-22px;left:4px;font-size:12px;color:var(--mut);white-space:nowrap}
.db-tl .now{position:absolute;top:-8px;bottom:-4px;width:0;border-left:1.5px dashed var(--mut)}
.db-tl .now span{position:absolute;bottom:-20px;left:-24px;font-size:12px;color:var(--mut);font-weight:500;white-space:nowrap}
.db-tl .dot{position:absolute;width:14px;height:14px;margin-left:-7px;background:var(--c);border:2px solid var(--card);border-radius:50%;box-sizing:border-box}
.db-tl .dot.rol{border-radius:2px;transform:rotate(45deg)}
.db-tl .dot.dom{border-radius:3px}
.db-tlk{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;color:var(--mut);margin:26px 0 8px;padding:0;list-style:none}
.db-tlk li{display:inline-flex;align-items:center;gap:6px}
.db-tlk i{display:inline-block;width:11px;height:11px;background:var(--c,var(--mut))}
.db-tlk i.b{border-radius:50%}.db-tlk i.r{transform:rotate(45deg);border-radius:1px}.db-tlk i.d{border-radius:2px}
.db-ev{list-style:none;margin:8px 0 0;padding:0;display:grid}
.db-ev li{display:grid;grid-template-columns:96px minmax(0,1fr) auto;gap:4px 12px;align-items:center;border-top:1px solid var(--line);padding:8px 0}
.db-ev .dt{font-size:14px;font-variant-numeric:tabular-nums}
.db-ev .tt{font-weight:500;overflow-wrap:anywhere}
.db-ev .sub{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;color:var(--mut)}
@media(max-width:600px){.db-ev li{grid-template-columns:minmax(0,1fr)}.db-ev .dt{color:var(--mut)}}
/* staafjes */
.db-bar{display:flex;align-items:center;gap:8px;min-width:90px}
.db-bar i{display:block;height:12px;border-radius:0 4px 4px 0;background:var(--viz);flex:none}
.db-bar i.z{width:2px!important;background:var(--axis);border-radius:0}
.db-bar b{font-weight:500;font-size:14px;font-variant-numeric:tabular-nums}
.db-rank{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.db-rank li{display:grid;grid-template-columns:minmax(0,140px) minmax(0,1fr);gap:4px 12px;align-items:center;font-size:15px}
@media(max-width:600px){.db-rank li{grid-template-columns:minmax(0,1fr)}}
.db-top{display:grid;gap:20px;align-items:start;margin-bottom:12px}.db-top>div{display:grid;gap:20px}
.db-wie{white-space:nowrap}
@media(min-width:1000px){.db-top{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}}
.db-top .db-card{margin:0}
.db-card h2{font-size:21px}
.db-do{list-style:none;margin:10px 0 0;padding:0}
.db-do li{display:grid;grid-template-columns:32px minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:11px 0;border-top:1px solid var(--line)}
.db-do li:first-child{border-top:0}
.db-ic{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:17px;background:var(--warn);color:var(--warn-ink)}
.db-ic.crit{background:var(--crit);color:var(--crit-ink)}.db-ic.good{background:var(--good);color:var(--good-ink)}
.db-do b{font-weight:600;display:block;overflow-wrap:anywhere;line-height:1.35}
.db-do .s{font-size:14px;color:var(--mut)}.db-do .s.crit{color:var(--critfg);font-weight:500}
.db-do .b{white-space:nowrap}
@media(max-width:600px){.db-do li{grid-template-columns:32px minmax(0,1fr)}.db-do .b{grid-column:2;justify-self:start}}
.db-rust{display:flex;gap:14px;align-items:center;padding:18px 0}
.db-cirkel svg{display:block;width:100%;height:auto;max-height:400px;margin:6px auto 0}
.db-stap{list-style:none;margin:14px 0 0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.db-stap li{background:color-mix(in srgb,var(--c) 14%,var(--card));border-top:4px solid var(--c);border-radius:4px 4px 10px 10px;padding:10px 8px 12px;text-align:center}
.db-stap b{display:block;font-size:32px;line-height:1.15;font-variant-numeric:tabular-nums}
.db-stap .t{display:block;font-weight:600;font-size:15px}
.db-stap small{display:block;font-size:13px;color:var(--mut);line-height:1.3}
@media(max-width:600px){.db-stap{grid-template-columns:1fr}.db-stap li{display:grid;grid-template-columns:44px auto 1fr;gap:10px;align-items:center;text-align:left;border-top:0;border-left:4px solid var(--c);border-radius:4px 10px 10px 4px;padding:6px 12px}.db-stap b{font-size:26px}}
.db-zin{margin:14px 0 0;color:var(--mut)}.db-zin b{color:var(--ink)}
.db-agenda{list-style:none;margin:10px 0 0;padding:0}
.db-agenda li{border-top:1px solid var(--line)}.db-agenda li:first-child{border-top:0}
.db-agenda button{all:unset;box-sizing:border-box;width:100%;cursor:pointer;display:grid;grid-template-columns:46px minmax(0,1fr);gap:14px;align-items:center;padding:9px 0}
.db-agenda button:hover b{text-decoration:underline;text-underline-offset:3px}
.db-agenda button:focus-visible{outline:2px solid var(--acc);outline-offset:2px;border-radius:8px}
.db-dag{background:var(--soft);border-radius:8px;text-align:center;font-size:12px;line-height:1.2;padding:5px 0;color:var(--mut)}
.db-dag strong{display:block;font-size:19px;color:var(--ink)}
.db-agenda b{font-weight:600;display:block;line-height:1.35}
.db-meer summary{cursor:pointer;font-weight:600;min-height:48px;display:flex;align-items:center}
.db-meer summary::before{content:"+";font-weight:700;color:var(--accink);width:22px}.db-meer[open] summary::before{content:"−"}
.db-meer summary:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
body.meet .db-do,body.meet .db-agenda{font-size:20px}
.db-none{color:var(--mut);margin:6px 0 0}
body.meet .db-card h2{font-size:26px}
body.meet .db-ev .dt,body.meet .db-ev .sub,body.meet .db-tl .tk span,body.meet .db-tl .now span{font-size:16px}
`;
const st=document.createElement('style');st.id='db-css';st.textContent=css;document.head.append(st);

const kOf=x=>x.kring||D.HOOFD;
const inScope=x=>U.scope==='org'||kOf(x)===S.kring;
const days=(a,b)=>{const x=parse(a),y=parse(b);return x&&y?Math.round((y-x)/864e5):null};
const kdot=id=>`<span class="kdot kc${kSlot(id)}" aria-hidden="true"></span>`;
const urg=dt=>dt<today()?'crit':dt<=plusDays(30)?'warn':'calm';
const URG={crit:'Te laat',warn:'Binnenkort',calm:'Gepland'};
const roleDue=r=>r.houder&&r.termijnTot?(r.termijnTot<today()?'crit':r.termijnTot<=plusDays(30)?'warn':''):'';

function alles(){const l=c=>Object.entries(S[c]||{}).map(([id,x])=>({id,...x}));return {ds:D.listDrivers(null),rollen:l('rollen'),ovs:l('overleggen')}}
function data(){
  const ds=D.listDrivers(null).filter(inScope);
  const rollen=Object.entries(S.rollen||{}).map(([id,r])=>({id,...r})).filter(inScope);
  const ovs=Object.entries(S.overleggen||{}).map(([id,o])=>({id,...o})).filter(inScope);
  const doms=Object.entries(S.domeinen||{}).map(([id,d])=>({id,...d})).filter(inScope);
  return {ds,rollen,ovs,doms};
}

/* Wat vraagt nu aandacht? Eén lijst voor de aandachtspunten, de status van de cirkels en de tabel. */
function punten(k){
  const {ds,rollen,ovs}=alles();const uit=[],naam=k.naam||'Naamloze kring';
  const p=(u,wat,sub,knop,ga,dt)=>uit.push({u,wat,sub,knop,ga,dt:dt||'',k:k.id,naam});
  const laat=dt=>{const n=days(dt,today());return n<=0?'vandaag':n===1?'1 dag te laat':n+' dagen te laat'};
  for(const d of ds.filter(d=>kOf(d)===k.id)){
    if(overdue(d))p('crit','Kijk terug op: '+title(d),'Evaluatie '+laat(d.besluit.evaluatie),'Evalueren','eval:'+d.id,d.besluit.evaluatie);
    else if(OPEN.includes(d.status)&&d.prio==='hoog'&&!d.eigenaar)p('warn','Wie pakt dit op? '+title(d),'Hoge prioriteit, nog geen trekker','Openen','driver:'+d.id);
  }
  for(const r of rollen.filter(r=>kOf(r)===k.id&&roleDue(r)==='crit'))p('crit',`Rol ${r.naam||'zonder naam'} opnieuw verdelen`,`Termijn van ${r.houder} is ${laat(r.termijnTot)}`,'Naar rollen','rollen',r.termijnTot);
  if(!k.facilitator)p('warn','Kies een facilitator','Niemand leidt nu de overleggen','Kiezen','kring');
  if((k.leden||[]).length<2)p('warn','Voeg leden toe','Deze kring heeft minder dan 2 leden','Toevoegen','kring');
  const ko=ovs.filter(o=>kOf(o)===k.id),next=ko.some(o=>o.status==='bezig'||o.status==='gepland'&&(o.datum||'')>=today()),last=ko.filter(o=>o.status==='afgerond').map(o=>o.afgerond||o.datum||'').sort().pop()||'';
  if(!next&&(!last||last<plusDays(-60)))p('warn','Plan een overleg',last?'Laatste overleg was op '+nl(last):'Nog geen overleg gehad','Plannen','agenda');
  return uit;
}
const status=ps=>ps.some(p=>p.u==='crit')?'crit':ps.length?'warn':'good';
const STATUS={crit:'Aandacht nodig',warn:'Let op',good:'Op orde'};
const knop=(p,cls,inh)=>`<button class="${cls}" data-act="dbGa" data-id="${esc(p.k)}" data-v="${esc(p.ga)}" aria-label="${esc(p.label)}">${inh}</button>`;

function nuDoen(ks){
  const org=U.scope==='org';
  const ps=ks.flatMap(punten).sort((a,b)=>(a.u==='warn')-(b.u==='warn')||(a.dt||'9').localeCompare(b.dt||'9'));
  const MAX=5,toon=U.alles?ps:ps.slice(0,MAX);
  return `<section class="card db-card"><h2>Dit kun je nu doen</h2>${ps.length?`<ul class="db-do">${toon.map(p=>`<li><span class="db-ic ${p.u}" aria-hidden="true">${p.u==='crit'?'!':'?'}</span><div><b>${esc(p.wat)}</b><span class="s ${p.u}">${esc(p.sub)}</span>${org?` <span class="s">· <span class="db-wie">${kdot(p.k)}${esc(p.naam)}</span></span>`:''}</div>${knop({...p,label:`${p.knop}: ${p.wat} (${p.naam})`},'b'+(p.u==='crit'?'':' o'),esc(p.knop))}</li>`).join('')}</ul>
    ${ps.length>MAX?`<button class="b o" data-act="dbAlles">${U.alles?'Toon minder':`Toon alle ${ps.length}`}</button>`:''}`:`<div class="db-rust"><span class="db-ic good" aria-hidden="true">✓</span><div><b>Alles loopt.</b><br><span class="mut">Er is niets te laat en elke kring heeft wat nodig is.</span></div></div>`}</section>`;
}

function kringBeeld(){
  if(!S3.cirkels?.mini)return '';
  return `<section class="card db-card db-cirkel"><h2>Zo staan de kringen ervoor</h2><p class="why" style="margin:0">Klik op een kring om alleen die te zien.</p>${S3.cirkels.mini(k=>{const ps=punten(k);return {u:status(ps),t:ps.length?ps.length+(ps.length===1?' punt':' punten'):'op orde',label:STATUS[status(ps)]}})}</section>`;
}

function flow({ds}){
  const c={};for(const d of ds)c[d.status||'spanning']=(c[d.status||'spanning']||0)+1;
  const lead=ds.filter(d=>d.besluit?.datum&&d.gemaakt).map(d=>days(d.gemaakt,d.besluit.datum)).filter(n=>n!=null&&n>=0);
  const avg=lead.length?Math.round(lead.reduce((a,b)=>a+b,0)/lead.length):null;
  const UIT={spanning:'net gemeld',driver:'probleem is helder',voorstel:'oplossing in de maak',consent:'wordt nu beslist',besluit:'loopt, met evaluatie'};
  return `<section class="card db-card"><h2>Van spanning tot besluit</h2><p class="why" style="margin:0">Hoeveel onderwerpen zitten er in elke stap?</p>
    <ol class="db-stap">${STAGES.filter(s=>UIT[s.k]).map(s=>`<li class="lg-${s.k}"><b>${c[s.k]||0}</b><span class="t">${s.t}</span><small>${UIT[s.k]}</small></li>`).join('')}</ol>
    <p class="db-zin">${avg==null?'Nog geen besluiten genomen.':`Van melding tot besluit duurt gemiddeld <b>${avg} ${avg===1?'dag':'dagen'}</b>.`}${c.klaar?` Afgerond: <b>${c.klaar}</b>.`:''}</p></section>`;
}

function straks({ds,rollen,ovs,doms}){
  const van=today(),tot=plusDays(30),ev=[];const zet=(dt,wat,soort,x,ga)=>{if(dt&&dt>=van&&dt<=tot)ev.push({dt,wat,soort,k:kOf(x),ga})};
  for(const o of ovs)if(o.status==='gepland')zet(o.datum,o.titel||'Overleg','Vergadering',o,'agenda');
  for(const d of ds)if(d.status==='besluit'&&!overdue(d))zet(d.besluit?.evaluatie,title(d),'Besluit evalueren',d,'eval:'+d.id);
  for(const r of rollen)if(r.houder)zet(r.termijnTot,'Rol '+(r.naam||'zonder naam'),'Termijn van '+r.houder+' loopt af',r,'rollen');
  for(const m of doms)zet(m.evaluatie,m.naam||'Naamloos domein','Domein evalueren',m,'domeinen');
  ev.sort((a,b)=>a.dt.localeCompare(b.dt));const MAX=5;
  return `<section class="card db-card"><h2>Komende 30 dagen</h2>${ev.length?`<ul class="db-agenda">${ev.slice(0,MAX).map(e=>`<li>${knop({...e,label:`${nl(e.dt)}: ${e.wat}, ${e.soort}, ${D.kName(e.k)}`},'',`<span class="db-dag"><strong>${parse(e.dt).getDate()}</strong>${parse(e.dt).toLocaleDateString('nl-NL',{month:'short'})}</span><span><b>${esc(e.wat)}</b><span class="small mut">${esc(e.soort)}${U.scope==='org'?` · <span class="db-wie">${kdot(e.k)}${esc(D.kName(e.k))}</span>`:''}</span></span>`)}</li>`).join('')}</ul>${ev.length>MAX?`<p class="db-zin">En nog ${ev.length-MAX} later. Zie Alle cijfers.</p>`:''}`:'<p class="db-none">Niets gepland. Plan een overleg bij Vergadering.</p>'}</section>`;
}

function kringRows({ds,rollen,ovs}){
  const ks=D.kringen();
  const rows=ks.map(k=>{
    const kd=ds.filter(d=>kOf(d)===k.id),ko=ovs.filter(o=>kOf(o)===k.id);
    const open=kd.filter(d=>OPEN.includes(d.status)).length,bes=kd.filter(d=>d.status==='besluit').length,od=kd.filter(overdue).length;
    const last=ko.filter(o=>o.status==='afgerond').map(o=>o.afgerond||o.datum||'').sort().pop()||'';
    const next=ko.filter(o=>o.status==='gepland'&&(o.datum||'')>=today()).map(o=>o.datum).sort()[0]||'';
    const ps=punten(k),u=status(ps);
    return `<tr class="db-k"><td><span class="db-kname">${kdot(k.id)}${esc(k.naam||'Naamloze kring')}</span><span class="db-why">${(k.leden||[]).length} leden${k.facilitator?' · facilitator '+esc(k.facilitator):''}</span></td>
      <td>${stageBar(kd,true)}<span class="small mut db-num">${open} open</span></td>
      <td class="db-num">${bes}</td>
      <td>${od?`<span class="chip crit">${od} te laat</span>`:'<span class="small mut">geen te laat</span>'}</td>
      <td class="small">${last?nl(last):'—'}${next?`<span class="db-why">volgende ${nl(next)}</span>`:''}</td>
      <td><span class="chip ${u}">${STATUS[u]}</span>${ps.length?`<span class="db-why">${ps.length} ${ps.length===1?'punt':'punten'}</span>`:''}</td>
      <td class="na"><button class="b o" data-act="goKring" data-id="${esc(k.id)}" aria-label="Open ${esc(k.naam||'kring')}">Open</button></td></tr>`;
  }).join('');
  return `<section class="card db-card" style="margin-bottom:20px"><span class="eyebrow">Kringen</span><h2>Hoe staan de kringen ervoor?</h2><p class="why">Per kring de drivers per fase, besluiten, evaluaties en het laatste overleg.</p>
    <div class="tbl"><table class="stack"><thead><tr><th>Kring</th><th>Drivers per fase</th><th>Besluiten</th><th>Evaluaties</th><th>Laatste overleg</th><th>Status</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    <ul class="legend" style="margin-top:12px" aria-hidden="true">${STAGES.map(s=>`<li class="lg-${s.k}">${s.t}</li>`).join('')}</ul></section>`;
}

function timeline({ds,rollen,doms}){
  const from=plusDays(-30),to=plusDays(90),t0=parse(from),span=(parse(to)-t0)/864e5;
  const ev=[];
  for(const d of ds)if(d.status==='besluit'&&d.besluit?.evaluatie)ev.push({dt:d.besluit.evaluatie,t:'b',soort:'Besluit evalueren',naam:title(d),k:kOf(d)});
  for(const r of rollen)if(r.houder&&r.termijnTot)ev.push({dt:r.termijnTot,t:'r',soort:'Rol: termijn loopt af',naam:(r.naam||'Naamloze rol')+' ('+r.houder+')',k:kOf(r)});
  for(const m of doms)if(m.evaluatie)ev.push({dt:m.evaluatie,t:'d',soort:'Domein evalueren',naam:m.naam||'Naamloos domein',k:kOf(m)});
  const win=ev.filter(e=>e.dt<=to).sort((a,b)=>a.dt.localeCompare(b.dt));
  for(const e of win){e.u=e.t==='b'&&e.dt===today()?'crit':urg(e.dt)}
  const x=dt=>Math.max(0,Math.min(100,(parse(dt)<t0?0:(parse(dt)-t0)/864e5/span*100)));
  const lanes=[];for(const e of win){e.x=x(e.dt);let l=lanes.findIndex(v=>e.x-v>=3.2);if(l<0){l=lanes.length;lanes.push(-99)}if(l>4)l=4;lanes[l]=e.x;e.l=l}
  const nL=Math.min(5,Math.max(1,lanes.length));
  const ticks=[];{const d=new Date(t0);d.setDate(1);d.setMonth(d.getMonth()+1);while(d<=parse(to)){ticks.push(new Date(d));d.setMonth(d.getMonth()+1)}}
  const fmt=d=>d.toLocaleDateString('nl-NL',{month:'short'});
  const pos=d=>((d-t0)/864e5/span*100).toFixed(2);
  const cnt={crit:win.filter(e=>e.u==='crit').length,warn:win.filter(e=>e.u==='warn').length,calm:win.filter(e=>e.u==='calm').length};
  const label=`Tijdlijn van ${nl(from)} tot ${nl(to)}: ${cnt.crit} te laat, ${cnt.warn} binnenkort, ${cnt.calm} gepland. De lijst eronder geeft alle punten.`;
  const sg={crit:'sg-bezwaar',warn:'sg-zorg',calm:'lg-klaar'};
  const track=`<div class="db-tl" role="img" aria-label="${esc(label)}" style="height:${nL*20+10}px">
    ${ticks.map(d=>`<span class="tk" style="left:${pos(d)}%"><span>${fmt(d)}</span></span>`).join('')}
    <span class="now" style="left:${pos(parse(today()))}%"><span>Vandaag</span></span>
    ${win.map(e=>`<span class="dot ${e.t==='r'?'rol':e.t==='d'?'dom':''} ${sg[e.u]}" style="left:${e.x.toFixed(2)}%;top:${8+e.l*20}px" title="${esc(nl(e.dt)+' · '+e.soort+': '+e.naam+' · '+D.kName(e.k))}"></span>`).join('')}</div>`;
  const key=`<ul class="db-tlk" aria-hidden="true"><li><i class="b"></i>Besluit</li><li><i class="r"></i>Rol</li><li><i class="d"></i>Domein</li><li class="sg-bezwaar"><i class="d" style="background:var(--c)"></i>Te laat</li><li class="sg-zorg"><i class="d" style="background:var(--c)"></i>Binnen 30 dagen</li><li class="lg-klaar"><i class="d" style="background:var(--c)"></i>Later</li></ul>`;
  const MAX=8;
  const list=win.length?`<ol class="db-ev">${win.slice(0,MAX).map(e=>`<li><span class="dt">${nl(e.dt)}</span><span><span class="tt">${esc(e.naam)}</span><span class="sub"><span class="chip ${e.u}">${URG[e.u]}</span>${esc(e.soort)}${U.scope==='org'?` · ${kdot(e.k)}${esc(D.kName(e.k))}`:''}</span></span>${U.scope==='org'?`<button class="b o" data-act="goKring" data-id="${esc(e.k)}" aria-label="Naar ${esc(D.kName(e.k))}">Naar kring</button>`:'<span></span>'}</li>`).join('')}</ol>${win.length>MAX?`<p class="small mut" style="margin-top:8px">En nog ${win.length-MAX} ${win.length-MAX===1?'punt':'punten'} later.</p>`:''}`:'<p class="db-none">Geen evaluaties of aflopende termijnen in de komende 90 dagen.</p>';
  return `<section class="card db-card"><span class="eyebrow">Planning</span><h2>Evaluaties en termijnen</h2><p class="why">Besluiten en domeinen om te evalueren en rollen waarvan de termijn afloopt, van een maand terug tot drie maanden vooruit.</p>${win.length?key+track:''}${list}</section>`;
}

function bar(n,max){const w=max?Math.round(n/max*100):0;return `<span class="db-bar"><i class="${n?'':'z'}" style="width:calc(${w}% - 30px * ${w/100})"></i><b>${n}</b></span>`}
function activity({ds,ovs}){
  const since=plusDays(-90);
  const ks=U.scope==='org'?D.kringen():D.kringen().filter(k=>k.id===S.kring);
  const rows=ks.map(k=>{const kd=ds.filter(d=>kOf(d)===k.id);return {k,sp:kd.filter(d=>(d.gemaakt||'')>=since).length,bs:kd.filter(d=>(d.besluit?.datum||'')>=since).length,ov:ovs.filter(o=>kOf(o)===k.id&&o.status==='afgerond'&&(o.afgerond||o.datum||'')>=since).length}});
  const top=Math.max(1,...rows.flatMap(r=>[r.sp,r.bs,r.ov]));const mx=()=>top;
  return `<section class="card db-card"><span class="eyebrow">Activiteit</span><h2>Laatste 90 dagen</h2><p class="why">Gemelde spanningen, genomen besluiten en gehouden vergaderingen${U.scope==='org'?' per kring':''}.</p>
    <div class="tbl"><table class="stack"><thead><tr><th>Kring</th><th>Spanningen</th><th>Besluiten</th><th>Vergaderingen</th></tr></thead><tbody>${rows.map(r=>`<tr class="db-a"><td><span class="db-kname">${kdot(r.k.id)}${esc(r.k.naam||'Naamloze kring')}</span></td><td>${bar(r.sp,mx('sp'))}</td><td>${bar(r.bs,mx('bs'))}</td><td>${bar(r.ov,mx('ov'))}</td></tr>`).join('')}</tbody></table></div></section>`;
}

function trekkers({ds}){
  const open=ds.filter(d=>OPEN.includes(d.status));
  const c={};for(const d of open){const w=d.eigenaar||'Nog geen trekker';c[w]=(c[w]||0)+1}
  const rows=Object.entries(c).sort((a,b)=>(a[0]==='Nog geen trekker')-(b[0]==='Nog geen trekker')||b[1]-a[1]);
  const mx=Math.max(4,...rows.map(r=>r[1]));
  return `<section class="card db-card"><h2>Wie is aan zet?</h2><p class="why">Open onderwerpen per trekker.</p>
    ${rows.length?`<ul class="db-rank">${rows.map(([w,n])=>`<li><span>${esc(w)}</span>${bar(n,mx)}</li>`).join('')}</ul>`:'<p class="db-none">Geen open drivers.</p>'}</section>`;
}

/* startroute: zichtbaar tot het eerste besluit in de organisatie is genomen */
function startroute(){
  const ds=Object.values(S.drivers||{});
  if(ds.some(d=>d.besluit?.datum))return '';
  const k=D.cur(),L=k.leden||[];
  const st=[
    [L.length>=2&&!!k.facilitator,'Maak je kring compleet','Voeg de leden toe en kies wie de overleggen leidt (de facilitator).','Naar Kring en leden','href="#kring"'],
    [ds.length>0,'Meld de eerste spanning','Iets wat je opvalt, dwarszit of een kans is. Eén zin is genoeg.','Spanning melden','data-act="dbMeld"'],
    [Object.values(S.overleggen||{}).length>0,'Plan het eerste overleg','Zet een datum en kies punten uit de backlog.','Overleg plannen','href="#agenda"'],
    [false,'Neem samen het eerste besluit','De app leidt jullie door negen korte stappen, tot een afspraak die goed genoeg is om te proberen.','Naar Vergadering','href="#agenda"']];
  const next=st.findIndex(x=>!x[0]);
  return `<section class="card db-start" aria-labelledby="dbStartT"><h3 id="dbStartT">Van leeg naar een eerste besluit</h3><p class="why">Vier stappen. Daarna weet je team hoe het werkt.</p>
    <ol class="db-route">${st.map(([ok,t,u,b,a],i)=>`<li class="${ok?'ok':i===next?'nu':''}"><i aria-hidden="true">${ok?'✓':i+1}</i><div><b>${esc(t)}</b>${ok?' <span class="sr">(gedaan)</span>':''}<p class="small mut">${esc(u)}</p></div>${!ok&&i===next?(a.startsWith('href')?`<a class="b a lnk" ${a}>${esc(b)}</a>`:`<button class="b a" ${a}>${esc(b)}</button>`):''}</li>`).join('')}</ol>
    <p class="small mut" style="margin:12px 0 0">Liever eerst rondkijken? ${window.S3LOCAL&&!window.S3DEMO?'Open <a href="?demo#overzicht">de demo</a> met een ingevulde organisatie, of lees':'Lees'} de <a href="#uitleg">uitleg</a>, met een korte video.</p></section>`;
}
function view(){
  const k=D.cur(),dd=data(),org=U.scope==='org',ks=org?D.kringen():D.kringen().filter(x=>x.id===S.kring);
  const n=ks.reduce((a,x)=>a+punten(x).length,0);
  const nieuw=!Object.keys(S.drivers||{}).length;
  const head=`<div class="db-head"><div><span class="eyebrow">${org?`Hele organisatie · ${ks.length} ${ks.length===1?'kring':'kringen'}`:esc(k.naam||'Naamloze kring')} · ${nl(today())}</span><h2>${nieuw?'Welkom bij S3 Teamkompas':n?`${n} ${n===1?'punt vraagt':'punten vragen'} nu aandacht`:'Alles loopt'}</h2></div>
    <div class="row"><div class="db-scope" role="group" aria-label="Bereik"><button data-act="dbScope" data-v="org" aria-pressed="${org}">Hele organisatie</button><button data-act="dbScope" data-v="kring" aria-pressed="${!org}">Kring: ${esc(k.naam||'naamloos')}</button></div><button class="b a" data-act="dbMeld">Spanning melden</button></div></div>`;
  if(nieuw)return head+startroute();
  return head+startroute()+`<div class="db-top"><div>${nuDoen(ks)}${straks(dd)}</div><div>${org&&ks.length>1?kringBeeld():trekkers(dd)}${flow(dd)}</div></div>
  <details class="db-meer"${U.cijfers?' open':''}><summary>Alle cijfers: ${org?'kringen, ':''}planning en activiteit</summary>${org?kringRows(dd):''}<div class="db-grid two">${timeline(dd)}${activity(dd)}</div></details>`;
}

document.addEventListener('toggle',e=>{if(e.target.matches?.('.db-meer'))U.cijfers=e.target.open},true);
S3.on('dbAlles',()=>{U.alles=!U.alles});
S3.on('dbKring',b=>{U.scope='kring';U.alles=false;D.setKring(b.dataset.id);scrollTo({top:0})});
S3.on('dbGa',b=>{
  const [wat,id]=b.dataset.v.split(':');D.setKring(b.dataset.id);
  if(wat==='eval')S.openEval=id;if(wat==='driver')S.open=id;
  location.hash={eval:'besluiten',driver:'backlog'}[wat]||wat;
  if(id)setTimeout(()=>document.querySelector(wat==='eval'?`[data-act="openEval"][data-id="${CSS.escape(id)}"]`:'#it-'+CSS.escape(id))?.scrollIntoView({block:'start'}),60);
});
S3.on('dbMeld',()=>{if(location.hash==='#backlog')document.getElementById('nTxt')?.focus();else{location.hash='backlog';setTimeout(()=>{const t=document.getElementById('nTxt');if(t){t.scrollIntoView({block:'center'});t.focus({preventScroll:true})}},60)}return false});
S3.on('dbScope',b=>{U.scope=b.dataset.v==='kring'?'kring':'org'});
S3.addView({key:'overzicht',label:'Overzicht',order:5,render:view});
}
