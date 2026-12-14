/* review: rolreview met ontwikkelplan (S3-patronen Peer Review, Peer Feedback, Development Plan).
   Collectie 'reviews', verborgen view #review (tab Rollen), hook rolPanel(rol). */
{
const S3=window.S3;
const S=S3.state;
const {esc,uid,today,nl,fld,flash,plusMonths,clone}=S3.util;
const COL='reviews';
const U={draft:{},ai:{}};

S3.subscribe(COL);
S3.subscribe('rollen');

/* ---------- stappen en aspecten (eigen woorden, naar sociocracy30.org) ---------- */
const STEPS=[
  {t:'Uitnodigen',h:'De rolhouder start de review en nodigt mensen uit met verschillende blikken: collega’s die met de rol samenwerken, iemand namens de delegator (de kring of persoon die de rol heeft belegd) en eventueel iemand van buiten. Spreek af wie het gesprek leidt: de rolhouder zelf of een facilitator.'},
  {t:'Rol en aanpak',h:'De rolhouder licht de rolbeschrijving toe (doel, verantwoordelijkheden, randvoorwaarden) en vertelt hoe hij of zij de rol aanpakt. De anderen stellen alleen verhelderingsvragen.'},
  {t:'Waardering',h:'Rondes van waardering: wat ging goed en wat heeft de rol opgeleverd? De rolhouder begint met een zelfreflectie, daarna is iedereen om de beurt aan de beurt. Ga door tot niemand nog iets toe te voegen heeft.'},
  {t:'Verbeterpunten',h:'Rondes van concrete, uitvoerbare verbetersuggesties. De rolhouder begint weer. De rolhouder luistert, vat samen in eigen woorden en stelt hooguit verhelderingsvragen: niet verdedigen of discussiëren.'},
  {t:'Ontwikkelplan',h:'Stel samen een ontwikkelplan op: concrete acties met wie, wanneer en welke ondersteuning, eventuele aanpassingen van de aanpak en van de roldefinitie, waaraan je merkt dat het werkt, en de datum van de volgende review.'},
  {t:'Consent',h:'Het ontwikkelplan heeft consent nodig van de rolhouder én van de delegator. Is er een bezwaar, ga dan terug naar het plan en pas het samen aan.'},
  {t:'Vastleggen',h:'Controleer het verslag en rond de review af. Het plan komt in de historie van de rol; op de reviewdatum kijk je samen terug.'}];
const ASP=[
  ['waarde','Waarde','Wat de rol heeft opgeleverd, gezien het doel van de rol.'],
  ['werkwijze','Werkwijze en samenwerking','Hoe de rolhouder werkt en samenwerkt met de delegator, collega’s en andere betrokkenen.'],
  ['delegator','Delegator','Hoe goed de kring of persoon die de rol belegde de eigen verantwoordelijkheden nakomt: steun, middelen, duidelijkheid.'],
  ['roldefinitie','Roldefinitie','Of de rol zelf goed is ontworpen: doel, verantwoordelijkheden, randvoorwaarden en aangrenzende rollen.'],
  ['vaardigheden','Competenties en vaardigheden','Wat de rolhouder kan en nog kan leren voor deze rol.'],
  ['strategie','Strategie','De aanpak die de rolhouder kiest om het doel van de rol te bereiken.']];
const ASPN=Object.fromEntries(ASP.map(a=>[a[0],a[1]]));
const BRON='Gebaseerd op de S3-patronen Peer Review en Development Plan, sociocracy30.org, CC BY-SA 4.0';

/* ---------- stijl ---------- */
const css=`
.rv-top{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:baseline;justify-content:space-between;margin-bottom:6px}
.rv-top h2{margin:0;overflow-wrap:anywhere}
.steps.rv-steps{list-style:none;padding:0}
.rv-sec{margin-top:18px}
.rv-lead{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px;color:var(--mut);margin-bottom:8px}
.rv-pick{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px}
.rv-tog{font:inherit;font-size:15px;font-weight:500;min-height:44px;padding:8px 14px;border-radius:8px;border:1px solid var(--field);background:transparent;color:var(--ink);cursor:pointer}
.rv-tog[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.rv-tog:focus-visible,.rv-x:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.rv-x{font:inherit;font-size:14px;min-height:44px;min-width:44px;padding:0 10px;border-radius:8px;border:1px solid var(--line);background:transparent;color:var(--accink);cursor:pointer}
.rv-ext{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end}
.rv-ext label.f{flex:1 1 220px;margin:0}
.rv-asp{display:grid;gap:6px;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));margin:0 0 14px;padding:0;list-style:none}
.rv-asp li{background:var(--soft);border-radius:8px;padding:8px 10px;font-size:14px;border-left:3px solid var(--line)}
.rv-asp li b{display:block;font-weight:500}
.rv-asp li.rv-ok{border-left-color:var(--ok)}
.rv-asp li span{color:var(--mut)}
.rv-turn{border:1px solid var(--line);border-radius:10px;padding:12px;margin-bottom:10px;background:var(--card)}
.rv-turn.rv-first{border-left:4px solid var(--acc)}
.rv-turn h4{margin:0 0 8px;font-size:16px;display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}
.rv-items{list-style:none;margin:0 0 10px;padding:0;display:grid;gap:6px}
.rv-items li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:start;background:var(--soft);border-radius:8px;padding:8px 10px}
.rv-items li p{margin:0;overflow-wrap:anywhere}
.rv-items .rv-ia{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.rv-add{display:grid;grid-template-columns:minmax(0,220px) minmax(0,1fr) auto;gap:8px;align-items:end}
.rv-add label.f{margin:0}
.rv-add textarea{min-height:48px}
@media(max-width:700px){.rv-add{grid-template-columns:minmax(0,1fr)}}
.rv-act{border:1px solid var(--line);border-radius:10px;padding:12px;margin-bottom:10px;background:var(--card)}
.rv-act .rv-ah{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}
.rv-hist{display:grid;gap:8px;margin-top:8px}
.rv-hi{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--soft)}
.rv-hi p{margin:0 0 4px;overflow-wrap:anywhere}
.rv-hi ul,.rv-sum ul{margin:4px 0 6px;padding-left:20px}
.rv-panel{border-top:1px solid var(--line);margin-top:14px;padding-top:12px}
.rv-panel h3{margin-bottom:4px}
.rv-sum h3{margin-top:14px}
.rv-sum p,.rv-sum li{overflow-wrap:anywhere}
.rv-src{margin-top:22px;font-size:13px;color:var(--mut)}
.rv-nav{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-top:18px;border-top:1px solid var(--line);padding-top:14px}
.rv-nav .row{flex-wrap:wrap;justify-content:flex-end}
body.meet .rv-turn h4{font-size:21px}
body.meet .rv-items li,body.meet .rv-asp li,body.meet .rv-hi,body.meet .rv-lead{font-size:18px}
body.meet .rv-tog,body.meet .rv-x{min-height:52px;font-size:17px}
body.meet .rv-src{font-size:15px}
body.meet #rvCard label.f>span,body.meet #rvCard .small,body.meet #rvCard .chip,body.meet #rvCard .why{font-size:17px}
body.meet #rvCard label.f>em{font-size:16px}
`;
const st=document.createElement('style');st.textContent=css;document.head.append(st);

/* ---------- gegevens ---------- */
const rollen=()=>Object.entries(S.rollen||{}).map(([id,r])=>({id,...r})).filter(r=>S3.data.inKring(r)).sort((a,b)=>String(a.naam||'').localeCompare(String(b.naam||'')));
const reviewsOf=rolId=>Object.entries(S[COL]||{}).map(([id,r])=>({id,...r})).filter(r=>r.rol===rolId).sort((a,b)=>String(b.gemaakt||'').localeCompare(String(a.gemaakt||''))||String(b.id).localeCompare(String(a.id)));
const lopend=rolId=>reviewsOf(rolId).find(r=>r.status!=='afgerond');
const cur=()=>{const id=S.reviewId;const r=id&&S[COL]?.[id];return r&&S3.data.inKring(r)?r:null};
const order=r=>{const h=String(r.houder||'').trim();return [h||'Rolhouder',...(r.deelnemers||[]).filter(n=>n!==h)]};
const acties=r=>(r.plan?.acties||[]).filter(a=>String(a.tekst||'').trim());
const save=(id,r)=>S3.data.put(COL,id,r,true);
const rolNaam=r=>(S.rollen?.[r.rol]?.naam)||r.rolSnap?.naam||'Onbekende rol';

function blocked(r,i){
  if(i>=1){if(!String(r.houder||'').trim())return 'Vul eerst in wie de rol houdt.';
    if(!(r.deelnemers||[]).filter(n=>n!==r.houder).length)return 'Nodig minstens één andere deelnemer uit.';
    if(r.leider==='facilitator'&&!String(r.facilitator||'').trim())return 'Kies een facilitator, of laat de rolhouder leiden.'}
  if(i>=3&&!(r.waardering||[]).length)return 'Noteer eerst minstens één waardering.';
  if(i>=4&&!(r.verbeter||[]).length)return 'Noteer eerst minstens één verbeterpunt.';
  if(i>=5){if(!acties(r).length)return 'Voeg minstens één concrete actie toe aan het ontwikkelplan.';
    if(!r.plan?.reviewDatum)return 'Kies de datum van de volgende review.'}
  if(i>=6){const c=r.consent||{};
    if(c.houder==='bezwaar'||c.delegator==='bezwaar')return 'Er is een bezwaar tegen het plan. Pas het plan aan en vraag opnieuw om consent.';
    const mis=[!c.houder&&'de rolhouder',!c.delegator&&'de delegator'].filter(Boolean);
    if(mis.length)return 'Nog consent nodig van '+mis.join(' en ')+'.'}
  return '';
}

/* ---------- rolPanel: in het roldetail van rollen.js ---------- */
S3.hook('rolPanel',rol=>{
  if(!rol||!rol.id)return '';
  const all=reviewsOf(rol.id);const open=all.find(r=>r.status!=='afgerond');
  const done=all.filter(r=>r.status==='afgerond');const last=done[0];
  const due=last?.plan?.reviewDatum&&last.plan.reviewDatum<=today()&&!open;
  const stat=open?`<span class="chip hot">Review bezig: stap ${(open.stap||0)+1} van ${STEPS.length}</span>`
    :last?`<span class="chip ok">Laatste review ${esc(nl(last.afgerond||last.datum))}</span>${last.plan?.reviewDatum?` <span class="chip${due?' hot':''}">Volgende ${esc(nl(last.plan.reviewDatum))}</span>`:''}`
    :'<span class="chip">Nog geen review</span>';
  return `<div class="rv-panel"><div class="row sp"><h3>Rolreview</h3><span class="row">${stat}</span></div>
    <p class="small mut">Samen terugkijken op de rol, met waardering, verbeterpunten en een ontwikkelplan.</p>
    <button class="b ${open||due?'a':'o'}" data-act="rvStart" data-id="${esc(rol.id)}">${open?'Doorgaan met review':'Rolreview starten'}</button>
    ${done.length?`<details class="rv-sec"><summary>Eerdere reviews (${done.length})</summary><div class="rv-hist">${done.map(histItem).join('')}</div></details>`:''}</div>`;
});
function histItem(r){
  const p=r.plan||{};
  return `<div class="rv-hi"><p><b>${esc(nl(r.afgerond||r.datum))}</b> · rolhouder ${esc(r.houder||'—')}${p.reviewDatum?' · volgende review '+esc(nl(p.reviewDatum)):''}</p>
  ${acties(r).length?`<ul>${acties(r).map(a=>`<li>${esc(a.tekst)}${a.wie?' ('+esc(a.wie)+')':''}${a.wanneer?', '+esc(nl(a.wanneer)):''}</li>`).join('')}</ul>`:''}
  <button class="b o" data-act="rvOpen" data-id="${esc(r.id)}">Verslag bekijken</button></div>`;
}

/* ---------- view ---------- */
function vReview(){
  const rs=rollen();
  const src=`<p class="rv-src">${BRON}</p>`;
  const hasRollen=!!document.querySelector('#tabs a[data-v="rollen"]');
  if(!rs.length&&!cur())return `<h2>Rolreview</h2><div class="empty"><h3>Nog geen rollen in ${esc(S3.data.cur().naam||'deze kring')}</h3><p>Een rolreview gaat altijd over een rol. Maak eerst een rol aan en wijs een rolhouder aan.</p>${hasRollen?'<a href="#rollen">Naar Rollen</a>':'<p class="small">Het onderdeel Rollen is nog niet beschikbaar.</p>'}</div>${src}`;
  const r=cur();
  if(!r)return `<h2>Rolreview</h2><p class="hint">Kies de rol die je samen wilt reviewen. De rolhouder start en leidt de review, of vraagt een facilitator.</p>
    <div class="list">${rs.map(x=>{const o=lopend(x.id);return `<div class="card row sp"><div><b>${esc(x.naam||'Naamloze rol')}</b><br><span class="small mut">${x.houder?'rolhouder '+esc(x.houder):'nog geen rolhouder'}</span></div><button class="b ${o?'a':'o'}" data-act="rvStart" data-id="${esc(x.id)}">${o?'Doorgaan met review':'Rolreview starten'}</button></div>`}).join('')}</div>
    ${hasRollen?'<p style="margin-top:14px"><a href="#rollen">Terug naar Rollen</a></p>':''}${src}`;
  const id=S.reviewId;
  const back=hasRollen?'<a href="#rollen">Terug naar Rollen</a>':`<a href="#review" data-act="rvList">Alle rollen</a>`;
  if(r.status==='afgerond')return `<div class="rv-top"><h2>Rolreview: ${esc(rolNaam(r))}</h2><span class="chip ok">Afgerond ${esc(nl(r.afgerond))}</span></div><p class="small mut">${back}</p><div class="card rv-sum">${summary(r)}</div>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="b d" data-act="rvDel" data-id="${esc(id)}">Review verwijderen</button></div>${src}`;
  const stap=Math.min(Math.max(r.stap||0,0),6);
  const steps=`<ol class="steps rv-steps" aria-label="Stappen van de rolreview">${STEPS.map((s,i)=>{const why=i>stap?blocked(r,i):'';return `<li style="display:contents"><button class="${i===stap?'on':i<stap?'done':''}" data-act="rvStap" data-i="${i}"${i===stap?' aria-current="step"':''}${why?` disabled title="${esc(why)}"`:''}><i>${i+1}</i><span>${s.t}</span></button></li>`}).join('')}</ol>`;
  const lead=r.leider==='facilitator'&&r.facilitator?'facilitator '+esc(r.facilitator):'de rolhouder leidt';
  const nb=stap<6?blocked(r,stap+1):'';
  return `<div class="rv-top"><h2>Rolreview: ${esc(rolNaam(r))}</h2><span class="small mut">${back}</span></div>
  <div class="rv-lead"><span>Rolhouder: <b>${esc(r.houder||'nog niet gekozen')}</b></span><span>${lead}</span><span>gestart ${esc(nl(r.datum))}</span></div>
  <div class="card" id="rvCard">${steps}<h3>Stap ${stap+1}: ${STEPS[stap].t}</h3><p class="hint">${STEPS[stap].h}</p>${body(id,r,stap)}
  <div class="rv-nav"><button class="b o" data-act="rvStap" data-i="${stap-1}" ${stap?'':'disabled'}>Vorige stap</button>${stap<6?`<div class="row"><p class="why" id="rvWhy">${esc(nb)}</p><button class="b" id="rvNext" data-act="rvStap" data-i="${stap+1}" ${nb?'disabled':''}>Volgende: ${STEPS[stap+1].t}</button></div>`:''}</div></div>
  <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="b d" data-act="rvDel" data-id="${esc(id)}">Review verwijderen</button></div>
  ${S3.util.ledenList()}${src}`;
}

function body(id,r,stap){
  const L=S3.data.cur().leden||[];
  if(stap===0){
    const others=[...new Set([...L,...(r.deelnemers||[])])].filter(n=>n&&n!==r.houder);
    const ext=(r.deelnemers||[]).filter(n=>!L.includes(n)&&n!==r.houder);
    const facOpts=[['','Kies…'],...[...new Set([S3.data.cur().facilitator,...L,...ext].filter(Boolean))].map(n=>[n,n])];
    return `<div class="grid g2b"><div>${fld('Rolhouder','reviews',id,'houder','text','Wie houdt de rol en start de review?','list="leden" autocomplete="off"')}
      ${fld('Delegator','reviews',id,'delegator','text','De kring of persoon die de rol heeft belegd. Geeft samen met de rolhouder consent op het plan.')}</div>
      <div>${fld('Wie leidt de review?','reviews',id,'leider','select',[['houder','De rolhouder zelf'],['facilitator','Een facilitator']])}
      ${r.leider==='facilitator'?fld('Facilitator','reviews',id,'facilitator','select',facOpts):''}</div></div>
      <h4 style="margin:6px 0 2px">Wie geeft feedback?</h4><p class="small mut">Kies mensen met verschillende perspectieven op de rol.</p>
      <div class="rv-pick" role="group" aria-label="Deelnemers">${others.length?others.map(n=>{const on=(r.deelnemers||[]).includes(n);return `<button type="button" class="rv-tog" data-act="rvLid" data-v="${esc(n)}" aria-pressed="${on}">${esc(n)}${ext.includes(n)?' (extern)':''}</button>`}).join(''):`<span class="small mut">De kring heeft nog geen andere leden. Voeg ze toe onder <a href="#kring">Kring</a> of nodig hieronder iemand van buiten uit.</span>`}</div>
      <form id="rvExtF" class="rv-ext"><label class="f" for="rvExt"><span>Iemand van buiten de kring uitnodigen</span><input id="rvExt" autocomplete="off" placeholder="Bijvoorbeeld: teamleider of collega van een andere sectie"></label><button class="b o">Uitnodigen</button></form>`;
  }
  if(stap===1){
    const rol=S.rollen?.[r.rol]||r.rolSnap||{};
    return `<div class="stmt"><p><b>Rol:</b> ${esc(rol.naam||'—')}</p><p><b>Doel:</b> ${esc(rol.doel||'Nog niet beschreven.')}</p><p><b>Verantwoordelijkheden:</b> ${esc(rol.verantwoordelijkheden||'Nog niet beschreven.')}</p>${rol.randvoorwaarden?`<p><b>Randvoorwaarden:</b> ${esc(rol.randvoorwaarden)}</p>`:''}${rol.termijnTot?`<p><b>Termijn tot:</b> ${esc(nl(rol.termijnTot))}</p>`:''}</div>
      ${fld('Aanpak van de rolhouder','reviews',id,'aanpak','area','Hoe pak je de rol aan, wat heb je gedaan, waar loop je tegenaan?','style="min-height:120px"')}
      ${fld('Verhelderingsvragen en antwoorden','reviews',id,'vragen','area','Alleen vragen om te begrijpen, nog geen feedback.')}`;
  }
  if(stap===2||stap===3)return rounds(id,r,stap===2?'waardering':'verbeter');
  if(stap===4){
    const p=r.plan||{};const A=p.acties||[];const k='rv-'+id;const out=U.ai[id];
    return `<details class="mv" style="margin-top:0"><summary>Verbeterpunten uit de review (${(r.verbeter||[]).length})</summary><ul>${(r.verbeter||[]).map(v=>`<li>${esc(ASPN[v.aspect]||'')}: ${esc(v.tekst)} <span class="mut">(${esc(v.wie)})</span></li>`).join('')}</ul></details>
      ${S3.ai?`<div class="row" style="margin-bottom:12px"><button class="b o" data-act="rvCoach" data-id="${esc(id)}" ${S.busy[k]?'disabled':''}>${S.busy[k]?'Coach denkt na…':'Coach: maak een concept-plan van de verbeterpunten'}</button></div>`:''}
      ${out?`<div class="ai"><p><b>Concept van de coach</b></p>${out.acties?.length?`<ul>${out.acties.map(a=>`<li>${esc(a.tekst)}${a.wie?' ('+esc(a.wie)+')':''}${a.steun?'. Steun: '+esc(a.steun):''}</li>`).join('')}</ul>`:''}${out.strategie?`<p><b>Aanpak:</b> ${esc(out.strategie)}</p>`:''}${out.roldefinitie?`<p><b>Roldefinitie:</b> ${esc(out.roldefinitie)}</p>`:''}${out.criteria?`<p><b>Criteria:</b> ${esc(out.criteria)}</p>`:''}<div class="row"><button class="b o" data-act="rvCoachTake" data-id="${esc(id)}">Overnemen in het plan</button><button class="b o" data-act="rvCoachDrop" data-id="${esc(id)}">Negeren</button></div><p class="small mut">Advies van de coach. Rolhouder en delegator beslissen.</p></div>`:''}
      <h4 style="margin:8px 0">Acties</h4>
      ${A.map((a,i)=>`<div class="rv-act"><div class="rv-ah"><b>Actie ${i+1}</b><button class="rv-x" data-act="rvActDel" data-id="${esc(id)}" data-i="${i}" aria-label="Actie ${i+1} verwijderen">Verwijderen</button></div>
        ${fld('Wat ga je doen?','reviews',id,`plan.acties.${i}.tekst`,'area','','style="min-height:56px"')}
        <div class="grid g2b">${fld('Wie','reviews',id,`plan.acties.${i}.wie`,'text','','list="leden" autocomplete="off"')}${fld('Wanneer klaar','reviews',id,`plan.acties.${i}.wanneer`,'date')}</div>
        ${fld('Ondersteuning','reviews',id,`plan.acties.${i}.steun`,'text','Wat of wie helpt daarbij? Ook wat de delegator doet.')}</div>`).join('')}
      <button class="b o" data-act="rvActAdd" data-id="${esc(id)}">Actie toevoegen</button>
      <div class="grid g2b rv-sec"><div>${fld('Aanpassingen in de aanpak','reviews',id,'plan.strategie','area','Wat verandert er aan hoe de rolhouder de rol invult?')}${fld('Voorstel voor de roldefinitie','reviews',id,'plan.roldefinitie','area','Aanpassingen aan doel, verantwoordelijkheden of randvoorwaarden. Breng ze als spanning in de kring.')}</div>
      <div>${fld('Waaraan merken we dat het werkt?','reviews',id,'plan.criteria','area','Evaluatiecriteria voor het plan.')}${fld('Volgende review','reviews',id,'plan.reviewDatum','date')}</div></div>`;
  }
  if(stap===5){
    const c=r.consent||{};
    const row=(k,wie,lab)=>`<div class="member"><div class="row sp"><b>${esc(lab)}: ${esc(wie||'—')}</b><div class="seg" role="group" aria-label="Keuze van ${esc(lab)}">${[['consent','Consent'],['bezwaar','Bezwaar']].map(([v,t])=>`<button data-act="rvKeuze" data-id="${esc(id)}" data-k="${k}" data-v="${v}" class="${c[k]===v?'on':''}" aria-pressed="${c[k]===v}">${t}</button>`).join('')}</div></div>
      ${c[k]==='bezwaar'?`<div style="margin-top:10px">${fld('Het bezwaar','reviews',id,`consent.${k}Tekst`,'area','Wat moet er anders aan het plan?')}<button class="b o" data-act="rvStap" data-i="4">Terug naar het plan</button></div>`:''}</div>`;
    return `<div class="rv-sum">${planHtml(r)}</div>${row('houder',r.houder,'Rolhouder')}${row('delegator',r.delegator,'Delegator')}
      ${c.houder==='consent'&&c.delegator==='consent'?'<p><b>Consent bereikt.</b> Ga door naar vastleggen.</p>':''}`;
  }
  if(stap===6){const why=blocked(r,6);
    return `${why?`<div class="ai"><b>Nog niet klaar.</b> ${esc(why)}</div>`:''}<div class="rv-sum">${summary(r)}</div>
      <button class="b a" id="rvFinish" data-act="rvFinish" data-id="${esc(id)}" ${why?'disabled':''}>Review afronden en vastleggen</button>`}
  return '';
}

function rounds(id,r,kind){
  const items=r[kind]||[];const names=order(r);const ver=kind==='verbeter';
  const seen=new Set(items.map(x=>x.aspect));
  const aspHtml=`<ul class="rv-asp" aria-label="Aspecten om langs te lopen">${ASP.map(([k,t,d])=>`<li class="${seen.has(k)?'rv-ok':''}"><b>${t}${seen.has(k)?' <span class="sr">(besproken)</span>':''}</b><span>${d}</span></li>`).join('')}</ul>`;
  return `<p class="small mut">Loop alle zes aspecten langs. Groen gemarkeerd: al besproken in deze ronde.</p>${aspHtml}
  ${names.map((n,i)=>{const mine=items.map((x,j)=>({...x,j})).filter(x=>x.wie===n);const key=kind+'-'+i;
    return `<div class="rv-turn${i===0?' rv-first':''}"><h4>${esc(n)}${i===0?' <span class="chip hot">rolhouder, begint</span>':''}</h4>
    ${mine.length?`<ul class="rv-items">${mine.map(x=>`<li><p><span class="rv-ia"><span class="chip">${esc(ASPN[x.aspect]||'Algemeen')}</span>${x.spanning&&S.drivers[x.spanning]?' <a class="small" href="#backlog">In de backlog</a>':''}</span>${esc(x.tekst)}</p><span class="rv-ia">${ver&&x.aspect==='roldefinitie'&&!(x.spanning&&S.drivers[x.spanning])?`<button class="rv-x" data-act="rvSpan" data-id="${esc(id)}" data-i="${x.j}">Maak er een spanning van</button>`:''}<button class="rv-x" data-act="rvDelItem" data-id="${esc(id)}" data-k="${kind}" data-i="${x.j}" aria-label="Verwijderen">Verwijderen</button></span></li>`).join('')}</ul>`:''}
    <div class="rv-add"><label class="f" for="rv-a-${key}"><span>Aspect</span><select id="rv-a-${key}" data-rvd="a-${key}">${ASP.map(([k,t])=>`<option value="${k}"${(U.draft['a-'+key]||'waarde')===k?' selected':''}>${t}</option>`).join('')}</select></label>
    <label class="f" for="rv-t-${key}"><span>${ver?(i===0?'Wat wil ik verbeteren?':'Verbetersuggestie'):(i===0?'Wat ging goed? (zelfreflectie)':'Waardering')}</span><textarea id="rv-t-${key}" data-rvd="t-${key}">${esc(U.draft['t-'+key]||'')}</textarea></label>
    <button class="b o" data-act="rvAdd" data-k="${kind}" data-i="${i}" data-id="${esc(id)}" ${String(U.draft['t-'+key]||'').trim()?'':'disabled'}>Noteren</button></div></div>`}).join('')}
  <p class="small mut">${items.length} ${ver?(items.length===1?'verbeterpunt':'verbeterpunten'):(items.length===1?'waardering':'waarderingen')} genoteerd. Herhaal de ronde zolang er nog iets bij komt.</p>`;
}

function planHtml(r){
  const p=r.plan||{};
  return `<h3>Ontwikkelplan</h3>${acties(r).length?`<ul>${acties(r).map(a=>`<li><b>${esc(a.tekst)}</b>${a.wie?' · '+esc(a.wie):''}${a.wanneer?' · klaar '+esc(nl(a.wanneer)):''}${a.steun?'<br><span class="small mut">Ondersteuning: '+esc(a.steun)+'</span>':''}</li>`).join('')}</ul>`:'<p class="mut">Nog geen acties.</p>'}
  ${p.strategie?`<p><b>Aanpak:</b> ${esc(p.strategie)}</p>`:''}${p.roldefinitie?`<p><b>Roldefinitie:</b> ${esc(p.roldefinitie)}</p>`:''}${p.criteria?`<p><b>Criteria:</b> ${esc(p.criteria)}</p>`:''}<p><b>Volgende review:</b> ${esc(p.reviewDatum?nl(p.reviewDatum):'nog niet gekozen')}</p>`;
}
function summary(r){
  const c=r.consent||{};const rol=r.rolSnap||{};
  const list=(arr)=>arr.length?`<ul>${arr.map(x=>`<li>${esc(ASPN[x.aspect]||'')}: ${esc(x.tekst)} <span class="mut">(${esc(x.wie)})</span></li>`).join('')}</ul>`:'<p class="mut">Geen.</p>';
  return `${planHtml(r)}<p><b>Consent:</b> rolhouder ${esc(r.houder||'—')} ${c.houder==='consent'?'ja':'nog niet'}, delegator ${esc(r.delegator||'—')} ${c.delegator==='consent'?'ja':'nog niet'}</p>
  <h3>Verslag van de review</h3><p class="small mut">Deelnemers: ${esc(order(r).join(', '))}${r.leider==='facilitator'&&r.facilitator?' · facilitator '+esc(r.facilitator):''}</p>
  <p><b>Roldefinitie bij de review:</b> ${esc(rol.doel||'—')}${rol.verantwoordelijkheden?' · '+esc(rol.verantwoordelijkheden):''}</p>
  ${r.aanpak?`<p><b>Aanpak van de rolhouder:</b> ${esc(r.aanpak)}</p>`:''}
  <p><b>Waardering</b></p>${list(r.waardering||[])}<p><b>Verbeterpunten</b></p>${list(r.verbeter||[])}`;
}

S3.addView({key:'review',label:'Rolreview',hidden:true,tab:'rollen',order:51,render:vReview});

/* ---------- live knoppen ---------- */
function live(){
  if(S.view!=='review')return;const r=cur();if(!r)return;const stap=r.stap||0;
  const nb=document.getElementById('rvNext');if(nb){const why=blocked(r,stap+1);nb.disabled=!!why;const w=document.getElementById('rvWhy');if(w)w.textContent=why}
  const fb=document.getElementById('rvFinish');if(fb)fb.disabled=!!blocked(r,6);
  document.querySelectorAll('.rv-steps button[data-i]').forEach(b=>{const i=+b.dataset.i;if(i>stap){const why=blocked(r,i);b.disabled=!!why;if(why)b.title=why;else b.removeAttribute('title')}});
}
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset?.rvd){U.draft[t.dataset.rvd]=t.value;const m=t.dataset.rvd.match(/^t-(\w+)-(\d+)$/);if(m){const b=document.querySelector(`[data-act="rvAdd"][data-k="${m[1]}"][data-i="${m[2]}"]`);if(b)b.disabled=!t.value.trim()}return}
  const bnd=t.closest?.('[data-b]');if(!bnd)return;const [col,id,p]=bnd.dataset.b.split('|');if(col!==COL)return;
  const r=S[COL]?.[id];if(r&&p.startsWith('plan.')&&(r.consent?.houder||r.consent?.delegator)){r.consent={};S3.data.put(COL,id,r);flash('Het plan is gewijzigd: vraag opnieuw om consent')}
  live();
});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset?.rvd)U.draft[t.dataset.rvd]=t.value});

/* ---------- acties ---------- */
function startFor(rolId){
  const rol=S.rollen?.[rolId];
  const o=lopend(rolId);
  if(o){S.reviewRol=rolId;S.reviewId=o.id;return go()}
  if(!rol){flash('Deze rol bestaat niet meer');return}
  const id=uid();const k=S3.data.cur();
  const prev=reviewsOf(rolId).find(r=>r.status==='afgerond');
  save(id,{rol:rolId,kring:S.kring,houder:rol.houder||'',delegator:prev?.delegator||k.naam||'',leider:'houder',facilitator:'',deelnemers:[],
    rolSnap:{naam:rol.naam||'',doel:rol.doel||'',verantwoordelijkheden:rol.verantwoordelijkheden||'',randvoorwaarden:rol.randvoorwaarden||''},
    datum:today(),stap:0,waardering:[],verbeter:[],plan:{acties:[],strategie:'',roldefinitie:'',criteria:'',reviewDatum:''},consent:{},status:'bezig',gemaakt:today()});
  S.reviewRol=rolId;S.reviewId=id;U.draft={};
  return go();
}
function go(){if(location.hash==='#review')return;location.hash='review';return false}
S3.on('rvStart',b=>startFor(b.dataset.id));
S3.on('rvOpen',b=>{const r=S[COL]?.[b.dataset.id];if(!r)return;S.reviewRol=r.rol;S.reviewId=b.dataset.id;return go()});
S3.on('rvList',(b,e)=>{e.preventDefault();S.reviewId=null});
S3.on('rvStap',b=>{
  const r=cur();if(!r)return false;const i=+b.dataset.i;if(i<0||i>6)return false;
  const cs=r.stap||0;if(i>cs){const why=blocked(r,i);if(why){flash(why);return false}}
  r.stap=i;
  if(i===4){r.plan=r.plan||{};r.plan.acties=r.plan.acties||[];if(!r.plan.acties.length)r.plan.acties.push({tekst:'',wie:r.houder||'',wanneer:'',steun:''});if(!r.plan.reviewDatum)r.plan.reviewDatum=plusMonths(6)}
  save(S.reviewId,r);
  setTimeout(()=>{const el=document.querySelector(`.rv-steps [data-i="${i}"]`);el?.focus({preventScroll:true});const c=document.getElementById('rvCard');if(c&&c.getBoundingClientRect().top<0)c.scrollIntoView({block:'start'})},0);
});
S3.on('rvLid',b=>{const r=cur();if(!r)return false;const n=b.dataset.v;r.deelnemers=r.deelnemers||[];const i=r.deelnemers.indexOf(n);if(i>=0)r.deelnemers.splice(i,1);else r.deelnemers.push(n);save(S.reviewId,r)});
S3.onSubmit('rvExtF',()=>{const r=cur();const inp=document.getElementById('rvExt');const n=inp?.value.trim();if(!r||!n)return;r.deelnemers=r.deelnemers||[];if(!r.deelnemers.includes(n))r.deelnemers.push(n);save(S.reviewId,r);S3.render(true);document.getElementById('rvExt')?.focus();flash(n+' uitgenodigd')});
S3.on('rvAdd',b=>{
  const r=cur();if(!r)return false;const kind=b.dataset.k,i=+b.dataset.i,key=kind+'-'+i;
  const t=String(U.draft['t-'+key]||document.getElementById('rv-t-'+key)?.value||'').trim();
  if(!t){flash('Schrijf eerst iets op');return false}
  const aspect=document.getElementById('rv-a-'+key)?.value||U.draft['a-'+key]||'waarde';
  r[kind]=r[kind]||[];r[kind].push({wie:order(r)[i],aspect,tekst:t});
  U.draft['t-'+key]='';save(S.reviewId,r);
  setTimeout(()=>document.getElementById('rv-t-'+key)?.focus({preventScroll:true}),0);
});
S3.on('rvDelItem',b=>{const r=cur();if(!r)return false;const kind=b.dataset.k,i=+b.dataset.i;const arr=r[kind]||[];const [x]=arr.splice(i,1);if(!x)return false;const rid=S.reviewId;save(rid,r);
  flash((kind==='verbeter'?'Verbeterpunt':'Waardering')+' verwijderd',()=>{const rr=S[COL]?.[rid];if(!rr)return;rr[kind]=rr[kind]||[];rr[kind].splice(i,0,x);save(rid,rr)})});
S3.on('rvSpan',b=>{
  const r=cur();if(!r)return false;const v=(r.verbeter||[])[+b.dataset.i];if(!v)return false;
  const did=uid();S3.data.put('drivers',did,{spanning:`Rolreview ${rolNaam(r)}: ${v.tekst}`,melder:v.wie||r.houder||'',status:'spanning',prio:'middel',gemaakt:today(),kring:r.kring||S.kring},true);
  v.spanning=did;save(S.reviewId,r);flash('Spanning toegevoegd aan de backlog van '+S3.data.kName(r.kring||S.kring));
});
S3.on('rvActAdd',()=>{const r=cur();if(!r)return false;r.plan=r.plan||{};r.plan.acties=r.plan.acties||[];r.plan.acties.push({tekst:'',wie:'',wanneer:'',steun:''});const n=r.plan.acties.length-1;save(S.reviewId,r);
  setTimeout(()=>document.querySelector(`[data-b="${COL}|${S.reviewId}|plan.acties.${n}.tekst"]`)?.focus(),0)});
S3.on('rvActDel',b=>{const r=cur();if(!r)return false;const i=+b.dataset.i;const [x]=(r.plan?.acties||[]).splice(i,1);if(!x)return false;const rid=S.reviewId;save(rid,r);
  flash('Actie verwijderd',()=>{const rr=S[COL]?.[rid];if(!rr)return;rr.plan.acties.splice(i,0,x);save(rid,rr)});
  setTimeout(()=>document.querySelector('[data-act="rvActAdd"]')?.focus({preventScroll:true}),0)});
S3.on('rvKeuze',b=>{const r=cur();if(!r)return false;const k=b.dataset.k,v=b.dataset.v;r.consent=r.consent||{};r.consent[k]=r.consent[k]===v?'':v;save(S.reviewId,r)});
S3.on('rvFinish',()=>{
  const r=cur();if(!r)return false;const why=blocked(r,6);if(why){flash(why);return false}
  r.status='afgerond';r.afgerond=today();r.stap=6;save(S.reviewId,r);
  flash('Rolreview vastgelegd. Volgende review op '+nl(r.plan.reviewDatum));
});
S3.on('rvDel',b=>{const id=b.dataset.id;const r=S[COL]?.[id];if(!r)return false;const copy=clone(r);S3.data.remove(COL,id);if(S.reviewId===id)S.reviewId=null;
  flash('Rolreview verwijderd',()=>{S3.data.put(COL,id,copy,true);S.reviewId=id})});

/* ---------- coach ---------- */
S3.on('rvCoach',b=>{coach(b.dataset.id);return false});
async function coach(id){
  const r=S[COL]?.[id];if(!r)return;const rol=S.rollen?.[r.rol]||r.rolSnap||{};
  const v=await S3.ask('rv-'+id,`Je bent een coach in Sociocratie 3.0 op een Nederlandse school. Maak van de verbeterpunten uit een rolreview een concept-ontwikkelplan: een paar concrete, kleine acties met wie, en welke ondersteuning (ook van de delegator). Houd het kort en in helder Nederlands.
Antwoord uitsluitend met JSON: {"acties":[{"tekst":"...","wie":"...","steun":"..."}],"strategie":"aanpassing in de aanpak, of leeg","roldefinitie":"voorstel voor de roldefinitie, of leeg","criteria":"waaraan merken we dat het werkt"}
Rol: ${JSON.stringify(rol.naam||'')}; doel ${JSON.stringify(rol.doel||'')}; rolhouder ${JSON.stringify(r.houder||'')}; delegator ${JSON.stringify(r.delegator||'')}.
Waardering: ${JSON.stringify((r.waardering||[]).map(x=>(ASPN[x.aspect]||'')+': '+x.tekst))}
Verbeterpunten: ${JSON.stringify((r.verbeter||[]).map(x=>(ASPN[x.aspect]||'')+': '+x.tekst))}`);
  if(v&&typeof v==='object'){const s=x=>typeof x==='string'?x.trim():'';
    U.ai[id]={acties:Array.isArray(v.acties)?v.acties.filter(a=>a&&s(a.tekst)).slice(0,8).map(a=>({tekst:s(a.tekst),wie:s(a.wie),steun:s(a.steun),wanneer:''})):[],strategie:s(v.strategie),roldefinitie:s(v.roldefinitie),criteria:s(v.criteria)}}
  S3.render(true);
}
S3.on('rvCoachTake',b=>{const id=b.dataset.id;const r=S[COL]?.[id],o=U.ai[id];if(!r||!o)return false;r.plan=r.plan||{};
  r.plan.acties=[...(r.plan.acties||[]).filter(a=>String(a.tekst||'').trim()),...o.acties];
  for(const f of ['strategie','roldefinitie','criteria'])if(o[f]&&!String(r.plan[f]||'').trim())r.plan[f]=o[f];
  if(r.consent?.houder||r.consent?.delegator)r.consent={};
  delete U.ai[id];save(id,r);flash('Concept overgenomen. Pas het samen aan.')});
S3.on('rvCoachDrop',b=>{delete U.ai[b.dataset.id]});
}
