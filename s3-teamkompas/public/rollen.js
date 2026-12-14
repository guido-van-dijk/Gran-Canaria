/* rollen: rollen van de kring en rol kiezen via consent (S3-patroon Role Selection). Collecties 'rollen' en 'selecties', tab #rollen. */
{
const S3=window.S3;
const S=S3.state;
const {esc,uid,today,nl,fld,flash,plusMonths,plusDays,clone}=S3.util;
const str=v=>String(v??'').trim();
const U={open:null,sel:null,editNom:null,ai:{}};

S3.subscribe('rollen');
S3.subscribe('selecties');

/* ---------- stijl ---------- */
const css=`
.rl-alert{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between;background:var(--soft);border:1px solid var(--line);border-left:4px solid var(--acc);border-radius:0 12px 12px 0;padding:12px 16px;margin-bottom:18px}
.rl-alert p{margin:0}
.rl-alert ul{margin:6px 0 0;padding-left:18px}
.rl-head{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:baseline;justify-content:space-between;margin-bottom:12px}
.rl-head h2{margin:0}
.rl-tpl{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 14px}
.rl-tpl button.b{font-size:14px;padding:8px 12px}
.rl-sub{font-size:14px;font-weight:500;margin:14px 0 4px}
.rl-meta{font-size:14px;color:var(--mut);grid-column:1/-1}
.rl-hist{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:4px;font-size:14px}
.rl-hist li{border-left:3px solid var(--line);padding-left:8px}
.rl-hist li.rl-now{border-color:var(--ok)}
.steps.rl-steps{grid-template-columns:repeat(9,minmax(0,1fr))}
.steps.rl-steps::before{left:5.5%;right:5.5%}
.rl-sel{border-color:var(--acc);box-shadow:inset 0 3px 0 var(--acc)}
.rl-sel .rl-role{margin-bottom:16px}
.rl-row{border:1px solid var(--line);border-radius:10px;padding:12px;margin-bottom:10px;background:var(--card)}
.rl-row>.row{margin-bottom:8px}
.rl-row label.f{margin-bottom:8px}
.rl-row b{overflow-wrap:anywhere}
.rl-tally{list-style:none;margin:0 0 16px;padding:0;display:grid;gap:8px}
.rl-tally li{background:var(--soft);border-radius:10px;padding:10px 12px}
.rl-tally .rl-n{font-size:26px;font-weight:500;font-variant-numeric:tabular-nums;margin-right:8px}
.rl-tally p{margin:4px 0 0;font-size:14px;color:var(--mut);overflow-wrap:anywhere}
.rl-bar{display:block;height:6px;border-radius:3px;background:var(--acc);margin-top:6px}
.rl-cand{background:var(--soft);border-left:3px solid var(--ok);border-radius:0 8px 8px 0;padding:12px 14px;margin:0 0 14px}
.rl-cand p{margin:0 0 4px}
.rl-big{font-size:24px;font-weight:700;line-height:1.2;overflow-wrap:anywhere}
.rl-done{text-align:center;padding:28px 18px}
.rl-done .rl-big{font-size:30px;margin:8px 0}
.rl-foot{margin-top:28px;font-size:13px;color:var(--mut)}
.rl-tog[aria-pressed=true],button.b.o.rl-tog[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.rl-mask{color:var(--mut);font-style:italic}
body.meet .rl-sel{font-size:20px}
body.meet .rl-sel .hint,body.meet .rl-sel .stmt{font-size:20px}
body.meet .rl-row b{font-size:21px}
body.meet .rl-big{font-size:36px}
body.meet .rl-tally .rl-n{font-size:34px}
body.meet .rl-tally p{font-size:18px}
body.meet .steps.rl-steps button{font-size:15px}
@media(max-width:520px){.steps.rl-steps button i{width:28px;height:28px}.steps.rl-steps::before{top:13px}}
`;
const st=document.createElement('style');st.id='rl-css';st.textContent=css;document.head.append(st);

/* ---------- vaste gegevens ---------- */
const KRINGROL=[['','Geen kringrol'],['facilitator','Facilitator van de kring'],['notulist','Notulist van de kring'],['vertegenwoordiger','Vertegenwoordiger in de bovenliggende kring']];
const TPL={
  facilitator:{naam:'Facilitator',kringRol:'facilitator',doel:'De kring heeft overleggen die effectief en gelijkwaardig verlopen, zodat besluiten met consent worden genomen.',verantwoordelijkheden:'Het overleg voorbereiden en leiden.\nRondes en het consentproces bewaken.\nZorgen dat iedereen gehoord wordt.\nDe tijd bewaken.',randvoorwaarden:'Neemt zelf geen inhoudelijke besluiten namens de kring.'},
  notulist:{naam:'Notulist',kringRol:'notulist',doel:'Besluiten en afspraken van de kring zijn vastgelegd en voor iedereen terug te vinden.',verantwoordelijkheden:'Besluiten, evaluatiedata en zorgen noteren.\nHet logboek bijhouden.\nHet verslag binnen twee werkdagen delen.',randvoorwaarden:'Noteert wat besloten is, zonder eigen interpretatie.'},
  vertegenwoordiger:{naam:'Vertegenwoordiger',kringRol:'vertegenwoordiger',doel:'De belangen van deze kring worden meegenomen in de besluitvorming van de bovenliggende kring, en informatie stroomt in beide richtingen.',verantwoordelijkheden:'Deelnemen aan het besluitvormend overleg van de bovenliggende kring.\nAgendapunten inbrengen namens deze kring.\nMeedenken over voorstellen en zo nodig bezwaren inbrengen.\nTerugkoppelen aan deze kring.',randvoorwaarden:'Gekozen voor een beperkte termijn. Spreekt voor de kring, niet alleen voor zichzelf.'},
  mentor:{naam:'Mentor-coördinator',doel:'Mentoren in het leerjaar werken volgens dezelfde afspraken en weten waar ze terechtkunnen, zodat elke leerling goede begeleiding krijgt.',verantwoordelijkheden:'Mentoroverleg voorbereiden en leiden.\nAanspreekpunt zijn voor mentoren en zorgcoördinator.\nNieuwe mentoren inwerken.',randvoorwaarden:'Binnen de afspraken van het zorgplan. Twee uur per week taakuren.'},
  sectie:{naam:'Sectievoorzitter',doel:'De sectie maakt samen keuzes over het vak, zodat lessen, toetsen en materiaal op elkaar aansluiten.',verantwoordelijkheden:'Sectieoverleg plannen en leiden.\nPTA en toetsplanning bewaken.\nAanspreekpunt voor teamleider en andere secties.',randvoorwaarden:'Binnen het budget van de sectie en het schoolbrede toetsbeleid.'},
  klas:{naam:'Klassenvertegenwoordiger',doel:'De stem van de klas komt in de leerlingenraad, en de klas hoort wat daar besproken is.',verantwoordelijkheden:'Ideeën en spanningen uit de klas ophalen.\nDeelnemen aan de leerlingenraad.\nTerugkoppelen in de mentorles.',randvoorwaarden:'Een schooljaar. Spreekt namens de klas, niet alleen voor zichzelf.'},
  rooster:{naam:'Roostercontact',doel:'Roosterwijzigingen en wensen van het team komen op tijd en volledig bij de roostermaker.',verantwoordelijkheden:'Wensen van het team bundelen.\nWijzigingen doorgeven aan het team.\nAanspreekpunt voor de roostermaker.',randvoorwaarden:'Beslist niet zelf over het rooster.'}
};
const TPLKEYS=[['mentor','Mentor-coördinator'],['sectie','Sectievoorzitter'],['klas','Klassenvertegenwoordiger'],['rooster','Roostercontact']];
const KRKEYS=[['facilitator','Facilitator'],['notulist','Notulist'],['vertegenwoordiger','Vertegenwoordiger']];
const STAPPEN=[
  {t:'Rol',h:'Lees de rolbeschrijving voor: doel, verantwoordelijkheden en randvoorwaarden. Pas die samen aan als dat nodig is. Stuur de beschrijving bij voorkeur van tevoren rond. Spreek ook af welke kwaliteiten de rol vraagt. Laat niemand nu al zeggen wie hij wil.'},
  {t:'Nominaties',h:'Iedereen nomineert in stilte één persoon: een ander, zichzelf of niemand (passen). Op een briefje, of de facilitator typt het in. Zet "verbergen" aan zolang nog niet iedereen genomineerd heeft.'},
  {t:'Redenen',h:'Ronde: iedereen vertelt om de beurt wie hij genomineerd heeft en waarom. Noteer de reden kort. Nog geen discussie.'},
  {t:'Informatie',h:'Wie heeft informatie die helpt bij een goede keuze, of wil iets weten? Bijvoorbeeld over tijd, ervaring of andere taken.'},
  {t:'Wijzigen',h:'Ronde: wil iemand zijn nominatie wijzigen na wat er gezegd is? Laat de reden van elke wijziging horen.'},
  {t:'Voorstel',h:'De facilitator stelt een kandidaat voor op basis van de sterkte van de redenen, niet alleen het aantal stemmen. Je kunt ook de groep of de genomineerden vragen wie voorgesteld moet worden.'},
  {t:'Consent',h:'Vraag iedereen of er een bezwaar is tegen deze kandidaat in deze rol. Laat het liefst iedereen tegelijk een teken geven. Vraag de kandidaat als laatste.'},
  {t:'Bezwaren',h:'Begin met een bezwaar van de kandidaat zelf. Verwerk bezwaren door de rolbeschrijving aan te passen of door een andere kandidaat voor te stellen.'},
  {t:'Vastleggen',h:'Vraag de kandidaat nog één keer of hij de rol aanneemt. Leg de houder en de termijn vast. Vier het en bedank de nieuwe rolhouder.'}];

/* ---------- gegevens ---------- */
const inK=x=>S3.data.inKring(x);
const rollen=()=>Object.entries(S.rollen||{}).map(([id,r])=>({id,...r})).filter(inK).sort((a,b)=>String(a.naam||'').localeCompare(String(b.naam||''),'nl'));
const selOf=rid=>Object.entries(S.selecties||{}).map(([id,s])=>({id,...s})).find(s=>s.rol===rid&&s.status==='bezig');
const soon=()=>plusDays(30);
function due(r){if(!r.termijnTot)return '';if(r.termijnTot<today())return 'verlopen';if(r.termijnTot<=soon())return 'bijna';return ''}
const effNom=n=>n.nieuw||n.naam||'';
const kringRolName=k=>(KRINGROL.find(x=>x[0]===k)||['',''])[1];
function kringDocOf(id){return S3.data.getDoc('kringen',id||S3.data.HOOFD)||S3.data.curDoc()}

function tally(s){
  const m={};
  for(const n of s.noms||[]){const v=effNom(n);if(!v||v==='-')continue;
    (m[v]=m[v]||{naam:v,n:0,redenen:[]});m[v].n++;
    const rd=n.nieuw?n.nieuwReden:n.reden;if(str(rd))m[v].redenen.push({lid:n.lid,tekst:rd})}
  return Object.values(m).sort((a,b)=>b.n-a.n||a.naam.localeCompare(b.naam,'nl'));
}

function why(s,i){
  const r=S.rollen?.[s.rol]||{};
  const L=s.noms||[];
  if(i>=1){
    if(!str(r.naam))return 'Geef de rol eerst een naam.';
    if(!str(r.doel))return 'Beschrijf eerst het doel van de rol: waarom bestaat ze?';
    if((s.leden||[]).length<2)return 'Er zijn minstens twee deelnemers nodig. Voeg leden toe onder Kring.';
  }
  if(i>=2){const o=L.filter(n=>!n.naam).length;if(o)return `Nog ${o} van ${L.length} nominaties te noteren.`}
  if(i>=3){
    if(L.every(n=>n.naam==='-'))return 'Niemand is genomineerd. Bespreek de rolbeschrijving opnieuw of zoek een kandidaat buiten de kring.';
    const o=L.filter(n=>n.naam!=='-'&&!str(n.reden)).length;if(o)return `Nog ${o} ${o===1?'reden':'redenen'} te noteren.`;
  }
  if(i>=5){
    const o=L.filter(n=>n.nieuw&&!str(n.nieuwReden)).length;if(o)return `Noteer nog de reden van ${o===1?'één wijziging':o+' wijzigingen'}.`;
    if(L.every(n=>effNom(n)==='-'))return 'Na de wijzigingen is niemand meer genomineerd.';
  }
  if(i>=6&&!s.kandidaat)return 'Kies eerst een kandidaat om voor te stellen.';
  if(i>=7){const C=s.consent||[];const o=C.filter(c=>!c.keuze).length;if(!C.length)return 'Doe eerst de consentronde.';if(o)return `Nog ${o} van ${C.length} te horen in de consentronde.`}
  if(i>=8&&(s.consent||[]).some(c=>c.keuze==='bezwaar'))return 'Er staan nog bezwaren open. Verwerk ze eerst.';
  return '';
}
const nextOf=s=>{const k=s.stap||0;if(k===6)return (s.consent||[]).some(c=>c.keuze==='bezwaar')?7:8;return k+1};
const vastWhy=s=>why(s,8)||(!s.aanvaard?'Vraag eerst of de kandidaat de rol aanneemt.':!s.termijnTot?'Kies tot wanneer de termijn loopt.':s.termijnTot<=today()?'De termijn moet na vandaag eindigen.':'');

function buildConsent(s){
  const have=s.consent||[];
  const order=[...(s.leden||[]).filter(l=>l!==s.kandidaat),s.kandidaat];
  s.consent=order.map(l=>{const h=have.find(c=>c.lid===l);return h?{...h}:{lid:l,keuze:'',tekst:'',aanpassing:''}});
}
function newSel(rid){
  const L=[...(S3.data.cur().leden||[])];
  const id=uid();
  S3.data.put('selecties',id,{rol:rid,kring:S.kring,stap:0,ronde:1,verborgen:true,leden:L,criteria:'',noms:L.map(l=>({lid:l,naam:'',reden:'',nieuw:'',nieuwReden:''})),info:'',kandidaat:'',kandidaatReden:'',consent:[],eerder:[],termijnTot:plusMonths(12),aanvaard:false,status:'bezig',gemaakt:today()},true);
  return id;
}
function newRol(base){
  const id=uid();
  S3.data.put('rollen',id,{kring:S.kring,naam:'',doel:'',verantwoordelijkheden:'',randvoorwaarden:'',houder:'',vanaf:'',termijnTot:'',status:'open',kringRol:'',historie:[],gemaakt:today(),...base},true);
  return id;
}

/* ---------- overzicht ---------- */
const foot=`<p class="rl-foot">Gebaseerd op het S3-patroon Role Selection, sociocracy30.org, CC BY-SA 4.0.</p>`;
function vRollen(){
  const sid=U.sel;const s=sid&&S.selecties?.[sid];
  if(s&&inK(s)&&S.rollen?.[s.rol])return vSel(sid,s)+foot+S3.util.ledenList();
  const rs=rollen();
  const k=S3.data.cur();
  const dueList=rs.filter(r=>due(r));
  const alert=dueList.length?`<div class="rl-alert" role="status"><div><p><b>${dueList.length===1?'1 rol is':dueList.length+' rollen zijn'} verlopen of verloopt binnen 30 dagen.</b> Start op tijd een nieuwe selectie.</p><ul>${dueList.map(r=>`<li>${esc(r.naam||'Naamloze rol')}: ${due(r)==='verlopen'?'verlopen op':'loopt tot'} ${nl(r.termijnTot)}</li>`).join('')}</ul></div>${dueList.length===1?`<button class="b a" data-act="rlStart" data-id="${esc(dueList[0].id)}">Nieuwe selectie starten</button>`:''}</div>`:'';
  const form=`<div class="card"><h2>Rol toevoegen</h2><p class="small mut">Een rol is een afgebakend stuk verantwoordelijkheid dat de kring aan één persoon toevertrouwt, voor een beperkte termijn. De rolhouder kies je samen, via consent.</p>
    <form id="rlNew" class="row" style="align-items:flex-end;margin-bottom:6px"><label class="f" for="rlNaam" style="flex:1 1 180px;margin:0"><span>Naam van de rol</span><input id="rlNaam" autocomplete="off" required placeholder="Bijvoorbeeld: ICT-contact"></label><button class="b">Toevoegen</button></form>
    <p class="rl-sub">Snelkeuze: schoolrollen</p><div class="rl-tpl">${TPLKEYS.map(([key,t])=>`<button type="button" class="b o" data-act="rlTpl" data-k="${key}">${t}</button>`).join('')}</div>
    <p class="rl-sub">Snelkeuze: rollen van de kring</p><div class="rl-tpl">${KRKEYS.map(([key,t])=>`<button type="button" class="b o" data-act="rlTpl" data-k="${key}">${t}</button>`).join('')}</div>
    <p class="small mut">Een kringrol werkt na de selectie ook de kringinstellingen bij${k.vertegenwoordiger||k.facilitator?'':', zoals de facilitator en de vertegenwoordiger'}.</p></div>`;
  const list=rs.length?`<div class="list">${rs.map(item).join('')}</div>`
    :`<div class="empty"><h3>Nog geen rollen in ${esc(k.naam||'deze kring')}</h3><p>Leg vast welke rollen de kring heeft en kies de rolhouders samen. Begin met een snelkeuze of bekijk eerst een voorbeeld.</p><button class="b o" data-act="rlSeed">Voorbeeldrol laden</button></div>`;
  return `${alert}<div class="grid g2">${form}<section><div class="rl-head"><h2>Rollen van ${esc(k.naam||'deze kring')}</h2><span class="small mut">${rs.length} ${rs.length===1?'rol':'rollen'}</span></div>${list}${foot}</section></div>${S3.util.ledenList()}`;
}
function item(r){
  const open=U.open===r.id;const d=due(r);const s=selOf(r.id);
  const chips=[r.kringRol?`<span class="chip">Kringrol</span>`:'',s?`<span class="chip hot">Selectie bezig</span>`:'',
    d==='verlopen'?`<span class="chip hot">Verlopen ${nl(r.termijnTot)}</span>`:d==='bijna'?`<span class="chip hot">Tot ${nl(r.termijnTot)}</span>`:'',
    r.houder?`<span class="chip ok">Bezet</span>`:`<span class="chip">Open</span>`].join('');
  const meta=[r.houder?'houder '+esc(r.houder):'nog geen houder',r.termijnTot&&!d?'termijn tot '+nl(r.termijnTot):''].filter(Boolean).join(' · ');
  return `<article class="item${open?' open':''}" id="rl-${esc(r.id)}"><button class="head" data-act="rlOpen" data-id="${esc(r.id)}" aria-expanded="${open}"><span class="t">${esc(r.naam||'Naamloze rol')}</span><span class="row">${chips}</span><span class="rl-meta">${meta}</span></button>${open?detail(r):''}</article>`;
}
function detail(r){
  const id=r.id;const s=selOf(id);const d=due(r);const bk='rl-'+id;
  const hist=(r.historie||[]).slice().reverse();
  const aiOut=U.ai[id];
  const startBtn=s?`<button class="b a" data-act="rlResume" data-id="${esc(s.id)}">Selectie hervatten (stap ${(s.stap||0)+1})</button>`
    :`<button class="b a" data-act="rlStart" data-id="${esc(id)}">${d||r.houder?'Nieuwe selectie starten':'Rolhouder kiezen via consent'}</button>`;
  return `<div class="body">
    <div class="grid g2b"><div>${fld('Naam','rollen',id,'naam')}${fld('Kringrol','rollen',id,'kringRol','select',KRINGROL)}</div><div>${fld('Houder','rollen',id,'houder','text','Leeg als de rol open is.','list="leden" autocomplete="off"')}</div></div>
    ${fld('Doel','rollen',id,'doel','area','Waarom bestaat deze rol? Welke behoefte van de kring vervult ze?')}
    ${S3.ai?`<div class="row" style="margin:-4px 0 14px"><button class="b o" data-act="rlAi" data-id="${esc(id)}" ${S.busy[bk]?'disabled':''}>${S.busy[bk]?'Coach denkt na…':'Coach: help doel en taken formuleren'}</button></div>`:''}
    ${aiOut?`<div class="ai"><p><b>Doel:</b> ${esc(aiOut.doel)}</p><p><b>Verantwoordelijkheden:</b><br>${esc(aiOut.verantwoordelijkheden).replace(/\n/g,'<br>')}</p>${aiOut.randvoorwaarden?`<p><b>Randvoorwaarden:</b> ${esc(aiOut.randvoorwaarden)}</p>`:''}${aiOut.tip?`<p class="small mut">${esc(aiOut.tip)}</p>`:''}<div class="row"><button class="b o" data-act="rlAiTake" data-id="${esc(id)}">Overnemen</button><button class="b o" data-act="rlAiDrop" data-id="${esc(id)}">Weggooien</button></div><p class="small mut">Advies van de coach. De kring beslist.</p></div>`:''}
    <div class="grid g2b"><div>${fld('Verantwoordelijkheden','rollen',id,'verantwoordelijkheden','area','Wat doet de rolhouder? Eén taak per regel.')}</div><div>${fld('Randvoorwaarden','rollen',id,'randvoorwaarden','area','Grenzen: tijd, budget, waarover de rol niet beslist.')}</div></div>
    <div class="grid g2b">${fld('Houder sinds','rollen',id,'vanaf','date')}${fld('Termijn tot','rollen',id,'termijnTot','date')}</div>
    ${hist.length?`<p class="rl-sub">Historie</p><ul class="rl-hist">${hist.map(h=>`<li class="${h.houder===r.houder&&h.tot===r.termijnTot?'rl-now':''}">${esc(h.houder)}: ${nl(h.vanaf)} tot ${nl(h.tot)} <span class="mut">(${h.via==='selectie'?'gekozen via selectie':'handmatig'})</span></li>`).join('')}</ul>`:''}
    ${d?`<p class="small"><span class="chip hot">${d==='verlopen'?'Termijn verlopen':'Termijn loopt binnen 30 dagen af'}</span></p>`:''}
    ${S3.runHook('rolPanel',{id,...r})}
    <div class="row sp" style="margin-top:12px">${startBtn}<button class="b d" data-act="rlDel" data-id="${esc(id)}">Rol verwijderen</button></div>
  </div>`;
}

/* ---------- selectieproces ---------- */
function vSel(sid,s){
  const r=S.rollen[s.rol];const stap=s.stap||0;
  const steps=`<ol class="steps rl-steps" aria-label="Stappen van de rolselectie" style="list-style:none;padding:0">${STAPPEN.map((x,i)=>{const w=i>stap?why(s,i):'';return `<li style="display:contents"><button class="${i===stap?'on':i<stap?'done':''}" data-act="rlStap" data-i="${i}"${i===stap?' aria-current="step"':''}${w?` disabled title="${esc(w)}"`:''}><i>${i+1}</i><span>${x.t}</span></button></li>`}).join('')}</ol>`;
  if(s.status==='afgerond')return done(sid,s,r);
  const nx=nextOf(s);const nw=stap<8?why(s,nx):'';
  const few=(s.leden||[]).length<2?`<div class="ai"><b>Te weinig deelnemers.</b> Voor een selectie zijn minstens twee leden nodig; nu ${(s.leden||[]).length}. ${(S3.data.cur().leden||[]).length>=2?`<button class="b o" data-act="rlSync" data-id="${esc(sid)}">Leden van de kring ophalen</button>`:'Voeg leden toe onder <a href="#kring">Kring</a> en haal ze daarna op.'}</div>`:'';
  return `<div class="row sp" style="margin-bottom:12px"><button class="b o" data-act="rlBack">Terug naar rollen</button><button class="b d" data-act="rlStop" data-id="${esc(sid)}">Selectie stoppen</button></div>
  <div class="card rl-sel" id="rlCard"><div class="row sp"><h2 style="margin:0">Rol kiezen: ${esc(r.naam||'Naamloze rol')}</h2><span class="small mut">${(s.leden||[]).length} deelnemers${s.ronde>1?' · consentronde '+s.ronde:''}</span></div>
  ${steps}<h3>Stap ${stap+1}: ${STAPPEN[stap].t}</h3><p class="hint">${STAPPEN[stap].h}</p>${few}${body(sid,s,r,stap)}
  <div class="row sp" style="margin-top:18px;border-top:1px solid var(--line);padding-top:14px"><button class="b o" data-act="rlStap" data-i="${stap===8&&!(s.consent||[]).some(c=>c.keuze==='bezwaar')?6:stap-1}" ${stap?'':'disabled'}>Vorige stap</button>${stap<8?`<div class="row"><p class="why" id="rlWhy">${esc(nw)}</p><button class="b" id="rlNext" data-act="rlStap" data-i="${nx}" ${nw?'disabled':''}>Volgende: ${STAPPEN[nx].t}</button></div>`:''}</div></div>`;
}
const roleBox=r=>`<div class="stmt rl-role"><p><b>Doel:</b> ${esc(r.doel||'nog niet beschreven')}</p>${r.verantwoordelijkheden?`<p><b>Verantwoordelijkheden:</b><br>${esc(r.verantwoordelijkheden).replace(/\n/g,'<br>')}</p>`:''}${r.randvoorwaarden?`<p><b>Randvoorwaarden:</b> ${esc(r.randvoorwaarden)}</p>`:''}${r.kringRol?`<p><b>Kringrol:</b> ${esc(kringRolName(r.kringRol))}</p>`:''}</div>`;
function tallyHtml(s){
  const t=tally(s);const max=Math.max(1,...t.map(x=>x.n));
  const pass=(s.noms||[]).filter(n=>effNom(n)==='-').length;
  if(!t.length)return '<p class="mut">Nog geen nominaties.</p>';
  return `<ul class="rl-tally" aria-label="Nominaties per persoon">${t.map(x=>`<li><span class="rl-n">${x.n}</span><b>${esc(x.naam)}</b><span class="rl-bar" style="width:${Math.round(x.n/max*100)}%"></span>${x.redenen.map(rd=>`<p>${esc(rd.lid)}: ${esc(rd.tekst)}</p>`).join('')}</li>`).join('')}</ul>${pass?`<p class="small mut">${pass} ${pass===1?'persoon past':'personen passen'}.</p>`:''}`;
}
function nomOpts(s,lid,first){return [['',first],...(s.leden||[]).map(l=>[l,l===lid?l+' (zichzelf)':l]),['-','Niemand (passen)']]}
const nomTxt=v=>v==='-'?'niemand (past)':esc(v);
function body(sid,s,r,stap){
  const L=s.noms||[];
  if(stap===0)return `<div class="grid g2b"><div>${fld('Naam van de rol','rollen',s.rol,'naam')}${fld('Doel','rollen',s.rol,'doel','area','Waarom bestaat de rol?')}</div><div>${fld('Verantwoordelijkheden','rollen',s.rol,'verantwoordelijkheden','area')}${fld('Randvoorwaarden','rollen',s.rol,'randvoorwaarden','area')}</div></div>
    ${fld('Gewenste kwaliteiten (criteria)','selecties',sid,'criteria','area','Wat vraagt de rol van de houder? Bijvoorbeeld tijd, ervaring, vaardigheden.')}`;
  if(stap===1){
    const n=L.filter(x=>x.naam).length;
    const tog=`<div class="row sp" style="margin-bottom:12px"><span class="small mut">${n} van ${L.length} genomineerd</span><button class="b o rl-tog" data-act="rlHide" data-id="${esc(sid)}" aria-pressed="${!!s.verborgen}">${s.verborgen?'Verborgen tot iedereen genomineerd heeft':'Verberg tot iedereen genomineerd heeft'}</button></div>`;
    return tog+L.map((x,i)=>{
      const lid=esc(x.lid);
      if(s.verborgen&&U.editNom!==i)return `<div class="rl-row"><div class="row sp"><b>${lid}</b>${x.naam?`<span class="chip ok">Genomineerd</span>`:'<span class="chip">Nog niet</span>'}</div><p class="rl-mask small">${x.naam?'De nominatie is verborgen.':'Nog geen nominatie.'}</p><button class="b o" data-act="rlNomEdit" data-id="${esc(sid)}" data-i="${i}">${x.naam?'Wijzigen':'Nominatie invullen'}</button></div>`;
      return `<div class="rl-row"><b>${lid}</b>${fld('Nomineert','selecties',sid,`noms.${i}.naam`,'select',nomOpts(s,x.lid,'Kies…'))}${fld('Korte reden (mag ook later)','selecties',sid,`noms.${i}.reden`,'text','','autocomplete="off"')}${s.verborgen?`<button class="b" data-act="rlNomDone" data-id="${esc(sid)}" data-i="${i}">Klaar, verbergen</button>`:''}</div>`;
    }).join('');
  }
  if(stap===2)return L.map((x,i)=>`<div class="rl-row"><div class="row"><b>${esc(x.lid)}</b><span>nomineert <b>${nomTxt(x.naam)}</b></span></div>${x.naam==='-'?'':fld('Reden','selecties',sid,`noms.${i}.reden`,'area','','style="min-height:60px"')}</div>`).join('')+`<h3 style="margin-top:16px">Stand</h3>`+tallyHtml(s);
  if(stap===3)return tallyHtml(s)+fld('Gedeelde informatie en vragen','selecties',sid,'info','area','Noteer wat de groep helpt kiezen.','style="min-height:140px"');
  if(stap===4)return L.map((x,i)=>`<div class="rl-row"><div class="row"><b>${esc(x.lid)}</b><span>nomineerde <b>${nomTxt(x.naam)}</b></span></div>${fld('Wijziging','selecties',sid,`noms.${i}.nieuw`,'select',nomOpts(s,x.lid,'Geen wijziging'))}${x.nieuw?fld('Reden van de wijziging','selecties',sid,`noms.${i}.nieuwReden`,'text','','autocomplete="off"'):''}</div>`).join('')+`<h3 style="margin-top:16px">Stand na wijzigingen</h3>`+tallyHtml(s);
  if(stap===5){
    const t=tally(s);
    return `${tallyHtml(s)}${(s.eerder||[]).length?`<div class="ai"><b>Eerdere bezwaren:</b>${s.eerder.map(e=>`<br>${esc(e.lid)} over ${esc(e.kandidaat)}: ${esc(e.tekst||'(geen toelichting)')}`).join('')}</div>`:''}
    ${fld('Voorgestelde kandidaat','selecties',sid,'kandidaat','select',[['','Kies een kandidaat…'],...(s.leden||[]).map(l=>[l,l+(t.find(x=>x.naam===l)?' ('+t.find(x=>x.naam===l).n+' nominaties)':'')])])}
    ${fld('Waarom deze kandidaat?','selecties',sid,'kandidaatReden','area','Vat de sterkste redenen samen.','style="min-height:70px"')}`;
  }
  if(stap===6){
    const C=s.consent||[];const n=v=>C.filter(c=>c.keuze===v).length;const o=C.filter(c=>!c.keuze).length;
    return `<div class="rl-cand"><p class="small mut">Voorgestelde kandidaat</p><p class="rl-big">${esc(s.kandidaat)}</p>${s.kandidaatReden?`<p>${esc(s.kandidaatReden)}</p>`:''}</div>
    <div class="tally"><div><b>${n('consent')}</b>consent</div><div><b style="color:var(--accink)">${n('bezwaar')}</b>bezwaren</div><div><b>${o}</b>nog te horen</div></div>
    ${C.map((c,i)=>`<div class="rl-row"><div class="row sp"><b>${esc(c.lid)}${c.lid===s.kandidaat?' (kandidaat, als laatste)':''}</b><div class="seg" role="group" aria-label="Keuze van ${esc(c.lid)}">${[['consent','Geen bezwaar'],['bezwaar','Bezwaar']].map(([v,tx])=>`<button data-act="rlKeuze" data-id="${esc(sid)}" data-i="${i}" data-v="${v}" class="${c.keuze===v?'on':''}" aria-pressed="${c.keuze===v}">${tx}</button>`).join('')}</div></div>${c.keuze==='bezwaar'?fld('Het bezwaar','selecties',sid,`consent.${i}.tekst`,'area','','style="min-height:60px"'):''}</div>`).join('')}
    ${C.length&&!o?(n('bezwaar')?`<p><b>Er ${n('bezwaar')===1?'is 1 bezwaar':'zijn '+n('bezwaar')+' bezwaren'}.</b> Ga naar Bezwaren om ze te verwerken.</p>`:`<p><b>Geen bezwaren.</b> Ga door naar vastleggen.</p>`):''}`;
  }
  if(stap===7){
    const bz=(s.consent||[]).map((c,i)=>({...c,i})).filter(c=>c.keuze==='bezwaar').sort((a,b)=>(b.lid===s.kandidaat)-(a.lid===s.kandidaat));
    if(!bz.length)return `<p>Er zijn geen open bezwaren.</p><button class="b a" data-act="rlStap" data-i="8">Naar vastleggen</button>`;
    return `<div class="rl-cand"><p class="small mut">Kandidaat</p><p class="rl-big">${esc(s.kandidaat)}</p></div>`
      +bz.map(c=>`<div class="rl-row"><p><b>${esc(c.lid)}${c.lid===s.kandidaat?' (de kandidaat zelf)':''}:</b> ${esc(c.tekst||'(bezwaar zonder toelichting)')}</p>${fld('Hoe verwerken we dit?','selecties',sid,`consent.${c.i}.aanpassing`,'area','','style="min-height:60px"')}</div>`).join('')
      +`<p class="rl-sub">Rolbeschrijving aanpassen</p>${fld('Verantwoordelijkheden','rollen',s.rol,'verantwoordelijkheden','area')}${fld('Randvoorwaarden','rollen',s.rol,'randvoorwaarden','area')}
      <div class="row"><button class="b a" data-act="rlRonde" data-id="${esc(sid)}">Nieuwe consentronde, zelfde kandidaat</button><button class="b o" data-act="rlAnder" data-id="${esc(sid)}">Andere kandidaat voorstellen</button></div>`;
  }
  if(stap===8){
    const w=vastWhy(s);
    return `<div class="rl-cand"><p class="small mut">Nieuwe rolhouder</p><p class="rl-big">${esc(s.kandidaat)}</p><p>${esc(r.naam||'')}</p></div>
    <div class="row" style="margin-bottom:14px"><button class="b o rl-tog" data-act="rlAccept" data-id="${esc(sid)}" aria-pressed="${!!s.aanvaard}">${esc(s.kandidaat)} neemt de rol aan</button></div>
    <div class="grid g2b"><div><p class="rl-sub" style="margin-top:0">Vanaf</p><p>${nl(today())} (vandaag)</p></div>${fld('Termijn tot','selecties',sid,'termijnTot','date','Spreek een beperkte termijn af, bijvoorbeeld een schooljaar.')}</div>
    ${r.kringRol?`<p class="small mut">Dit is een kringrol: ${esc(s.kandidaat)} wordt ook ${esc(r.kringRol)} in de kringinstellingen.</p>`:''}
    <p class="why" id="rlVastWhy">${esc(w)}</p><button class="b a" id="rlVast" data-act="rlVast" data-id="${esc(sid)}" ${w?'disabled':''}>Rolhouder vastleggen</button>`;
  }
  return '';
}
function done(sid,s,r){
  return `<div class="row" style="margin-bottom:12px"><button class="b o" data-act="rlBack">Terug naar rollen</button></div><div class="card rl-sel"><div class="rl-done" role="status"><p class="mut">Rol gekozen via consent</p><p class="rl-big">${esc(s.kandidaat)}</p><p>is de nieuwe ${esc(r.naam||'rolhouder')} van ${esc(S3.data.kName(s.kring||S3.data.HOOFD))}, tot ${nl(s.termijnTot)}.</p><p>Vier het: bedank ${esc(s.kandidaat)} voor het aannemen van de rol, en iedereen voor de redenen.</p></div></div>`;
}

/* ---------- live knoppen ---------- */
function liveSel(sid){
  const s=S.selecties?.[sid];if(!s||U.sel!==sid||S.view!=='rollen')return;
  const stap=s.stap||0;
  const nb=document.getElementById('rlNext');
  if(nb){const w=why(s,+nb.dataset.i);nb.disabled=!!w;const p=document.getElementById('rlWhy');if(p)p.textContent=w}
  const vb=document.getElementById('rlVast');
  if(vb){const w=vastWhy(s);vb.disabled=!!w;const p=document.getElementById('rlVastWhy');if(p)p.textContent=w}
  document.querySelectorAll('.rl-steps button[data-i]').forEach(b=>{const i=+b.dataset.i;if(i>stap){const w=why(s,i);b.disabled=!!w;if(w)b.title=w;else b.removeAttribute('title')}});
}
document.addEventListener('input',e=>{
  const el=e.target.closest?.('[data-b]');if(!el)return;
  const [col,id,p]=el.dataset.b.split('|');
  if(col==='rollen'){
    const r=S.rollen?.[id];if(!r)return;
    if(p==='houder'){const st=str(r.houder)?'bezet':'open';if(r.status!==st){r.status=st;S3.data.put('rollen',id,r)}}
    if(U.sel)liveSel(U.sel);
  }
  if(col==='selecties'){
    const s=S.selecties?.[id];if(!s)return;
    if(p==='kandidaat'&&(s.consent||[]).length){s.consent=[];s.aanvaard=false;S3.data.put('selecties',id,s,true)}
    if(/^noms\.\d+\.nieuw$/.test(p)&&!el.value){const n=s.noms[+p.split('.')[1]];if(n)n.nieuwReden=''}
    liveSel(id);
  }
});

/* ---------- acties ---------- */
const saveSel=(id,s)=>S3.data.put('selecties',id,s,true);
S3.on('rlOpen',b=>{const id=b.dataset.id;U.open=U.open===id?null:id});
S3.on('rlTpl',b=>{
  const key=b.dataset.k,t=TPL[key];if(!t)return false;
  if(t.kringRol){const ex=rollen().find(r=>r.kringRol===t.kringRol);if(ex){U.open=ex.id;flash('Deze kring heeft al een rol '+t.naam.toLowerCase()+'. Die is nu geopend.');setTimeout(()=>document.getElementById('rl-'+ex.id)?.scrollIntoView({block:'start'}),0);return}}
  const id=newRol({...t});U.open=id;flash('Rol '+t.naam+' toegevoegd. Pas de beschrijving aan waar nodig.');
  setTimeout(()=>document.getElementById('rl-'+id)?.scrollIntoView({block:'start'}),0);
});
S3.onSubmit('rlNew',()=>{
  const inp=document.getElementById('rlNaam');const n=str(inp?.value);if(!n)return;
  const id=newRol({naam:n});U.open=id;S3.render(true);
  const f=document.getElementById('f-rollen-'+id+'-doel');if(f)f.focus();
  flash('Rol '+n+' toegevoegd. Beschrijf nu het doel.');
});
S3.on('rlSeed',()=>{const id=newRol({...TPL.mentor,termijnTot:S3.util.plusDays(20),houder:'',status:'open'});U.open=id;flash('Voorbeeldrol geladen. Verwijder hem wanneer je wilt.')});
S3.on('rlDel',b=>{
  const id=b.dataset.id;const copy=clone(S.rollen[id]);if(!copy)return;
  S3.data.remove('rollen',id);if(U.open===id)U.open=null;
  flash('Rol '+(copy.naam||'')+' verwijderd',()=>S3.data.put('rollen',id,copy,true));
  S3.util.$('#main')?.focus();
});
S3.on('rlStart',b=>{
  const rid=b.dataset.id;if(!S.rollen?.[rid])return false;
  const ex=selOf(rid);if(ex){U.sel=ex.id;U.editNom=null;window.scrollTo({top:0});return}
  if((S3.data.cur().leden||[]).length<2){flash('Voeg eerst minstens twee leden toe onder Kring');return false}
  U.sel=newSel(rid);U.editNom=null;window.scrollTo({top:0});
});
S3.on('rlResume',b=>{U.sel=b.dataset.id;U.editNom=null;window.scrollTo({top:0})});
S3.on('rlBack',()=>{const s=S.selecties?.[U.sel];if(s)U.open=s.rol;U.sel=null;U.editNom=null;setTimeout(()=>{const el=s&&document.querySelector(`[data-act="rlOpen"][data-id="${CSS.escape(s.rol)}"]`);if(el){el.focus();el.scrollIntoView({block:'start'})}},0)});
S3.on('rlStop',b=>{
  const id=b.dataset.id;const copy=clone(S.selecties[id]);
  S3.data.remove('selecties',id);U.sel=null;U.open=copy.rol;
  flash('Selectie gestopt',()=>{S3.data.put('selecties',id,copy,true);U.sel=id});
});
S3.on('rlSync',b=>{
  const id=b.dataset.id,s=S.selecties[id];const L=[...(S3.data.cur().leden||[])];
  s.leden=L;s.noms=L.map(l=>(s.noms||[]).find(n=>n.lid===l)||{lid:l,naam:'',reden:'',nieuw:'',nieuwReden:''});
  if(s.kandidaat&&!L.includes(s.kandidaat))s.kandidaat='';
  if((s.consent||[]).length)buildConsent(s);
  saveSel(id,s);
});
S3.on('rlStap',b=>{
  const s=S.selecties?.[U.sel];if(!s)return false;
  const i=+b.dataset.i;if(i<0||i>8)return false;
  const cs=s.stap||0;
  if(i>cs){const w=why(s,i);if(w){flash(w);return false}}
  if(i===7&&!(s.consent||[]).some(c=>c.keuze==='bezwaar')&&i>cs){s.stap=8}else s.stap=i;
  if(s.stap===5&&!s.kandidaat){const t=tally(s);if(t.length)s.kandidaat=t[0].naam}
  if(s.stap===6){const C=s.consent||[];if(!C.length||C[C.length-1].lid!==s.kandidaat||C.length!==(s.leden||[]).length)buildConsent(s)}
  U.editNom=null;saveSel(U.sel,s);
  const c=document.getElementById('rlCard');if(c&&c.getBoundingClientRect().top<0)window.scrollTo({top:c.offsetTop-60});
});
S3.on('rlHide',b=>{const s=S.selecties[b.dataset.id];s.verborgen=!s.verborgen;U.editNom=null;saveSel(b.dataset.id,s)});
S3.on('rlNomEdit',b=>{U.editNom=+b.dataset.i;setTimeout(()=>document.getElementById(`f-selecties-${b.dataset.id}-noms-${b.dataset.i}-naam`)?.focus(),0)});
S3.on('rlNomDone',b=>{U.editNom=null;setTimeout(()=>document.querySelector(`[data-act="rlNomEdit"][data-i="${b.dataset.i}"]`)?.focus(),0)});
S3.on('rlKeuze',b=>{const id=b.dataset.id,s=S.selecties[id];const c=s.consent[+b.dataset.i];if(!c)return false;c.keuze=c.keuze===b.dataset.v?'':b.dataset.v;if(c.keuze!=='bezwaar')c.tekst='';saveSel(id,s)});
const keepBezwaren=s=>{s.eerder=s.eerder||[];for(const c of s.consent||[])if(c.keuze==='bezwaar')s.eerder.push({lid:c.lid,kandidaat:s.kandidaat,tekst:c.tekst||'',aanpassing:c.aanpassing||'',ronde:s.ronde||1})};
S3.on('rlRonde',b=>{const id=b.dataset.id,s=S.selecties[id];keepBezwaren(s);s.ronde=(s.ronde||1)+1;for(const c of s.consent){c.keuze='';c.tekst='';c.aanpassing=''}s.stap=6;saveSel(id,s);flash('Ronde '+s.ronde+': vraag opnieuw of er bezwaren zijn')});
S3.on('rlAnder',b=>{const id=b.dataset.id,s=S.selecties[id];keepBezwaren(s);s.ronde=(s.ronde||1)+1;s.kandidaat='';s.kandidaatReden='';s.consent=[];s.aanvaard=false;s.stap=5;saveSel(id,s);flash('Stel een andere kandidaat voor')});
S3.on('rlAccept',b=>{const id=b.dataset.id,s=S.selecties[id];s.aanvaard=!s.aanvaard;saveSel(id,s)});
S3.on('rlVast',b=>{
  const id=b.dataset.id,s=S.selecties[id];const r=S.rollen[s.rol];
  const w=vastWhy(s);if(w){flash(w);return false}
  const t=today();
  r.historie=r.historie||[];
  if(str(r.houder)){
    const last=r.historie.slice().reverse().find(h=>h.houder===r.houder);
    if(last){if(!last.tot||last.tot>t)last.tot=t}
    else r.historie.push({houder:r.houder,vanaf:r.vanaf||'',tot:t,via:'handmatig'});
  }
  r.historie.push({houder:s.kandidaat,vanaf:t,tot:s.termijnTot,via:'selectie'});
  r.houder=s.kandidaat;r.vanaf=t;r.termijnTot=s.termijnTot;r.status='bezet';
  S3.data.put('rollen',s.rol,r,true);
  if(r.kringRol){const kid=r.kring||S3.data.HOOFD;const k=kringDocOf(kid);k[r.kringRol]=s.kandidaat;S3.data.put('kringen',kid,k,true)}
  s.status='afgerond';s.afgerond=t;saveSel(id,s);
  flash(s.kandidaat+' is gekozen als '+(r.naam||'rolhouder'));
});
S3.on('rlAiDrop',b=>{delete U.ai[b.dataset.id]});
S3.on('rlAiTake',b=>{
  const id=b.dataset.id,r=S.rollen[id],v=U.ai[id];if(!r||!v)return;
  const copy=clone(r);
  for(const f of ['doel','verantwoordelijkheden','randvoorwaarden'])if(str(v[f]))r[f]=str(v[f]);
  S3.data.put('rollen',id,r,true);delete U.ai[id];
  flash('Voorstel van de coach overgenomen',()=>S3.data.put('rollen',id,copy,true));
});
S3.on('rlAi',b=>{
  const id=b.dataset.id,r=S.rollen[id];if(!r||!S3.ai)return false;
  const k=S3.data.cur();
  (async()=>{
    const v=await S3.ask('rl-'+id,`Je bent een coach in Sociocratie 3.0 op een Nederlandse school. Help een rolbeschrijving te formuleren voor de rol hieronder in de kring ${JSON.stringify(k.naam||'')}. Het doel beschrijft de behoefte waarop de rol reageert (de driver), niet de taken. Verantwoordelijkheden: 3 tot 5 korte regels. Randvoorwaarden: grenzen van de rol. Helder, kort Nederlands.
Antwoord uitsluitend met JSON: {"doel":"...","verantwoordelijkheden":"regel 1\\nregel 2\\nregel 3","randvoorwaarden":"...","tip":"één zin tip voor de kring"}
Rol: ${JSON.stringify(r.naam||'')}
Huidig doel: ${JSON.stringify(r.doel||'')}
Huidige verantwoordelijkheden: ${JSON.stringify(r.verantwoordelijkheden||'')}`);
    if(v&&typeof v.doel==='string'){const resp=Array.isArray(v.verantwoordelijkheden)?v.verantwoordelijkheden.join('\n'):String(v.verantwoordelijkheden||'');U.ai[id]={doel:v.doel,verantwoordelijkheden:resp,randvoorwaarden:typeof v.randvoorwaarden==='string'?v.randvoorwaarden:'',tip:typeof v.tip==='string'?v.tip:''}}
    S3.render(true);
  })();
  return false;
});

/* ---------- kringinstellingen: verwijzing ---------- */
S3.hook('kringPanel',()=>`<p class="small"><a href="#rollen">Rollen van deze kring beheren en kiezen via consent</a></p>`);

S3.addView({key:'rollen',label:'Rollen',order:50,render:vRollen});
}
