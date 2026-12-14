/* agenda: de vergadering (plannen, agenda, check-in, punten bespreken, retro). Collectie 'overleggen', tab #agenda. */
{
const S3=window.S3;
const S=S3.state;
const {esc,uid,today,nl,fld,flash,title,stageOf,overdue,PRIO}=S3.util;
const COL='overleggen';
const DONE=['besluit','klaar'];
const PI={hoog:0,middel:1,laag:2};
const U={sel:null,hist:null};

S3.subscribe(COL);

/* ---------- stijl ---------- */
const css=`
.ag-head{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:baseline;justify-content:space-between;margin-bottom:14px}
.ag-head h2{margin:0}
.ag-sec{margin-top:28px}
.ag-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.ag-it{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 12px;align-items:start;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 12px}
.ag-it .ag-n{font-weight:500;font-variant-numeric:tabular-nums;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;border:2px solid var(--field);font-size:14px;margin-top:2px}
.ag-it.ag-fix .ag-n{border-color:var(--accbg);color:var(--accink)}
.ag-it.ag-done .ag-n{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.ag-it.ag-next{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)}
.ag-it.ag-next .ag-n{background:var(--accbg);border-color:var(--accbg);color:var(--accfg)}
.ag-t{font-weight:500;overflow-wrap:anywhere}
.ag-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px}
.ag-ctl{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ag-ctl .ag-sp{flex:1}
.ag-ib{font:inherit;font-size:15px;font-weight:500;min-width:44px;min-height:44px;padding:0 10px;border-radius:8px;border:1px solid var(--field);background:transparent;color:var(--ink);cursor:pointer}
.ag-ib:disabled{opacity:.35;cursor:not-allowed}
.ag-ib:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.ag-tb{display:flex;align-items:center;gap:6px;margin:0}
.ag-tb label.f{margin:0;display:flex;align-items:center;gap:6px}
.ag-tb label.f>span{margin:0;font-weight:400;color:var(--mut);white-space:nowrap}
.ag-tb input{width:84px;min-width:84px}
.ag-cand{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}
.ag-cand:last-child{border-bottom:0}
.ag-tot{font-variant-numeric:tabular-nums}
.steps.ag-steps{grid-template-columns:repeat(3,minmax(0,1fr))}
.steps.ag-steps::before{left:17%;right:17%}
.ag-run{border-color:var(--acc);box-shadow:inset 0 3px 0 var(--acc)}
.ag-prog{display:flex;flex-wrap:wrap;gap:12px 20px;align-items:center;justify-content:space-between;background:var(--soft);border:1px solid var(--line);border-left:4px solid var(--acc);border-radius:0 12px 12px 0;padding:14px 16px;margin-bottom:16px}
.ag-prog p{margin:0}
.ag-prog .ag-pl{font-size:14px;color:var(--mut)}
.ag-prog .ag-pn{font-size:18px;font-weight:500;overflow-wrap:anywhere;margin-top:2px}
.ag-prog .ag-px{font-size:15px;margin-top:2px;overflow-wrap:anywhere}
.ag-prog>div:first-child{flex:1 1 260px;min-width:0}
.ag-dots{list-style:none;display:flex;flex-wrap:wrap;gap:4px;margin:10px 0 0;padding:0}
.ag-dots li{width:28px;height:8px;border-radius:4px;background:var(--line)}
.ag-dots li.d{background:var(--ink)}
.ag-dots li.c{background:var(--acc)}
.ag-end{margin-top:14px;display:flex;justify-content:flex-end}
.ag-end .b{max-width:100%;white-space:normal;text-align:left;height:auto}
.ag-act{border:1px solid var(--line);border-radius:10px;padding:12px;margin-bottom:10px;background:var(--card)}
.ag-act label.f{margin-bottom:8px}
.ag-hist{display:grid;gap:10px}
.ag-hist .item .body p{overflow-wrap:anywhere}
.ag-nums{display:flex;flex-wrap:wrap;gap:6px}
.ag-empty{padding:28px 18px}
.ag-empty ol{text-align:left;display:inline-block;margin:6px 0 12px;padding-left:20px}
.ag-more>summary{cursor:pointer;font-weight:500;min-height:44px;display:flex;align-items:center}
.ag-more[open]>summary{margin-bottom:8px}
.ag-direct h3{margin-top:0}
.ag-direct .row{flex-wrap:wrap}
@media(max-width:520px){.ag-it{padding:10px}.ag-it .ag-n{width:26px;height:26px}.steps.ag-steps button span{display:block;position:static;white-space:normal}.steps.ag-steps{margin-bottom:22px}}
body.meet .ag-t{font-size:22px}
body.meet .ag-it{padding:14px 16px;gap:8px 16px}
body.meet .ag-it .ag-n{width:40px;height:40px;font-size:19px}
body.meet .ag-meta .chip,body.meet .ag-meta .small{font-size:16px}
body.meet .ag-ib{min-width:52px;min-height:52px;font-size:19px}
body.meet .ag-prog{padding:18px 22px}
body.meet .ag-prog .ag-pl{font-size:18px}
body.meet .ag-prog .ag-pn{font-size:28px}
body.meet .ag-prog .ag-px{font-size:20px}
body.meet .ag-dots li{width:44px;height:12px;border-radius:6px}
body.meet .steps.ag-steps button{font-size:17px}
body.meet .steps.ag-steps button i{width:40px;height:40px}
body.meet .steps.ag-steps::before{top:19px}
body.meet .ag-head h2{font-size:30px}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* ---------- gegevens ---------- */
const kr=()=>S.kring;
function norm(o){
  if(!Array.isArray(o.items))o.items=[];
  if(!o.tijdbox||typeof o.tijdbox!=='object'||Array.isArray(o.tijdbox))o.tijdbox={};
  if(!Array.isArray(o.besproken))o.besproken=[];
  if(!o.retro||typeof o.retro!=='object')o.retro={};
  if(!Array.isArray(o.retro.acties))o.retro.acties=[];
  return o;
}
const all=()=>Object.entries(S[COL]||{}).map(([id,o])=>({id,o})).filter(x=>x.o&&S3.data.inKring(x.o,kr()));
const byDate=(a,b)=>(a.o.datum||'').localeCompare(b.o.datum||'')||(a.o.gemaakt||'').localeCompare(b.o.gemaakt||'');
const planned=()=>all().filter(x=>(x.o.status||'gepland')==='gepland').sort(byDate);
const running=()=>all().filter(x=>x.o.status==='bezig').sort(byDate)[0]||null;
const finished=()=>all().filter(x=>x.o.status==='afgerond').sort((a,b)=>(b.o.afgerond||b.o.datum||'').localeCompare(a.o.afgerond||a.o.datum||''));
const save=(id,now=true)=>S3.data.put(COL,id,S[COL][id],now);
const drv=id=>S.drivers[id]?{id,...S.drivers[id]}:null;
const decided=d=>d&&DONE.includes(d.status);
const backlog=()=>S3.data.listDrivers(kr()).filter(d=>!DONE.includes(d.status)).sort((a,b)=>(PI[a.prio||'middel']??1)-(PI[b.prio||'middel']??1)||(a.gemaakt||'').localeCompare(b.gemaakt||''));
const evals=()=>S3.data.listDrivers(kr()).filter(overdue);
const nextItem=(o,skip)=>o.items.find(id=>{const d=drv(id);return d&&id!==skip&&S3.data.inKring(d,kr())&&!decided(d)&&!o.besproken.includes(id)})||null;
const mins=o=>o.items.reduce((s,id)=>s+(parseInt(o.tijdbox[id],10)||0),0);
const sLabel=d=>S3.util.statusLabel?S3.util.statusLabel(d):stageOf(d.status).t;
const chipStage=d=>`<span class="chip" data-s="${esc(stageOf(d.status).k)}">${esc(sLabel(d))}</span>`;
const chipPrio=d=>`<span class="chip${d.prio==='hoog'?' hot':''}">${esc(PRIO[d.prio||'middel']||'Middel')}</span>`;
const plural=(n,a,b)=>n+' '+(n===1?a:b);
const FASES=[['checkin','Check-in'],['agenda','Agendapunten'],['retro','Retrospective']];
/* voortgang van een lopend overleg; cur = driver die nu besproken wordt */
function prog(o,cur){
  const items=o.items.map(drv).filter(Boolean);
  const done=items.filter(d=>decided(d)||o.besproken.includes(d.id));
  const nx=nextItem(o,cur);const nd=nx&&drv(nx);
  const pos=cur?items.findIndex(d=>d.id===cur):-1;
  const ni=nx?items.findIndex(d=>d.id===nx)+1:0;
  const dots=items.length?`<ol class="ag-dots" aria-hidden="true">${items.map(d=>`<li class="${d.id===cur||(!cur&&d.id===nx)?'c':decided(d)||o.besproken.includes(d.id)?'d':''}"></li>`).join('')}</ol>`:'';
  return {items,n:items.length,done:done.length,nx,nd,ni,pos,dots};
}
const nextTxt=p=>p.nd?`Volgend punt (${p.ni} van ${p.n}): ${esc(title(p.nd))}`:'Daarna: de retrospective';

/* ---------- onderdelen ---------- */
function fixedItems(withBtn){
  const ev=evals();
  if(!ev.length)return '';
  return `<h3 style="margin-top:4px">Vaste agendapunten</h3><p class="small mut">Besluiten die toe zijn aan evaluatie. Behouden, aanpassen of beëindigen.</p><ol class="ag-list" style="margin-bottom:16px">${ev.map((d,i)=>`<li class="ag-it ag-fix"><span class="ag-n">E${i+1}</span><div><div class="ag-t">${esc(title(d))}</div><div class="ag-meta"><span class="chip hot">Evaluatie ${esc(nl(d.besluit.evaluatie))}</span>${d.besluit.wie?`<span class="small mut">verantwoordelijke ${esc(d.besluit.wie)}</span>`:''}</div></div>${withBtn?`<div class="ag-ctl"><span class="ag-sp"></span><button class="b o" data-act="agEval" data-id="${esc(d.id)}">Evalueren</button></div>`:''}</li>`).join('')}</ol>`;
}

function planForm(inner){
  const f=`<p class="small mut">Voor ${esc(S3.data.cur().naam||'deze kring')}. Daarna stel je de agenda samen uit de backlog.</p>
    <label class="f" for="agDatum"><span>Datum</span><input type="date" id="agDatum" required value="${esc(today())}"></label>
    <label class="f" for="agTitel"><span>Titel</span><input id="agTitel" autocomplete="off" value="Kringoverleg" required></label>
    <button class="b">Overleg plannen</button>`;
  return inner?`<details class="card ag-more"><summary>Nog een overleg plannen</summary><form id="agPlan">${f}</form></details>`
    :`<form class="card" id="agPlan"><h2>Overleg plannen</h2>${f}</form>`;
}

function plannedList(sel){
  const ps=planned();
  if(!ps.length)return '';
  return `<div class="card"><h2>Gepland</h2><div class="list">${ps.map(({id,o})=>`<article class="item${id===sel?' open':''}"><button class="head" data-act="agSel" data-id="${esc(id)}" aria-pressed="${id===sel}"><span class="t">${esc(o.titel||'Overleg')}</span><span class="chip">${esc(nl(o.datum))}</span><span class="m">${plural((o.items||[]).length,'agendapunt','agendapunten')}</span></button></article>`).join('')}</div></div>`;
}

function direct(){
  const ds=backlog().filter(d=>!d.gesloten);
  return `<div class="card ag-direct"><h3>Of bespreek direct één driver</h3><p class="small mut">Zonder agenda, bijvoorbeeld voor een dringend punt. De leden van de kring worden deelnemers.</p>
    ${ds.length?`<label class="f" for="agDirect"><span>Driver</span><select id="agDirect"><option value="">Kies een driver…</option>${ds.map(d=>`<option value="${esc(d.id)}">${esc(title(d))} (${esc(sLabel(d))})</option>`).join('')}</select></label>
    <button class="b o" data-act="agDirectGo">Bespreken</button>`
    :`<p class="small mut">Deze kring heeft geen open drivers. <a href="#backlog">Naar de backlog</a></p>`}</div>`;
}

function builder(id){
  const o=norm(S[COL][id]);
  const cand=backlog().filter(d=>!o.items.includes(d.id));
  const items=o.items.map(i=>drv(i)).filter(Boolean);
  const list=items.length?`<ol class="ag-list">${items.map((d,i)=>{const gone=!S3.data.inKring(d,kr());return `<li class="ag-it${decided(d)?' ag-done':''}"><span class="ag-n">${i+1}</span><div><div class="ag-t">${esc(title(d))}</div><div class="ag-meta">${chipPrio(d)}${chipStage(d)}${gone?'<span class="chip hot">Doorgezet</span>':''}</div></div>
      <div class="ag-ctl"><div class="ag-tb">${fld('Tijdbox in minuten',COL,id,'tijdbox.'+d.id,'number','','min="0" max="240" step="5" inputmode="numeric" data-agtb="1"')}</div><span class="ag-sp"></span>
      <button class="ag-ib" data-act="agUp" data-id="${esc(id)}" data-k="${esc(d.id)}" ${i?'':'disabled'} aria-label="${esc(title(d))} omhoog">&#8593;</button><button class="ag-ib" data-act="agDown" data-id="${esc(id)}" data-k="${esc(d.id)}" ${i<items.length-1?'':'disabled'} aria-label="${esc(title(d))} omlaag">&#8595;</button><button class="ag-ib" data-act="agRem" data-id="${esc(id)}" data-k="${esc(d.id)}" aria-label="${esc(title(d))} van de agenda halen">&#215;</button></div></li>`}).join('')}</ol>`
    :`<div class="empty ag-empty"><h3>De agenda is nog leeg</h3><p>Kies hieronder punten uit de backlog, of laat de app een agenda voorstellen.</p></div>`;
  const candList=cand.length?`<div>${cand.map(d=>`<div class="ag-cand"><div><div class="ag-t">${esc(title(d))}</div><div class="ag-meta">${chipPrio(d)}${chipStage(d)}${d.gemaakt?`<span class="small mut">${esc(nl(d.gemaakt))}</span>`:''}</div></div><button class="b o" data-act="agAdd" data-id="${esc(id)}" data-k="${esc(d.id)}">Toevoegen</button></div>`).join('')}</div>`
    :`<p class="small mut">${backlog().length?'Alle open punten uit de backlog staan op de agenda.':'De backlog van deze kring heeft geen open punten.'} <a href="#backlog">Naar de backlog</a></p>`;
  return `<div class="card">
    <div class="ag-head"><h2>${esc(o.titel||'Overleg')}</h2><span class="small mut">${esc(nl(o.datum))}</span></div>
    <div class="grid g2b">${fld('Titel',COL,id,'titel')}${fld('Datum',COL,id,'datum','date')}</div>
    ${fixedItems(false)}
    <div class="row sp" style="margin:4px 0 10px"><h3 style="margin:0">Agenda</h3><span class="small mut">${plural(items.length,'punt','punten')} · <span class="ag-tot" id="agTot">${mins(o)} min</span></span></div>
    ${list}
    <div class="row" style="margin:14px 0 4px"><button class="b o" data-act="agSuggest" data-id="${esc(id)}" ${backlog().length?'':'disabled'}>Agenda voorstellen</button><span class="small mut">Kiest de open punten met de hoogste prioriteit, oudste eerst.</span></div>
    <details class="mv" ${items.length?'':'open'}><summary>Uit de backlog toevoegen (${cand.length})</summary><div style="margin-top:8px">${candList}</div></details>
    <div class="row sp" style="margin-top:16px;border-top:1px solid var(--line);padding-top:14px">
      <button class="b a" data-act="agStart" data-id="${esc(id)}">Start overleg</button>
      <button class="b d" data-act="agDel" data-id="${esc(id)}">Overleg verwijderen</button></div>
  </div>`;
}

function progTop(id){
  const o=norm(S[COL][id]);const f=o.fase||'checkin';const fi=Math.max(0,FASES.findIndex(x=>x[0]===f));
  const p=prog(o,null);
  const main=!p.n?'Geen agendapunten. Ga na de check-in door naar de retrospective.':p.nd?`Volgend punt (${p.ni} van ${p.n}): ${esc(title(p.nd))}`:`Alle ${plural(p.n,'punt','punten')} behandeld`;
  const btn=f==='agenda'&&p.nd&&S3.data.inKring(p.nd,kr())?`<button class="b a" data-act="agBespreek" data-id="${esc(id)}" data-k="${esc(p.nx)}">Bespreek punt ${p.ni}</button>`
    :f==='agenda'&&!p.nd?`<button class="b a" data-act="agFase" data-id="${esc(id)}" data-v="retro" data-k="top">Naar de retrospective</button>`
    :f==='checkin'?`<button class="b" data-act="agFase" data-id="${esc(id)}" data-v="agenda" data-k="top">Naar de agendapunten</button>`:'';
  return `<section class="ag-prog" aria-label="Voortgang van de vergadering"><div><p class="ag-pl">Vergadering loopt · fase ${fi+1} van 3: ${FASES[fi][1]} ${p.n?` · ${p.done} van ${plural(p.n,'punt','punten')} behandeld`:''}</p>
    <p class="ag-pn">${main}</p>${p.dots}</div>${btn}</section>`;
}

function runView(id){
  const o=norm(S[COL][id]);
  const f=o.fase||'checkin';
  const k=S3.data.cur();
  const fi=Math.max(0,FASES.findIndex(x=>x[0]===f));
  const roles=[k.facilitator&&'facilitator '+esc(k.facilitator),k.notulist&&'notulist '+esc(k.notulist)].filter(Boolean).join(' · ');
  let body='';
  if(f==='checkin'){
    const L=k.leden||[];
    body=`<p class="hint">Een korte ronde: iedereen zegt in een zin hoe hij of zij erbij zit en of er iets is wat de anderen moeten weten. Geen discussie. Noem ook de rollen en de agenda.</p>
      ${L.length?`<div class="chips" style="margin-bottom:14px">${L.map(l=>`<span class="chip">${esc(l)}</span>`).join('')}</div>`:`<p class="small mut">Nog geen leden in deze kring. <a href="#kring">Leden toevoegen</a></p>`}
      ${fld('Notitie check-in',COL,id,'checkin','area','Wie is er, wie ontbreekt, bijzonderheden.')}
      <div class="row" style="justify-content:flex-end"><button class="b" data-act="agFase" data-id="${esc(id)}" data-v="agenda" data-k="bot">Naar de agendapunten</button></div>`;
  }else if(f==='agenda'){
    const nx=nextItem(o);
    const items=o.items.map(i=>drv(i)).filter(Boolean);
    const done=items.filter(d=>decided(d)||o.besproken.includes(d.id)).length;
    body=`<p class="hint">Neem de punten in volgorde door. Met Bespreken open je het consentproces voor dat punt; daarna kom je hier terug.</p>
      ${fixedItems(true)}
      <div class="row sp" style="margin:4px 0 10px"><h3 style="margin:0">Agenda</h3><span class="small mut">${done} van ${plural(items.length,'punt','punten')} behandeld${mins(o)?` · ${mins(o)} min gepland`:''}</span></div>
      ${items.length?`<ol class="ag-list">${items.map((d,i)=>{const gone=!S3.data.inKring(d,kr());const dec=decided(d);const bs=o.besproken.includes(d.id);const isN=d.id===nx;const tb=parseInt(o.tijdbox[d.id],10)||0;
        return `<li class="ag-it${dec?' ag-done':''}${isN?' ag-next':''}"><span class="ag-n">${i+1}</span><div><div class="ag-t">${esc(title(d))}</div><div class="ag-meta">${chipStage(d)}${bs&&!dec?'<span class="chip">Besproken</span>':''}${isN?'<span class="chip hot">Volgend punt</span>':''}${tb?`<span class="small mut">${tb} min</span>`:''}${gone?'<span class="chip hot">Doorgezet</span>':''}</div></div>
        <div class="ag-ctl"><span class="ag-sp"></span>${gone?'':`<button class="b o" data-act="agBespreek" data-id="${esc(id)}" data-k="${esc(d.id)}">${dec?'Bekijken':bs?'Verder bespreken':'Bespreken'}</button>`}</div></li>`}).join('')}</ol>`
        :`<div class="empty ag-empty"><h3>Geen agendapunten</h3><p>Dit overleg heeft geen punten uit de backlog. Je kunt direct door naar de retrospective.</p></div>`}
      <div class="row sp" style="margin-top:16px"><button class="b o" data-act="agFase" data-id="${esc(id)}" data-v="checkin" data-k="bot">Terug naar check-in</button><button class="b${nx?' o':''}" data-act="agFase" data-id="${esc(id)}" data-v="retro" data-k="bot">Naar de retrospective</button></div>`;
  }else{
    const A=o.retro.acties;
    body=`<p class="hint">Kijk kort terug op het overleg zelf: hoe ging het samenwerken, de tijd, de rollen? Kleine verbeteringen worden een spanning in de backlog.</p>
      <div class="grid g2b">${fld('Wat ging goed?',COL,id,'retro.goed','area')}${fld('Wat kan beter?',COL,id,'retro.beter','area')}</div>
      <h3>Acties</h3>
      ${A.length?A.map((a,i)=>actRow(id,a,i)).join(''):'<p class="small mut">Nog geen acties. Een actie kan met één klik een spanning in de backlog worden.</p>'}
      <button class="b o" data-act="agActAdd" data-id="${esc(id)}">Actie toevoegen</button>
      <div class="row sp" style="margin-top:16px;border-top:1px solid var(--line);padding-top:14px"><button class="b o" data-act="agFase" data-id="${esc(id)}" data-v="agenda" data-k="bot">Terug naar de agendapunten</button><button class="b a" data-act="agDone" data-id="${esc(id)}">Overleg afronden</button></div>`;
  }
  return `<div class="card ag-run"><div class="ag-head"><h2>${esc(o.titel||'Overleg')}</h2><span class="small mut">${esc(nl(o.datum))}${roles?' · '+roles:''}</span></div>
    <ol class="steps ag-steps" aria-label="Onderdelen van de vergadering" style="list-style:none;padding:0">${FASES.map(([v,t],i)=>`<li style="display:contents"><button class="${v===f?'on':i<fi?'done':''}" data-act="agFase" data-id="${esc(id)}" data-v="${v}" data-k="st"${v===f?' aria-current="step"':''}><i>${i+1}</i><span>${t}</span></button></li>`).join('')}</ol>
    ${body}</div>`;
}

function actRow(id,a,i){
  const d=a.driverId&&S.drivers[a.driverId];
  return `<div class="ag-act">${fld('Actie '+(i+1),COL,id,`retro.acties.${i}.tekst`,'text','','autocomplete="off" placeholder="Bijvoorbeeld: agenda een dag vooraf rondsturen"')}
    <div class="row sp">${a.driverId?`<span class="row">${d?`<span class="chip ok">In de backlog</span><span class="small mut">${esc(sLabel(d))}</span><a href="#backlog" data-act="agOpenDrv" data-d="${esc(a.driverId)}">Openen</a>`:'<span class="chip">Spanning verwijderd</span>'}</span>`
      :`<button class="b o" data-act="agActSpan" data-id="${esc(id)}" data-i="${i}">Maak spanning in backlog</button>`}
      <button class="b d" data-act="agActDel" data-id="${esc(id)}" data-i="${i}">Verwijderen</button></div></div>`;
}

function history(){
  const fs=finished();
  if(!fs.length)return `<p class="small mut">Afgeronde overleggen verschijnen hier, met hun retrospective.</p>`;
  const asc=[...fs].reverse();
  const bes=S3.data.listDrivers(kr()).filter(d=>d.besluit?.datum);
  const count={};let prev='';
  for(const {id,o} of asc){const end=o.afgerond||o.datum||'';count[id]=bes.filter(d=>d.besluit.datum>prev&&d.besluit.datum<=end).length;prev=end}
  const sum=t=>{t=String(t||'').trim();return t.length>90?t.slice(0,88)+'…':t};
  return `<div class="ag-hist">${fs.map(({id,o})=>{norm(o);const open=U.hist===id;const r=o.retro;
    const line=[r.goed&&'Goed: '+sum(r.goed),r.beter&&'Beter: '+sum(r.beter)].filter(Boolean);
    return `<article class="item${open?' open':''}"><button class="head" data-act="agHist" data-id="${esc(id)}" aria-expanded="${open}"><span class="t">${esc(o.titel||'Overleg')}</span><span class="chip">${esc(nl(o.datum))}</span>
      <span class="m"><span class="ag-nums">${plural(o.items.length,'punt','punten')} · ${plural(count[id],'besluit','besluiten')} · ${plural(r.acties.length,'actie','acties')}</span>${line.length?esc(line.join(' · ')):'Geen retrospective genoteerd.'}</span></button>
      ${open?`<div class="body">${o.checkin?`<p class="small"><b>Check-in:</b> ${esc(o.checkin)}</p>`:''}
        ${o.items.length?`<p class="small"><b>Agenda:</b></p><ol class="small" style="margin:0 0 10px;padding-left:20px">${o.items.map(i=>{const d=drv(i);return `<li>${d?esc(title(d))+' <span class="mut">('+esc(sLabel(d))+')</span>':'<span class="mut">verwijderd punt</span>'}</li>`}).join('')}</ol>`:''}
        <div class="grid g2b"><div class="stmt"><p><b>Wat ging goed</b></p><p>${esc(r.goed||'—')}</p></div><div class="stmt"><p><b>Wat kan beter</b></p><p>${esc(r.beter||'—')}</p></div></div>
        ${r.acties.length?`<h3>Acties</h3>${r.acties.map((a,i)=>actRow(id,a,i)).join('')}`:''}
        <div class="row" style="justify-content:flex-end"><button class="b d" data-act="agDel" data-id="${esc(id)}">Overleg verwijderen</button></div></div>`:''}</article>`}).join('')}</div>`;
}

/* ---------- view ---------- */
function view(){
  const run=running();
  const kn=esc(S3.data.cur().naam||'deze kring');
  const head=`<div class="ag-head"><h2>Vergadering</h2><span class="small mut">${kn}</span></div>`;
  if(run)return head+progTop(run.id)+runView(run.id);
  const ps=planned();
  if(U.sel&&!ps.some(x=>x.id===U.sel))U.sel=null;
  const sel=U.sel||(ps[0]&&ps[0].id)||null;
  const right=sel?builder(sel):`<div class="empty ag-empty"><h3>Nog geen overleg gepland</h3><p>Een vast ritme helpt: plan het overleg, stel vooraf de agenda samen uit de backlog en sluit af met een korte retrospective.</p>
    <ol><li>Plan een overleg met het formulier.</li><li>Kies agendapunten, of laat de app een agenda voorstellen.</li><li>Start het overleg en bespreek punt voor punt.</li></ol>
    ${backlog().length?'':`<p><a href="#backlog">Eerst spanningen melden in de backlog</a></p>`}</div>`;
  return `${head}
    <div class="grid g2"><div class="grid" style="align-content:start">${plannedList(sel)}${planForm(!!ps.length)}${direct()}</div><section>${right}</section></div>
    <section class="ag-sec"><h2>Eerdere overleggen</h2>${history()}</section>`;
}

S3.addView({key:'agenda',label:'Vergadering',order:15,render:view});
document.addEventListener('input',e=>{
  if(!e.target.matches||!e.target.matches('[data-agtb]'))return;
  const id=(e.target.dataset.b||'').split('|')[1];const o=id&&S[COL][id];const t=document.getElementById('agTot');
  if(o&&t)t.textContent=mins(norm(o))+' min';
});

/* ---------- hooks in het overlegscherm ---------- */
S3.hook('overlegBoven',d=>{
  const run=running();if(!run)return '';
  const o=norm(run.o);const p=prog(o,d&&d.id);
  const now=!d?'Kies een punt, of ga terug naar de vergadering.':p.pos>=0?`Punt ${p.pos+1} van ${p.n}: ${esc(title(d))}`:`Extra punt (niet op de agenda): ${esc(title(d))}`;
  return `<section class="ag-prog" aria-label="Voortgang van de vergadering"><div><p class="ag-pl">${esc(o.titel||'Overleg')} · ${p.done} van ${plural(p.n,'punt','punten')} behandeld</p>
    <p class="ag-pn">${now}</p><p class="ag-px">${nextTxt(p)}</p>${p.dots}</div>
    <button class="b o" data-act="agBack" data-id="${esc(run.id)}" data-k="top">Terug naar vergadering</button></section>`;
});
S3.hook('overlegEinde',d=>{
  const run=running();if(!run)return '';
  const p=prog(norm(run.o),d&&d.id);
  return `<div class="ag-end"><button class="b o" data-act="agBack" data-id="${esc(run.id)}" data-k="end">Terug naar vergadering · ${p.nd?'volgend punt: '+esc(title(p.nd)):'daarna de retrospective'}</button></div>`;
});

/* ---------- acties ---------- */
const get=b=>{const o=S[COL][b.dataset.id];return o?norm(o):null};
const dk=b=>b.dataset.k||b.dataset.d;
/* naar het begin van het werkvlak, onder de vaste navigatie */
const toTop=()=>{const m=document.querySelector('main'),n=document.querySelector('nav');if(!m)return;const y=Math.max(0,m.offsetTop-(n?n.offsetHeight:0));if(window.scrollY>y)window.scrollTo({top:y})};
const later=()=>setTimeout(toTop,0);
function openDriver(did){
  const d=S.drivers[did];if(!d)return false;
  S.sel=did;
  S3.data.ensureLeden(d);
  S3.data.put('drivers',did,d,true);
  if(location.hash==='#overleg')S3.render(true);else location.hash='overleg';
  later();
  return true;
}

S3.onSubmit('agPlan',f=>{
  const datum=f.querySelector('#agDatum').value||today();
  const titel=f.querySelector('#agTitel').value.trim()||'Kringoverleg';
  const id=uid();
  S3.data.put(COL,id,{kring:kr(),datum,titel,status:'gepland',items:[],tijdbox:{},besproken:[],checkin:'',retro:{goed:'',beter:'',acties:[]},gemaakt:today()},true);
  U.sel=id;S3.render(true);flash('Overleg gepland. Stel nu de agenda samen.');
});
S3.on('agSel',b=>{U.sel=b.dataset.id});
S3.on('agAdd',b=>{const o=get(b);if(!o)return;const d=dk(b);if(!o.items.includes(d))o.items.push(d);save(b.dataset.id)});
S3.on('agRem',b=>{const o=get(b);if(!o)return;const d=dk(b);const prev=[...o.items];const tb=o.tijdbox[d];o.items=o.items.filter(x=>x!==d);delete o.tijdbox[d];save(b.dataset.id);
  flash('Punt van de agenda gehaald',()=>{const x=S[COL][b.dataset.id];if(!x)return;norm(x);x.items=prev;if(tb!=null)x.tijdbox[d]=tb;save(b.dataset.id)})});
const mv=(b,dir)=>{const o=get(b);if(!o)return;const i=o.items.indexOf(dk(b)),j=i+dir;if(i<0||j<0||j>=o.items.length)return;[o.items[i],o.items[j]]=[o.items[j],o.items[i]];save(b.dataset.id)};
S3.on('agUp',b=>mv(b,-1));
S3.on('agDown',b=>mv(b,1));
S3.on('agSuggest',b=>{
  const o=get(b);if(!o)return;
  const max=5;const before=o.items.length;
  for(const d of backlog()){if(o.items.length>=Math.max(max,before))break;if(!o.items.includes(d.id))o.items.push(d.id)}
  const n=o.items.length-before;
  save(b.dataset.id);
  flash(n?plural(n,'punt','punten')+' voorgesteld op prioriteit en leeftijd. Pas de volgorde aan waar nodig.':'De agenda heeft al '+plural(before,'punt','punten')+'. Voeg handmatig meer toe als dat past.');
});
S3.on('agStart',b=>{
  const o=get(b);if(!o)return;
  if(running()){flash('Er loopt al een overleg in deze kring');return}
  o.status='bezig';o.fase='checkin';o.gestart=today();save(b.dataset.id);U.sel=null;
  later();
});
S3.on('agDel',b=>{
  const id=b.dataset.id;const o=S[COL][id];if(!o)return;
  const copy=S3.util.clone(o);
  S3.data.remove(COL,id);if(U.sel===id)U.sel=null;if(U.hist===id)U.hist=null;
  flash('Overleg verwijderd',()=>S3.data.put(COL,id,copy,true));
});
S3.on('agFase',b=>{const o=get(b);if(!o)return;o.fase=b.dataset.v||b.dataset.f;save(b.dataset.id);later()});
S3.on('agBespreek',b=>{
  const o=get(b);const did=dk(b);
  if(!o||!S.drivers[did]){flash('Dit punt bestaat niet meer');return}
  if(!o.besproken.includes(did))o.besproken.push(did);
  save(b.dataset.id);
  openDriver(did);
  return false;
});
S3.on('agDirectGo',()=>{
  const v=document.getElementById('agDirect')?.value;
  if(!v||!S.drivers[v]){flash('Kies eerst een driver');document.getElementById('agDirect')?.focus();return false}
  openDriver(v);
  return false;
});
S3.on('agEval',b=>{S.openEval=b.dataset.id;location.hash='besluiten';return false});
S3.on('agBack',b=>{const o=get(b);if(o){o.fase='agenda';save(b.dataset.id)}location.hash='agenda';later();return false});
S3.on('agActAdd',b=>{const o=get(b);if(!o)return;o.retro.acties.push({tekst:'',driverId:''});save(b.dataset.id);
  setTimeout(()=>{const f=document.getElementById(('f-'+COL+'-'+b.dataset.id+'-retro.acties.'+(o.retro.acties.length-1)+'.tekst').replace(/[^\w-]/g,'-'));f&&f.focus()},0)});
S3.on('agActDel',b=>{const o=get(b);if(!o)return;const i=+b.dataset.i;const a=o.retro.acties[i];if(!a)return;
  o.retro.acties.splice(i,1);save(b.dataset.id);
  flash('Actie verwijderd',()=>{const x=S[COL][b.dataset.id];if(!x)return;norm(x);x.retro.acties.splice(Math.min(i,x.retro.acties.length),0,a);save(b.dataset.id)})});
S3.on('agActSpan',b=>{
  const o=get(b);if(!o)return;const a=o.retro.acties[+b.dataset.i];if(!a)return;
  const t=String(a.tekst||'').trim();
  if(!t){flash('Schrijf eerst de actie op');return}
  const did=uid();
  S3.data.put('drivers',did,{spanning:t,melder:'Retrospective',status:'spanning',prio:'middel',gemaakt:today(),kring:o.kring||kr()},true);
  a.driverId=did;save(b.dataset.id);
  flash('Spanning toegevoegd aan de backlog');
});
S3.on('agOpenDrv',b=>{S.open=b.dataset.d;S.filter=''});
S3.on('agDone',b=>{
  const o=get(b);if(!o)return;
  o.status='afgerond';o.afgerond=today();delete o.fase;save(b.dataset.id);
  U.hist=b.dataset.id;flash('Overleg afgerond');
});
S3.on('agHist',b=>{U.hist=U.hist===b.dataset.id?null:b.dataset.id});
}
