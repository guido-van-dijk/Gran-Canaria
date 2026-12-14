/* dashboard: tab #overzicht. Alleen lezen: kerncijfers, doorstroom, kringen, evaluaties en termijnen, activiteit. */
{
const S3=window.S3;
const S=S3.state;
const {esc,nl,today,plusDays,parse,title,stageOf,overdue,STAGES,kSlot,segbar,stageBar}=S3.util;
const D=S3.data;
const U={scope:'org'};
const OPEN=['spanning','driver','voorstel','consent'];

const css=`
.db-head{display:flex;flex-wrap:wrap;gap:12px 20px;align-items:flex-end;justify-content:space-between;margin-bottom:18px}
.db-head h2{margin:0;font-size:28px;letter-spacing:-.02em}
.db-scope{display:inline-flex;border:1px solid var(--field);border-radius:10px;overflow:hidden;background:var(--card)}
.db-scope button{font:inherit;font-size:15px;font-weight:500;min-height:44px;padding:6px 14px;border:0;background:transparent;color:var(--ink);cursor:pointer;max-width:60vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.db-scope button+button{border-left:1px solid var(--line)}
.db-scope button[aria-pressed=true]{background:var(--ink);color:var(--bg)}
.db-scope button:focus-visible{outline:2px solid var(--acc);outline-offset:-3px}
.db-kpis{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));margin-bottom:20px}
@media(max-width:600px){.db-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.db-tile{padding:12px}.db-tile .v{font-size:28px}.db-scope{display:flex;width:100%}.db-scope button{flex:1 1 50%;white-space:normal;max-width:none;line-height:1.25}
.db-k,.db-a{grid-template-columns:repeat(3,minmax(0,1fr));column-gap:12px}.db-k td:nth-child(1),.db-k td:nth-child(2),.db-k td:nth-child(6),.db-a td:nth-child(1){grid-column:1/-1}.db-k td:nth-child(7){grid-column:1/-1}.db-ev li>.b{justify-self:start}}
.db-tile{background:var(--card);border:1px solid var(--line);border-radius:var(--r);box-shadow:var(--shadow);padding:14px 16px;display:grid;gap:2px;align-content:start;position:relative;overflow:hidden}
.db-tile::before{content:"";position:absolute;left:0;top:0;right:0;height:3px;background:var(--tc,transparent)}
.db-tile.t-crit{--tc:var(--crit)}.db-tile.t-warn{--tc:var(--warn)}.db-tile.t-acc{--tc:var(--acc)}
.db-tile .l{font-size:14px;color:var(--mut);font-weight:500}
.db-tile .v{font-size:34px;line-height:1.1;font-weight:700;letter-spacing:-.02em}
.db-tile .m{font-size:13px;color:var(--mut);display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-height:24px}
.db-grid{display:grid;gap:20px;grid-template-columns:minmax(0,1fr);margin-bottom:20px;align-items:start}
@media(min-width:1000px){.db-grid.two{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)}}
.db-card h2{font-size:19px;margin:0 0 2px}
.db-card .why{margin-bottom:14px}
.db-facts{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));margin-top:14px}
.db-facts div{background:var(--soft);border-radius:10px;padding:10px 12px;font-size:14px;color:var(--mut)}
.db-facts b{display:block;font-size:22px;color:var(--ink);font-weight:700;line-height:1.2}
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
.db-flow{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.db-flow li{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-size:15px}
.db-flow svg{flex:none;color:var(--mut)}
.db-none{color:var(--mut);margin:6px 0 0}
body.meet .db-tile .v{font-size:44px}
body.meet .db-tile .l,body.meet .db-tile .m{font-size:17px}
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
const arrow=`<svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true"><path d="M1 6h14M11 1.5 15.5 6 11 10.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function data(){
  const ds=D.listDrivers(null).filter(inScope);
  const rollen=Object.entries(S.rollen||{}).map(([id,r])=>({id,...r})).filter(inScope);
  const ovs=Object.entries(S.overleggen||{}).map(([id,o])=>({id,...o})).filter(inScope);
  const doms=Object.entries(S.domeinen||{}).map(([id,d])=>({id,...d})).filter(inScope);
  return {ds,rollen,ovs,doms};
}

function tile(label,value,meta,tone){return `<div class="db-tile${tone?' t-'+tone:''}"><span class="l">${label}</span><span class="v">${value}</span><span class="m">${meta}</span></div>`}

function kpis({ds,rollen,ovs}){
  const open=ds.filter(d=>OPEN.includes(d.status));
  const hoog=open.filter(d=>d.prio==='hoog').length;
  const bes=ds.filter(d=>d.status==='besluit');
  const recent=ds.filter(d=>d.besluit?.datum&&d.besluit.datum>=plusDays(-90)).length;
  const od=bes.filter(overdue).length;
  const soon=bes.filter(d=>d.besluit?.evaluatie&&d.besluit.evaluatie>today()&&d.besluit.evaluatie<=plusDays(30)).length;
  const rDue=rollen.filter(roleDue);const rExp=rDue.filter(r=>roleDue(r)==='crit').length;
  const rOpen=rollen.filter(r=>!r.houder).length;
  const plan=ovs.filter(o=>o.status==='gepland'&&(o.datum||'')>=today()).sort((a,b)=>String(a.datum).localeCompare(String(b.datum)));
  return `<div class="db-kpis">
    ${tile('Open drivers',open.length,hoog?`<span class="chip hot">${hoog} hoog</span>`:'geen met hoge prioriteit','acc')}
    ${tile('Actieve besluiten',bes.length,`${recent} genomen in 90 dagen`)}
    ${tile('Evaluaties te laat',od,od?'<span class="chip crit">Plan ze in</span>':'<span class="chip good">Op schema</span>',od?'crit':'')}
    ${tile('Evaluaties binnen 30 dagen',soon,soon?'<span class="chip warn">Binnenkort</span>':'niets op korte termijn',soon?'warn':'')}
    ${tile('Rollen met aflopende termijn',rDue.length,`${rExp?`<span class="chip crit">${rExp} verlopen</span>`:''}${rOpen} open ${rOpen===1?'rol':'rollen'}`,rExp?'crit':rDue.length?'warn':'')}
    ${tile('Geplande vergaderingen',plan.length,plan.length?'eerste op '+nl(plan[0].datum):'nog niets gepland')}
  </div>`;
}

function flow({ds}){
  const moved=ds.filter(d=>(d.herkomst||[]).length).length;
  const lead=ds.filter(d=>d.besluit?.datum&&d.gemaakt).map(d=>days(d.gemaakt,d.besluit.datum)).filter(n=>n!=null&&n>=0);
  const avg=lead.length?Math.round(lead.reduce((a,b)=>a+b,0)/lead.length):null;
  const c={};for(const d of ds)c[d.status||'spanning']=(c[d.status||'spanning']||0)+1;
  const table=`<table class="sr"><caption>Drivers per fase</caption><thead><tr><th>Fase</th><th>Aantal</th></tr></thead><tbody>${STAGES.map(s=>`<tr><td>${s.t}</td><td>${c[s.k]||0}</td></tr>`).join('')}</tbody></table>`;
  return `<section class="card db-card"><span class="eyebrow">Doorstroom</span><h2>Waar staan de drivers?</h2><p class="why">Alle drivers${U.scope==='org'?' in de organisatie':''}, van spanning tot afgerond. Klik in de backlog op een fase om te filteren.</p>
    ${ds.length?stageBar(ds,false)+table:'<p class="db-none">Nog geen drivers. Meld een spanning in de backlog.</p>'}
    <div class="db-facts"><div><b>${avg==null?'—':avg+' dagen'}</b>gemiddeld van melding tot besluit</div><div><b>${c.consent||0}</b>in een consentronde</div><div><b>${moved}</b>doorgezet vanuit een andere kring</div></div></section>`;
}

function kringRows({ds,rollen,ovs}){
  const ks=D.kringen();
  const rows=ks.map(k=>{
    const kd=ds.filter(d=>kOf(d)===k.id),kr=rollen.filter(r=>kOf(r)===k.id),ko=ovs.filter(o=>kOf(o)===k.id);
    const open=kd.filter(d=>OPEN.includes(d.status)).length,bes=kd.filter(d=>d.status==='besluit').length,od=kd.filter(overdue).length;
    const exp=kr.filter(r=>roleDue(r)==='crit').length;
    const last=ko.filter(o=>o.status==='afgerond').map(o=>o.afgerond||o.datum||'').sort().pop()||'';
    const next=ko.filter(o=>o.status==='gepland'&&(o.datum||'')>=today()).map(o=>o.datum).sort()[0]||'';
    const crit=[],warn=[];
    if(od)crit.push(od===1?'1 evaluatie te laat':od+' evaluaties te laat');
    if(exp)crit.push(exp===1?'1 rol verlopen':exp+' rollen verlopen');
    if(!k.facilitator)warn.push('geen facilitator');
    if((k.leden||[]).length<2)warn.push('minder dan 2 leden');
    if(!next&&(!last||last<plusDays(-60)))warn.push('geen recent of gepland overleg');
    const st=crit.length?['crit','Aandacht nodig']:warn.length?['warn','Let op']:['good','Op orde'];
    return `<tr class="db-k"><td><span class="db-kname">${kdot(k.id)}${esc(k.naam||'Naamloze kring')}</span><span class="db-why">${(k.leden||[]).length} leden${k.facilitator?' · facilitator '+esc(k.facilitator):''}</span></td>
      <td>${stageBar(kd,true)}<span class="small mut db-num">${open} open</span></td>
      <td class="db-num">${bes}</td>
      <td>${od?`<span class="chip crit">${od} te laat</span>`:'<span class="small mut">geen te laat</span>'}</td>
      <td class="small">${last?nl(last):'—'}${next?`<span class="db-why">volgende ${nl(next)}</span>`:''}</td>
      <td><span class="chip ${st[0]}">${st[1]}</span>${crit.length||warn.length?`<span class="db-why">${esc([...crit,...warn].join(', '))}</span>`:''}</td>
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
  const mx=Math.max(1,...rows.map(r=>r[1]));
  return `<section class="card db-card"><span class="eyebrow">Eigenaarschap</span><h2>Open drivers per trekker</h2><p class="why">Wie zorgt dat een driver verder komt?</p>
    ${rows.length?`<ul class="db-rank">${rows.map(([w,n])=>`<li><span>${esc(w)}</span>${bar(n,mx)}</li>`).join('')}</ul>`:'<p class="db-none">Geen open drivers.</p>'}</section>`;
}

function moves(){
  const all=D.listDrivers(null);const c={};
  for(const d of all)for(const h of d.herkomst||[]){const key=(h.van||D.HOOFD)+'|'+(h.naar||D.HOOFD);c[key]=(c[key]||0)+1}
  const rows=Object.entries(c).sort((a,b)=>b[1]-a[1]);
  return `<section class="card db-card"><span class="eyebrow">Samenwerking</span><h2>Doorgezette drivers</h2><p class="why">Drivers die een kring heeft doorgezet naar een andere kring, bijvoorbeeld omdat het mandaat daar ligt.</p>
    ${rows.length?`<ul class="db-flow">${rows.map(([k,n])=>{const [a,b]=k.split('|');return `<li>${kdot(a)}${esc(D.kName(a))} ${arrow} ${kdot(b)}${esc(D.kName(b))} <span class="chip">${n}</span></li>`}).join('')}</ul>`:'<p class="db-none">Nog geen drivers doorgezet.</p>'}</section>`;
}

function view(){
  const k=D.cur();const dd=data();
  const head=`<div class="db-head"><div><span class="eyebrow">Overzicht · ${nl(today())}</span><h2>${U.scope==='org'?'De organisatie in één oogopslag':esc(k.naam||'Deze kring')}</h2><p class="why" style="margin:4px 0 0">${U.scope==='org'?`${D.kringen().length} ${D.kringen().length===1?'kring':'kringen'}, alle drivers, besluiten en rollen samen.`:'Alleen de drivers, besluiten en rollen van deze kring.'}</p></div>
    <div class="db-scope" role="group" aria-label="Bereik"><button data-act="dbScope" data-v="org" aria-pressed="${U.scope==='org'}">Hele organisatie</button><button data-act="dbScope" data-v="kring" aria-pressed="${U.scope==='kring'}">Kring: ${esc(k.naam||'naamloos')}</button></div></div>`;
  return head+kpis(dd)+`<div class="db-grid">${flow(dd)}</div>`
    +(U.scope==='org'?kringRows(dd)+`<div class="db-grid two">${timeline(dd)}<div class="grid" style="align-content:start">${activity(dd)}${moves()}</div></div>`
      :`<div class="db-grid two">${timeline(dd)}<div class="grid" style="align-content:start">${trekkers(dd)}${activity(dd)}</div></div>`);
}

S3.on('dbScope',b=>{U.scope=b.dataset.v==='kring'?'kring':'org'});
S3.addView({key:'overzicht',label:'Overzicht',order:5,render:view});
}
