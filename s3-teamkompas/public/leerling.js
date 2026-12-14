/* leerling: leerlingversie voor projectgroepen (Agile Learning). Eigen collecties lgroepen en lpunten. */
{
const S3=window.S3;
if(S3){
const S=S3.state,U=S3.util,esc=U.esc,D=S3.data;
S3.subscribe('lgroepen');
S3.subscribe('lpunten');

S.llOpen=null;S.llPunt=null;S.llStap={};S.llForm={naam:'',project:'',klas:'',docent:'',lid:'',leden:[]};S.llBeheer=null;S.llEdit=false;

const css=`
.ll-cards{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))}
.ll-card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px;display:grid;gap:8px;align-content:start}
.ll-card h3{font-size:19px;margin:0}
.ll-card .ll-due{border-left:3px solid var(--acc);background:var(--soft);padding:8px 10px;border-radius:0 8px 8px 0;font-size:14px}
.ll-chips{display:flex;flex-wrap:wrap;gap:6px}
.ll-beheer{border-top:1px solid var(--line);margin-top:4px;padding-top:4px}
.ll-beheer>summary{cursor:pointer;font-weight:500;min-height:44px;display:flex;align-items:center;gap:6px}
.ll-beheer>summary:focus-visible{outline:2px solid var(--acc);outline-offset:2px;border-radius:6px}
.ll-beheer ul{list-style:none;margin:4px 0 12px;padding:0;display:grid;gap:8px}
.ll-beheer li{display:grid;gap:6px;border:1px solid var(--line);border-radius:8px;padding:8px 10px;font-size:15px}
.ll-beheer li .row{gap:6px}
.ll-beheer li button.b{min-height:44px;font-size:14px;padding:6px 12px}
.ll-draft{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}
.ll-draft .chip{color:var(--ink);padding:5px 6px 5px 10px;display:inline-flex;align-items:center;gap:4px}
.ll-x{all:unset;cursor:pointer;min-width:32px;min-height:32px;display:inline-grid;place-items:center;border-radius:6px;color:var(--mut);font-size:18px}
.ll-x:hover{background:var(--soft);color:var(--ink)}
.ll-x:focus-visible{outline:2px solid var(--acc)}
.ll-addrow{display:flex;gap:8px;align-items:flex-end;margin-bottom:8px}
.ll-addrow label.f{flex:1;margin:0}
.ll-board{font-size:19px;line-height:1.5}
.ll-head{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;margin-bottom:14px}
.ll-head h2{font-size:clamp(24px,3.2vw,34px);line-height:1.15;margin:0}
.ll-head p{margin:0;flex-basis:100%}
.ll-board h3{font-size:clamp(21px,2.4vw,26px);margin:0 0 8px}
.ll-board button.b{font-size:17px;min-height:50px;padding:10px 18px}
.ll-board textarea,.ll-board input{font-size:18px}
.ll-board label.f>span{font-size:17px}
.ll-board label.f>em{font-size:15px}
.ll-uitleg{background:var(--soft);border-radius:10px;padding:10px 16px;margin:0 0 16px;font-size:17px;max-width:75ch}
.ll-uitleg b{font-weight:600}
.steps.ll-steps{grid-template-columns:repeat(4,minmax(0,1fr));margin:2px 0 18px}
.steps.ll-steps::before{left:12.5%;right:12.5%;top:19px}
.ll-steps button{font-size:15px}
.ll-steps button i{width:40px;height:40px;font-size:18px;font-weight:700}
.ll-punten{display:grid;gap:8px}
.ll-pt{all:unset;box-sizing:border-box;cursor:pointer;display:grid;gap:4px;width:100%;padding:10px 14px;border:1px solid var(--field);border-radius:10px;background:var(--card);min-height:44px}
.ll-pt.on{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)}
.ll-pt:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.ll-pt span.t{font-weight:500;font-size:16px}
.ll-votes{border:1px solid var(--line);border-radius:12px;background:var(--card);margin-bottom:12px}
.ll-vote{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,440px);gap:6px 14px;align-items:center;padding:6px 6px 6px 14px;border-top:1px solid var(--line)}
.ll-vote:first-child{border-top:0}
.ll-vote .ll-why{grid-column:1/-1;padding-right:8px}
.ll-vote .ll-why label.f{margin:0 0 6px}
.ll-naam{font-size:20px;font-weight:600;overflow-wrap:anywhere}
.ll-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.ll-seg button{font:inherit;font-size:17px;font-weight:600;min-height:46px;border-radius:10px;border:2px solid var(--field);background:transparent;color:var(--ink);cursor:pointer;padding:4px 6px}
.ll-seg button.on[data-v=ja]{background:var(--okbg);border-color:var(--okbg);color:var(--okfg)}
.ll-seg button.on[data-v=twijfel]{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.ll-seg button.on[data-v=nee]{background:var(--accbg);border-color:var(--accbg);color:var(--accfg)}
.ll-seg button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.ll-tally{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}
.ll-tally div{background:var(--soft);border-radius:10px;padding:4px 14px;font-size:16px;display:flex;align-items:baseline;gap:8px}
.ll-tally b{font-size:28px;line-height:1.2;font-weight:600;font-variant-numeric:tabular-nums}
.ll-tally .j b{color:var(--ok)}.ll-tally .n b{color:var(--accink)}
.ll-big{font-size:clamp(20px,2.2vw,26px);line-height:1.4;background:var(--soft);border-left:4px solid var(--acc);border-radius:0 10px 10px 0;padding:12px 18px;margin:0 0 14px;white-space:pre-wrap;overflow-wrap:anywhere}
.ll-big.ll-sm{font-size:clamp(19px,1.8vw,23px);padding:10px 16px}
.ll-ok{border-left-color:var(--ok)}
.ll-edit{background:var(--soft);border-radius:10px;padding:4px 14px;margin-top:18px;font-size:16px}
.ll-edit>summary{cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center}
.ll-beheer>summary::before,.ll-edit>summary::before{content:"";flex:none;width:0;height:0;border-style:solid;border-width:6px 0 6px 9px;border-color:transparent transparent transparent currentColor;margin-right:6px;transition:transform .15s}
.ll-beheer[open]>summary::before,.ll-edit[open]>summary::before{transform:rotate(90deg)}
.ll-edit>summary:focus-visible{outline:2px solid var(--acc);outline-offset:2px;border-radius:6px}
.ll-nav{display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;margin-top:18px;border-top:1px solid var(--line);padding-top:14px}
.ll-toets{grid-column:1/-1;border:2px solid var(--field);border-radius:10px;padding:10px 12px;margin:2px 8px 6px 0;display:grid;gap:8px}
.ll-toets>p{margin:0;font-size:16px}
.ll-tq-list{display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))}
.ll-tq{font:inherit;font-size:16px;text-align:left;min-height:48px;border-radius:10px;border:2px solid var(--field);background:transparent;color:var(--ink);cursor:pointer;padding:6px 10px;display:flex;align-items:center;gap:10px}
.ll-tq::before{content:"";flex:none;width:20px;height:20px;border:2px solid var(--field);border-radius:4px;box-sizing:border-box}
.ll-tq[aria-pressed=true]{border-color:var(--accbg)}
.ll-tq[aria-pressed=true]::before{background:var(--accbg);border-color:var(--accbg);box-shadow:inset 0 0 0 3px var(--card)}
.ll-tq:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.ll-uit{font-weight:600;margin:0}
.ll-uit.ll-bez{color:var(--accink)}
.ll-was{font-size:14px;color:var(--mut);margin-left:6px;font-weight:400}
.ll-feest{background:var(--okbg);color:var(--okfg);border-radius:14px;padding:22px 20px;text-align:center;margin:4px 0 14px;display:grid;gap:10px;justify-items:center}
.ll-feest h4{font-size:clamp(36px,6vw,64px);line-height:1.1;margin:0;font-weight:700;letter-spacing:-.01em}
.ll-feest p{margin:0;font-size:clamp(18px,2vw,22px);max-width:50ch}
.ll-feest button.b{background:var(--okfg);border-color:var(--okfg);color:var(--okbg)}
.ll-feest button.b:focus-visible{outline:3px solid var(--okfg);outline-offset:3px}
@media(prefers-reduced-motion:no-preference){.ll-feest h4{animation:ll-pop .5s ease-out}@keyframes ll-pop{0%{transform:scale(.7);opacity:0}70%{transform:scale(1.06)}100%{transform:scale(1);opacity:1}}}
.ll-tw{display:grid;gap:10px;margin:0 0 14px}
.ll-tw>div{border:1px solid var(--line);border-radius:10px;padding:10px 14px;background:var(--card)}
.ll-tw p{margin:0 0 6px}
.ll-tw label.f{margin:0}
.ll-bron{margin:16px 0 0;font-size:14px}
@media(max-width:600px){.ll-toets{margin-right:0}.ll-vote{grid-template-columns:minmax(0,1fr);padding:8px 10px}.ll-vote .ll-why{padding-right:0}}
@media(min-width:1100px){.ll-vote{grid-template-columns:minmax(70px,max-content) minmax(0,1fr) minmax(0,340px)}.ll-vote .ll-naam{grid-column:1;grid-row:1}.ll-vote .ll-seg{grid-column:3;grid-row:1}.ll-vote .ll-why{grid-column:2;grid-row:1;padding-right:0}
.ll-why label.f{display:flex;align-items:center;gap:8px}.ll-why label.f>span{margin:0;white-space:nowrap;font-size:15px;flex:none}.ll-why input{flex:1}.ll-why input{min-height:46px}}
@media(min-width:1600px){.ll-vote{grid-template-columns:minmax(70px,max-content) minmax(0,1fr) minmax(0,400px)}}
@media(max-width:600px){.ll-kring{display:none}}
@media(max-width:520px){.ll-board{font-size:17px}.ll-steps button.on span{top:46px}}
body.meet .ll-board{font-size:22px}
body.meet .ll-head h2{font-size:clamp(30px,3.4vw,44px)}
body.meet .ll-head p,body.meet .ll-kring,body.meet .ll-edit{display:none}
body.meet .ll-board h3{font-size:clamp(24px,2.4vw,32px)}
body.meet .ll-board .card{padding:22px 26px}
body.meet .ll-uitleg{font-size:19px;max-width:none;padding:8px 16px;margin-bottom:12px}
body.meet .ll-why label.f>span{font-size:18px}
body.meet .ll-big{font-size:clamp(24px,2.3vw,34px)}
body.meet .ll-big.ll-sm{font-size:clamp(22px,1.9vw,28px);padding:8px 16px;margin-bottom:10px}
body.meet .ll-board button.b{font-size:19px;min-height:56px}
body.meet .ll-board textarea,body.meet .ll-board input{font-size:20px}
body.meet .ll-board label.f>span{font-size:19px}
body.meet .ll-board label.f>em{font-size:17px}
body.meet .ll-pt span.t{font-size:19px}
body.meet #llNieuw{min-height:104px!important}
body.meet .ll-steps button{font-size:18px}
body.meet .steps.ll-steps{margin-bottom:14px}
body.meet .ll-head{margin-bottom:10px}
body.meet .ll-steps button i{width:48px;height:48px;font-size:22px}
body.meet .steps.ll-steps::before{top:23px}
body.meet .ll-naam{font-size:24px}
body.meet .ll-seg button{min-height:54px;font-size:20px}
body.meet .ll-tq{font-size:19px;min-height:54px}
body.meet .ll-toets>p{font-size:19px}
body.meet .ll-feest h4{font-size:clamp(56px,6vw,88px)}
body.meet .ll-feest p{font-size:clamp(22px,2vw,28px)}
body.meet .ll-tally{position:sticky;top:50px;z-index:3;background:var(--card);padding:6px 0}
body.meet .ll-tally div{font-size:19px}
body.meet .ll-tally b{font-size:32px}
@media(min-width:900px){body.meet .ll-board .g2{grid-template-columns:minmax(0,320px) minmax(0,1fr)}}
`;
const st=document.createElement('style');st.id='ll-style';st.textContent=css;document.head.appendChild(st);

const STAT={idee:'Idee',voorstel:'Voorstel',kiezen:'Kiezen',afspraak:'Afspraak',klaar:'Klaar'};
const TEL={idee:['idee','ideeën'],voorstel:['voorstel','voorstellen'],kiezen:['in de stemronde','in de stemronde'],afspraak:['afspraak','afspraken'],klaar:['klaar','klaar']};
const STAPPEN=[
  {k:'Wat speelt er',t:'Wat zit je dwars?',u:'Vertel wat je opvalt of wat je dwarszit in jullie project. Beschrijf wat er gebeurt, nog niet hoe je het oplost. Daarna: wat hebben jullie nodig om goed verder te kunnen?'},
  {k:'Voorstel',t:'Wat stellen we voor?',u:'Bedenk samen een voorstel. Het hoeft niet perfect te zijn: <b>goed genoeg voor nu en veilig genoeg om te proberen</b>. Schrijf op wat jullie gaan doen, wie het doet en tot wanneer.'},
  {k:'Kiezen',t:'Kun je ermee leven?',u:'Iedereen kiest om de beurt. <b>Ja</b>: ik kan ermee leven. <b>Twijfel</b>: ik heb een zorg, maar weet niet zeker of het misgaat. We schrijven het op en gaan door. <b>Nee</b>: ik denk dat dit misgaat of duidelijk beter kan. Leg uit waarom. Met drie vragen kijken jullie samen of het echt een Nee is. Zo ja, dan passen jullie het voorstel aan.'},
  {k:'Afspraak',t:'Onze afspraak',u:'Schrijf de afspraak op en spreek af wanneer jullie kijken of het werkt. Een afspraak is een proefje: werkt het niet, dan pas je hem aan.'}];
const plusDays=U.plusDays||(n=>{const d=new Date();d.setDate(d.getDate()+n);return U.ymd(d)});
const mv=(n,een,meer)=>n+' '+(n===1?een:meer);
const sel=(act,id)=>`[data-act="${act}"][data-id="${CSS.escape(id)}"]`;
const groepen=()=>Object.entries(S.lgroepen||{}).map(([id,g])=>({id,...g})).filter(g=>D.inKring(g)).sort((a,b)=>(a.naam||'').localeCompare(b.naam||''));
const punten=gid=>Object.entries(S.lpunten||{}).map(([id,p])=>({id,...p})).filter(p=>p.groep===gid).sort((a,b)=>((a.status==='klaar')-(b.status==='klaar'))||(a.gemaakt||'').localeCompare(b.gemaakt||''));
const due=p=>p.status==='afspraak'&&p.checkDatum&&p.checkDatum<=U.today();
const kort=(s,n)=>{s=String(s||'').trim();return s.length>n?s.slice(0,n-1)+'…':s};
const ptTitel=p=>kort(p.wat,80)||'Nieuw punt';
const stapVan=p=>S.llStap[p.id]??({idee:0,voorstel:1,kiezen:2,afspraak:3,klaar:3}[p.status]||0);
const savePt=(id,now=true)=>{const p=S.lpunten[id];if(p)D.put('lpunten',id,p,now)};
const saveG=id=>{const g=S.lgroepen[id];if(g)D.put('lgroepen',id,g,true)};
const TOETS=[['mis','Gaat er iets mis als we het zo doen?'],['risico','Is het een risico dat we niet willen nemen?'],['beter','Kan het duidelijk beter?']];
const isBezwaar=s=>!!s.toets&&TOETS.some(([k])=>s.toets[k]);
const leegStem=s=>{s.waarom='';delete s.toets;delete s.getoetst;delete s.vanNee;delete s.notitie};
const ronde=p=>p.ronde||1;
const twijfelsVan=p=>(p.status==='afspraak'||p.status==='klaar')&&Array.isArray(p.twijfels)?p.twijfels
  :(p.stemmen||[]).filter(s=>s.keuze==='twijfel').map(s=>({lid:s.lid,tekst:s.waarom||'',notitie:s.notitie||'',vanNee:!!s.vanNee}));
const syncStemmen=p=>{const g=S.lgroepen[p.groep]||{};const have=p.stemmen||[];p.stemmen=(g.leden||[]).map(l=>have.find(s=>s.lid===l)||{lid:l,keuze:'',waarom:''})};
/* waarom de afspraak nog niet vastgelegd kan worden (los van de tekst) */
const blokVan=p=>{const L=p.stemmen||[];
  if(!(p.voorstel||'').trim())return 'Er is nog geen voorstel.';
  if(!L.length||L.some(s=>!s.keuze))return 'Nog niet iedereen heeft gekozen bij stap 3.';
  if(L.some(s=>s.keuze==='nee'))return 'Er is nog een Nee. Pas eerst het voorstel aan en kies opnieuw.';
  return ''};

/* ---------- docentenoverzicht ---------- */
function vOverzicht(){
  const gs=groepen(),F=S.llForm;
  const form=`<form class="card" id="fLlGroep"><h2>Projectgroep maken</h2>
    <p class="small mut">Leerlingen oefenen in een eigen projectgroep met samen beslissen. Deze gegevens staan los van de docentenbacklog.</p>
    <label class="f" for="llNaam"><span>Naam van de groep</span><input id="llNaam" data-llf="naam" value="${esc(F.naam)}" autocomplete="off" placeholder="Bijvoorbeeld: De Bruggenbouwers"></label>
    <label class="f" for="llProject"><span>Project</span><input id="llProject" data-llf="project" value="${esc(F.project)}" autocomplete="off" placeholder="Bijvoorbeeld: Duurzaam schoolplein"></label>
    <div class="grid g2b" style="gap:0 12px"><label class="f" for="llKlas"><span>Klas</span><input id="llKlas" data-llf="klas" value="${esc(F.klas)}" autocomplete="off"></label>
    <label class="f" for="llDocent"><span>Docent</span><input id="llDocent" data-llf="docent" value="${esc(F.docent)}" list="leden" autocomplete="off"></label></div>
    <div class="ll-addrow"><label class="f" for="llLidIn"><span>Leerling toevoegen</span><input id="llLidIn" data-llf="lid" value="${esc(F.lid)}" autocomplete="off" placeholder="Naam, of meerdere met komma's"></label><button type="button" class="b o" data-act="llDraftAdd">Toevoegen</button></div>
    <div class="ll-draft" aria-label="Groepsleden">${F.leden.length?F.leden.map((l,i)=>`<span class="chip">${esc(l)}<button type="button" class="ll-x" data-act="llDraftDel" data-i="${i}" aria-label="${esc(l)} verwijderen">×</button></span>`).join(''):'<span class="small mut">Nog geen leden.</span>'}</div>
    <button class="b">Groep maken</button></form>`;
  const body=gs.length?`<div class="ll-cards">${gs.map(card).join('')}</div>`
    :`<div class="empty"><h3>Nog geen projectgroepen in ${esc(D.cur().naam||'deze kring')}</h3><p>Maak links een groep aan, of probeer het eerst met een voorbeeldgroep van vier leerlingen.</p><button class="b o" data-act="llSeed">Voorbeeldgroep laden</button></div>`;
  return `<div class="grid g2">${form}<section><div class="row sp" style="margin-bottom:12px"><h2 style="margin:0">Projectgroepen</h2><span class="small mut">${mv(gs.length,'groep','groepen')}</span></div>
    <p class="hint">Leerlingen doorlopen in vier eenvoudige stappen hoe je samen een besluit neemt: wat speelt er, wat stellen we voor, kun je ermee leven, en wat spreken we af. Open een groep om hem op het digibord te tonen. Verwijderen en doorzetten naar het docententeam doe je hier, onder "Beheer door de docent".</p>${body}</section></div>${U.ledenList()}`;
}
function card(g){
  const ps=punten(g.id);const c={};for(const p of ps)c[p.status||'idee']=(c[p.status||'idee']||0)+1;
  const dues=ps.filter(due),kn=D.cur().naam||'het docententeam';
  const beheer=`<details class="ll-beheer" data-llbeheer="${esc(g.id)}"${S.llBeheer===g.id?' open':''}><summary id="llBh-${esc(g.id)}">Beheer door de docent</summary>
    <p class="small mut">Raakt een punt iets wat de groep niet zelf kan regelen? Zet het door als spanning naar de backlog van ${esc(kn)}. Verwijderen kun je daarna nog even ongedaan maken.</p>
    ${ps.length?`<ul>${ps.map(p=>`<li><span>${esc(ptTitel(p))} <span class="chip">${STAT[p.status]||'Idee'}</span></span><div class="row">${p.doorgezet
      ?`<span class="chip ok">Bij docenten sinds ${U.nl(p.doorgezet.datum)}</span><a href="#backlog" id="llBl-${esc(p.id)}">Naar de backlog</a>`
      :`<button class="b o" data-act="llDoor" data-id="${esc(p.id)}">Doorzetten naar de backlog</button>`}<button class="b d" data-act="llDelPunt" data-id="${esc(p.id)}">Punt verwijderen</button></div></li>`).join('')}</ul>`:'<p class="small mut">Deze groep heeft nog geen punten.</p>'}
    <div class="row" style="justify-content:flex-end;margin-bottom:8px"><button class="b d" data-act="llDelGroep" data-id="${esc(g.id)}">Groep verwijderen${ps.length?' (met '+mv(ps.length,'punt','punten')+')':''}</button></div></details>`;
  return `<div class="ll-card"><div class="row sp"><h3>${esc(g.naam||'Naamloze groep')}</h3>${g.klas?`<span class="chip">${esc(g.klas)}</span>`:''}</div>
    ${g.project?`<span>${esc(g.project)}</span>`:''}
    <span class="small mut">${mv((g.leden||[]).length,'lid','leden')}${g.docent?' · docent '+esc(g.docent):''}</span>
    <div class="ll-chips">${ps.length?Object.keys(STAT).filter(k=>c[k]).map(k=>`<span class="chip${k==='afspraak'?' ok':''}">${c[k]} ${TEL[k][c[k]===1?0:1]}</span>`).join(''):'<span class="small mut">Nog geen punten</span>'}</div>
    ${dues.map(p=>`<div class="ll-due"><b>Toe aan check</b> (${U.nl(p.checkDatum)}): ${esc(kort(p.afspraak||p.voorstel,90))}</div>`).join('')}
    <button class="b o" data-act="llOpen" data-id="${esc(g.id)}">Open groep</button>${beheer}</div>`;
}

/* ---------- groepsweergave (digibord) ---------- */
function vGroep(g){
  const ps=punten(g.id);
  if(S.llPunt&&!ps.some(p=>p.id===S.llPunt))S.llPunt=null;
  if(!S.llPunt&&ps.length)S.llPunt=(ps.find(p=>p.status!=='klaar')||ps[0]).id;
  const cur=ps.find(p=>p.id===S.llPunt);
  const list=`<div class="card"><h3 style="font-size:19px">Onze punten</h3>
    ${ps.length?`<div class="ll-punten">${ps.map(p=>`<button class="ll-pt${p.id===S.llPunt?' on':''}" data-act="llPunt" data-id="${esc(p.id)}" aria-pressed="${p.id===S.llPunt}"><span class="t">${esc(ptTitel(p))}</span><span class="row"><span class="chip${p.status==='afspraak'?' ok':due(p)?' hot':''}">${STAT[p.status]||'Idee'}</span>${due(p)?'<span class="chip hot">Check</span>':''}${p.doorgezet?'<span class="chip">Bij docenten</span>':''}</span></button>`).join('')}</div>`:'<p class="mut">Nog geen punten. Begin hieronder.</p>'}
    <form id="fLlPunt" style="margin-top:16px"><label class="f" for="llNieuw"><span>Nieuw punt: wat valt je op?</span><textarea id="llNieuw" required style="min-height:70px" placeholder="Bijvoorbeeld: niet iedereen weet wat hij moet doen."></textarea></label><button class="b">Punt toevoegen</button></form>
    <details class="ll-edit"${S.llEdit?' open':''}><summary id="llEditSum">Groep bewerken</summary>
      <div style="margin-top:6px">${U.fld('Naam','lgroepen',g.id,'naam')}${U.fld('Project','lgroepen',g.id,'project')}
      <div class="grid g2b" style="gap:0 12px">${U.fld('Klas','lgroepen',g.id,'klas')}${U.fld('Docent','lgroepen',g.id,'docent','text','','list="leden" autocomplete="off"')}</div>
      <form id="fLlLid" class="ll-addrow"><label class="f" for="llGLid"><span>Leerling toevoegen</span><input id="llGLid" required autocomplete="off"></label><button class="b o">Toevoegen</button></form>
      <div class="ll-draft" aria-label="Groepsleden">${(g.leden||[]).map((l,i)=>`<span class="chip">${esc(l)}<button class="ll-x" data-act="llGLidDel" data-i="${i}" aria-label="${esc(l)} verwijderen">×</button></span>`).join('')||'<span class="small mut">Nog geen leden.</span>'}</div>
      <p class="small mut">Een groep of punt verwijderen doet de docent via Alle groepen.</p></div>
    </details></div>`;
  const main=cur?puntView(g,cur):`<div class="empty"><h3>Wat willen jullie samen beslissen?</h3><p>Voeg een punt toe: iets wat je opvalt of dwarszit in jullie project.</p></div>`;
  return `<div class="ll-board"><div class="ll-head"><button class="b o" data-act="llBack" id="llBack">Alle groepen</button><h2>${esc(g.naam||'Naamloze groep')}</h2><span class="small mut ll-kring" style="margin-left:auto">${esc(D.cur().naam||'')}</span>
    <p class="mut">${[g.project,g.klas,(g.leden||[]).join(', ')].filter(Boolean).map(esc).join(' · ')}</p></div>
    <div class="grid g2">${list}<section class="card">${main}</section></div><p class="small mut ll-bron">Gebaseerd op Sociocratie 3.0 (sociocracy30.org), CC BY-SA 4.0</p></div>${U.ledenList()}`;
}

function puntView(g,p){
  const stap=stapVan(p),id=esc(p.id);
  const steps=`<ol class="steps ll-steps" aria-label="Stappen" style="list-style:none;padding:0">${STAPPEN.map((s,i)=>`<li style="display:contents"><button class="${i===stap?'on':i<stap?'done':''}" data-act="llStap" data-id="${id}" data-i="${i}"${i===stap?' aria-current="step"':''}><i>${i+1}</i><span>${s.k}</span></button></li>`).join('')}</ol>`;
  const nav=`<div class="ll-nav"><button class="b o" data-act="llNav" data-id="${id}" data-k="terug" ${stap?'':'disabled'}>Terug</button>${stap<3?`<button class="b" data-act="llNav" data-id="${id}" data-k="verder">Verder: ${STAPPEN[stap+1].k.toLowerCase()}</button>`:''}</div>`;
  return `${steps}<h3>Stap ${stap+1}: ${STAPPEN[stap].t}</h3><div class="ll-uitleg">${STAPPEN[stap].u}</div>${stapBody(g,p,stap)}${nav}`;
}
function stapBody(g,p,stap){
  const id=p.id,f=U.fld;
  if(stap===0)return f('Wat valt je op? Wat zit je dwars?','lpunten',id,'wat','area','Wat gebeurt er? Zeg het zonder iemand de schuld te geven.','style="min-height:110px"')
    +f('Wat hebben we nodig?','lpunten',id,'nodig','area','Wat moet er zijn zodat het wel goed gaat? Nog geen oplossing.','style="min-height:90px"');
  if(stap===1){
    const nee=(p.stemmen||[]).filter(s=>s.keuze==='nee');
    const k='ll-'+id;
    return `${p.wat?`<div class="ll-big">${esc(p.wat)}${p.nodig?'\n<b>Nodig:</b> '+esc(p.nodig):''}</div>`:''}
      ${nee.length?`<div class="ai"><b>Dit moet beter volgens de groep:</b>${nee.map(s=>`<p style="margin:4px 0 0">${esc(s.lid)}: ${esc(s.waarom||'(nog geen uitleg)')}</p>`).join('')}</div>`:''}
      ${f('Ons voorstel','lpunten',id,'voorstel','area','Wat gaan we doen? Wie doet het? Tot wanneer?','style="min-height:130px"')}
      ${S3.ai?`<button class="b o" data-act="llAi" data-id="${esc(id)}" ${S.busy[k]?'disabled':''}>${S.busy[k]?'Coach denkt na…':'Help ons het voorstel duidelijker te maken'}</button>`:''}
      ${S.aiOut[k]?`<div class="ai"><p>${esc(S.aiOut[k].voorstel)}</p>${S.aiOut[k].tip?`<p class="small mut">${esc(S.aiOut[k].tip)}</p>`:''}<div class="row"><button class="b o" data-act="llAiTake" data-id="${esc(id)}">Deze tekst gebruiken</button><button class="b o" data-act="llAiDrop" data-id="${esc(id)}">Niet gebruiken</button></div></div>`:''}
      ${nee.length?`<div class="row" style="margin-top:14px"><button class="b a" data-act="llOpnieuw" data-id="${esc(id)}">Voorstel aangepast: opnieuw kiezen</button></div>`:''}`;
  }
  if(stap===2){
    if(!(p.voorstel||'').trim())return `<div class="empty" style="padding:20px"><p>Er is nog geen voorstel. Ga terug naar stap 2.</p></div>`;
    const L=p.stemmen||[];
    if(!L.length)return `<div class="ll-big">${esc(p.voorstel)}</div><div class="empty" style="padding:20px"><p>Deze groep heeft nog geen leden. Voeg ze toe bij Groep bewerken.</p></div>`;
    const n=v=>L.filter(s=>s.keuze===v).length,open=L.filter(s=>!s.keuze).length;
    return `<div class="ll-big ll-sm">${p.ronde>1?`<span class="small mut">Ronde ${p.ronde}</span>\n`:''}${esc(p.voorstel)}</div>
      <div class="ll-tally" aria-live="polite"><div class="j"><b>${n('ja')}</b>ja</div><div><b>${n('twijfel')}</b>twijfel</div><div class="n"><b>${n('nee')}</b>nee</div>${open?`<div><b>${open}</b>nog kiezen</div>`:''}</div>
      <div class="ll-votes">${L.map((s,i)=>`<div class="ll-vote"><span class="ll-naam">${esc(s.lid)}</span><div class="ll-seg" role="group" aria-label="Keuze van ${esc(s.lid)}">${[['ja','Ja'],['twijfel','Twijfel'],['nee','Nee']].map(([v,t])=>`<button data-act="llVote" data-id="${esc(id)}" data-i="${i}" data-v="${v}" class="${s.keuze===v?'on':''}" aria-pressed="${s.keuze===v}">${t}</button>`).join('')}</div>
        ${s.keuze==='nee'?`<div class="ll-why">${f('Waarom Nee?','lpunten',id,`stemmen.${i}.waarom`,'text','','placeholder="Wat gaat mis of kan echt beter?" autocomplete="off"')}</div>${toetsBlok(id,s,i)}`:s.keuze==='twijfel'?`<div class="ll-why">${f('Twijfel over:','lpunten',id,`stemmen.${i}.waarom`,'text','','placeholder="Mag leeg blijven" autocomplete="off"')}</div>`:''}</div>`).join('')}</div>
      ${open?`<p class="mut" style="margin:0">${open===1?'Nog één leerling moet':'Nog '+open+' leerlingen moeten'} kiezen.</p>`
        :n('nee')?`<div class="ai"><b>Er ${n('nee')===1?'is één Nee':'zijn '+n('nee')+' keer Nee'}.</b> Dat is nuttig: nu weten we wat beter moet.${L.some(s=>s.keuze==='nee'&&!isBezwaar(s))?' Kijk eerst samen bij elke Nee met de drie vragen of het echt een Nee is.':' Pas het voorstel samen aan en kies opnieuw.'}${L.some(s=>s.keuze==='nee'&&!(s.waarom||'').trim())?' Vergeet niet uit te leggen waarom.':''}</div><button class="b a" data-act="llAanpassen" data-id="${esc(id)}">Voorstel aanpassen</button>`
        :p.gevierd===ronde(p)?twijfelStap(p):`<div class="ll-feest" role="status"><h4>Afgesproken!</h4><p>Iedereen kan ermee leven. Goed gedaan, samen! Neem even de tijd om dat te vieren.</p><button class="b" data-act="llVier" data-id="${esc(id)}">Verder</button></div>`}`;
  }
  const tw=twijfelsVan(p);
  const twBlok=tw.length?`<div class="ai"><b>Twijfels om op te letten:</b>${tw.map(t=>`<p style="margin:4px 0 0">${esc(t.lid)}${t.tekst?': '+esc(t.tekst):''}${t.notitie?`<br><span class="small">Afgesproken: ${esc(t.notitie)}</span>`:''}</p>`).join('')}${p.status==='afspraak'?'<p class="small mut" style="margin:6px 0 0">Kijk bij de check of deze twijfels zijn uitgekomen.</p>':''}</div>`:'';
  if(p.status==='afspraak'||p.status==='klaar'){
    const hist=(p.checks||[]).map(c=>`<p class="small mut" style="margin:2px 0">${U.nl(c.datum)}: ${esc({houden:'Werkt, we houden het',aanpassen:'Aanpassen',stoppen:'Gestopt'}[c.uitkomst]||c.uitkomst)}${c.notitie?' · '+esc(c.notitie):''}</p>`).join('');
    if(p.status==='klaar')return `<div class="ll-big ll-ok">${esc(p.afspraak||p.voorstel||'')}</div><p><b>${p.resultaat==='gestopt'?'We zijn met deze afspraak gestopt.':'Deze afspraak werkt. We houden hem.'}</b></p>${hist}`;
    return `<div class="ll-big ll-ok">${esc(p.afspraak||'')}</div>
      <p>Check op <b>${U.nl(p.checkDatum)}</b>${due(p)?' <span class="chip hot">Nu doen</span>':''}</p>${twBlok}${hist}
      <div class="card" style="margin-top:14px"><h3 style="font-size:20px">Werkt het?</h3>
      ${f('Wat zagen we?','lpunten',p.id,'checkNotitie','area','Wat ging goed, wat niet?','style="min-height:70px"')}
      <div class="row"><button class="b" data-act="llCheck" data-id="${esc(p.id)}" data-v="houden">Ja, houden</button><button class="b o" data-act="llCheck" data-id="${esc(p.id)}" data-v="aanpassen">Aanpassen</button><button class="b o" data-act="llCheck" data-id="${esc(p.id)}" data-v="stoppen">Stoppen</button></div></div>`;
  }
  const blok=blokVan(p);
  return `${blok?`<div class="ai"><b>${blok}</b></div>`:''}${twBlok}
    ${f('Onze afspraak','lpunten',p.id,'afspraak','area','Zo doen we het vanaf nu.','style="min-height:120px"')}
    ${f('Wanneer kijken we of het werkt?','lpunten',p.id,'checkDatum','date','Standaard over twee weken.')}
    <button class="b a" data-act="llAfspraak" data-id="${esc(p.id)}"${blok?' data-blok="1"':''} ${blok||!(p.afspraak||'').trim()?'disabled':''}>Afspraak vastleggen</button>`;
}

function toetsBlok(id,s,i){
  const T=s.toets||{},bez=isBezwaar(s);
  return `<div class="ll-toets" role="group" aria-label="Toets de Nee van ${esc(s.lid)}"><p><b>Is het echt een Nee?</b> Kijk samen. Vink aan wat waar is.</p>
    <div class="ll-tq-list">${TOETS.map(([k,t])=>`<button class="ll-tq" data-act="llToets" data-id="${esc(id)}" data-i="${i}" data-k="${k}" aria-pressed="${!!T[k]}">${t}</button>`).join('')}</div>
    ${bez?`<p class="ll-uit ll-bez">Dan is het echt een Nee. Pas het voorstel samen aan.</p>`
      :`<div class="row"><span class="small mut">Niets waar? Dan is het geen Nee, maar een zorg.</span><button class="b o" data-act="llTwijfel" data-id="${esc(id)}" data-i="${i}">Dan is het een Twijfel</button></div>`}</div>`;
}
function twijfelStap(p){
  const id=p.id,L=p.stemmen||[],tw=L.map((s,i)=>[s,i]).filter(([s])=>s.keuze==='twijfel');
  return `<div class="ai"><b>Afgesproken!</b> Iedereen kan ermee leven.</div>
    <h3 style="font-size:20px;margin-top:14px">Zijn er twijfels die jullie nu willen bespreken?</h3>
    ${tw.length?`<p style="margin:0 0 10px">Praat er kort over. Wat doen jullie ermee? Je mag het ook leeg laten: de twijfels komen terug bij de check.</p>
    <div class="ll-tw">${tw.map(([s,i])=>`<div><p><b>${esc(s.lid)}</b>${s.vanNee?'<span class="ll-was">(was eerst Nee)</span>':''}: ${s.waarom?esc(s.waarom):'<span class="mut">geen uitleg</span>'}</p>${U.fld('Wat doen we ermee?','lpunten',id,`stemmen.${i}.notitie`,'text','','placeholder="Mag leeg blijven" autocomplete="off"')}</div>`).join('')}</div>`
    :'<p>Er zijn geen twijfels. Mooi!</p>'}
    <button class="b a" data-act="llStap" data-id="${esc(id)}" data-i="3" data-k="naar">Naar onze afspraak</button>`;
}

function vLeerlingen(){
  const g=S.llOpen&&S.lgroepen?.[S.llOpen];
  if(g&&D.inKring(g))return vGroep({id:S.llOpen,...g});
  S.llOpen=null;
  return vOverzicht();
}
S3.addView({key:'leerlingen',label:'Leerlingen',order:80,render:vLeerlingen});

/* ---------- invoer ---------- */
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset?.llf){S.llForm[t.dataset.llf]=t.value;return}
  const b=t.dataset?.b;if(!b||!b.startsWith('lpunten|'))return;
  const [,id,path]=b.split('|');const p=S.lpunten?.[id];if(!p)return;
  if(path==='voorstel'&&p.status==='idee'&&t.value.trim()){p.status='voorstel';D.put('lpunten',id,p)}
  if(path==='afspraak'){const k=document.querySelector(sel('llAfspraak',id));if(k&&!k.dataset.blok)k.disabled=!t.value.trim()}
});
/* open/dicht van uitklapblokken bewaren over renders heen */
document.addEventListener('toggle',e=>{
  const d=e.target;if(!d?.classList)return;
  if(d.classList.contains('ll-beheer')){const gid=d.dataset.llbeheer;if(d.open)S.llBeheer=gid;else if(S.llBeheer===gid)S.llBeheer=null}
  if(d.classList.contains('ll-edit'))S.llEdit=d.open;
},true);
const splitNames=s=>String(s||'').split(',').map(x=>x.trim()).filter(Boolean);
function draftAdd(){const F=S.llForm;const v=U.$('#llLidIn')?.value??F.lid;for(const n of splitNames(v))if(!F.leden.includes(n))F.leden.push(n);F.lid=''}
const focusSoon=q=>setTimeout(()=>{try{document.querySelector(q)?.focus()}catch(e){}},0);

S3.on('llDraftAdd',()=>{draftAdd();S3.render(true);focusSoon('#llLidIn');return false});
S3.on('llDraftDel',b=>{S.llForm.leden.splice(+b.dataset.i,1);S3.render(true);focusSoon('#llLidIn');return false});
S3.onSubmit('fLlGroep',()=>{
  if(document.activeElement?.id==='llLidIn'&&S.llForm.lid.trim()){draftAdd();S3.render(true);focusSoon('#llLidIn');return}
  draftAdd();const F=S.llForm;const naam=(U.$('#llNaam')?.value||F.naam).trim();if(!naam){U.flash('Geef de groep eerst een naam');S3.render(true);focusSoon('#llNaam');return}
  const id=U.uid();
  D.put('lgroepen',id,{naam,project:F.project.trim(),klas:F.klas.trim(),leden:[...F.leden],docent:F.docent.trim(),kring:S.kring,gemaakt:U.today()},true);
  S.llForm={naam:'',project:'',klas:'',docent:'',lid:'',leden:[]};S.llOpen=id;S.llPunt=null;S.llEdit=false;
  U.flash('Groep '+naam+' gemaakt');S3.render(true);window.scrollTo({top:0});focusSoon('#llNieuw');
});
S3.on('llOpen',b=>{S.llOpen=b.dataset.id;S.llPunt=null;S.llEdit=false;S3.render(true);const n=U.$('nav');window.scrollTo({top:n?n.offsetTop:0});focusSoon('#llBack');return false});
S3.on('llBack',()=>{const gid=S.llOpen;S.llOpen=null;S.llPunt=null;S3.render(true);if(gid)focusSoon(sel('llOpen',gid));return false});
S3.on('llPunt',b=>{S.llPunt=b.dataset.id});
S3.onSubmit('fLlPunt',()=>{
  const t=U.$('#llNieuw')?.value.trim();if(!t||!S.llOpen)return;const id=U.uid();
  D.put('lpunten',id,{groep:S.llOpen,wat:t,nodig:'',voorstel:'',stemmen:[],afspraak:'',checkDatum:'',status:'idee',gemaakt:U.today()},true);
  S.llPunt=id;S.llStap[id]=0;S3.render(true);U.flash('Punt toegevoegd');focusSoon(sel('llPunt',id));
});
S3.onSubmit('fLlLid',()=>{
  const g=S.lgroepen[S.llOpen];if(!g)return;const v=U.$('#llGLid')?.value;
  g.leden=g.leden||[];for(const n of splitNames(v))if(!g.leden.includes(n))g.leden.push(n);
  saveG(S.llOpen);S.llEdit=true;S3.render(true);focusSoon('#llGLid');
});
S3.on('llGLidDel',b=>{
  const gid=S.llOpen,g=S.lgroepen[gid];if(!g)return false;const i=+b.dataset.i,n=g.leden[i];if(n==null)return false;
  g.leden.splice(i,1);saveG(gid);S.llEdit=true;S3.render(true);focusSoon('#llGLid');
  U.flash(n+' verwijderd',()=>{const gg=S.lgroepen[gid];if(!gg)return;gg.leden=gg.leden||[];if(!gg.leden.includes(n))gg.leden.splice(Math.min(i,gg.leden.length),0,n);saveG(gid)});
  return false;
});
S3.on('llDelGroep',b=>{
  const id=b.dataset.id,g=S.lgroepen[id];if(!g)return false;
  const gc=U.clone(g),pc=punten(id).map(p=>[p.id,U.clone(S.lpunten[p.id])]);
  for(const [pid] of pc)D.remove('lpunten',pid);D.remove('lgroepen',id);
  if(S.llOpen===id){S.llOpen=null;S.llPunt=null}if(S.llBeheer===id)S.llBeheer=null;
  U.flash('Groep '+(gc.naam||'')+' verwijderd'+(pc.length?' (met '+mv(pc.length,'punt','punten')+')':''),()=>{D.put('lgroepen',id,gc,true);for(const [pid,p] of pc)D.put('lpunten',pid,p,true);S.llBeheer=id;focusSoon('#llBh-'+CSS.escape(id))});
});
S3.on('llDelPunt',b=>{
  const id=b.dataset.id,p=S.lpunten[id];if(!p)return false;const copy=U.clone(p),gid=p.groep;
  D.remove('lpunten',id);if(S.llPunt===id)S.llPunt=null;
  S3.render(true);focusSoon('#llBh-'+CSS.escape(gid));
  U.flash('Punt verwijderd',()=>D.put('lpunten',id,copy,true));
  return false;
});
function gaNaar(p,id,i){
  if(i<0||i>3)return false;
  if(i>=1&&p.status==='idee'&&(p.voorstel||'').trim())p.status='voorstel';
  if(i===2){syncStemmen(p);if((p.voorstel||'').trim()&&['idee','voorstel'].includes(p.status))p.status='kiezen'}
  if(i===3&&!['afspraak','klaar'].includes(p.status)){const a=(p.afspraak||'').trim();if(!a||a===(p.afspraakAuto||'').trim()){p.afspraak=p.voorstel||'';p.afspraakAuto=p.afspraak}if(!p.checkDatum)p.checkDatum=plusDays(14)}
  S.llStap[id]=i;savePt(id);return true;
}
const naarStap=(id,i)=>{const p=S.lpunten[id];if(!p||!gaNaar(p,id,i))return false;S3.render(true);document.querySelector('.ll-steps')?.scrollIntoView({block:'nearest'});return false};
S3.on('llStap',b=>naarStap(b.dataset.id,+b.dataset.i));
S3.on('llNav',b=>{const id=b.dataset.id,p=S.lpunten[id];if(!p)return false;const r=naarStap(id,stapVan(p)+(b.dataset.k==='verder'?1:-1));if(!document.querySelector(sel('llNav',id)+`[data-k="${b.dataset.k}"]:not(:disabled)`))focusSoon(sel('llStap',id)+'[aria-current]');return r});
S3.on('llVote',b=>{
  const id=b.dataset.id,p=S.lpunten[id];if(!p)return false;const s=p.stemmen?.[+b.dataset.i];if(!s)return false;
  const oud=s.keuze;s.keuze=s.keuze===b.dataset.v?'':b.dataset.v;
  if(s.keuze!==oud){if(s.keuze==='ja')s.waarom='';delete s.toets;delete s.getoetst;delete s.vanNee;delete s.notitie;delete p.gevierd}
  savePt(id);S3.render(true);
  if(s.keuze==='nee')focusSoon(`[data-b="lpunten|${CSS.escape(id)}|stemmen.${b.dataset.i}.waarom"]`);
  return false;
});
S3.on('llToets',b=>{
  const id=b.dataset.id,p=S.lpunten[id];if(!p)return false;const s=p.stemmen?.[+b.dataset.i];if(!s||s.keuze!=='nee')return false;
  const k=b.dataset.k;if(!TOETS.some(([x])=>x===k))return false;
  s.toets=s.toets||{};s.toets[k]=!s.toets[k];s.getoetst=isBezwaar(s)?'bezwaar':'';savePt(id);
});
S3.on('llTwijfel',b=>{
  const id=b.dataset.id,i=+b.dataset.i,p=S.lpunten[id];if(!p)return false;const s=p.stemmen?.[i];if(!s||s.keuze!=='nee'||isBezwaar(s))return false;
  s.keuze='twijfel';s.getoetst='twijfel';s.vanNee=true;delete s.toets;savePt(id);
  U.flash(s.lid+': geen Nee, maar een Twijfel. De reden is bewaard.');
  S3.render(true);focusSoon(sel('llVote',id)+`[data-i="${i}"][data-v="twijfel"]`);return false;
});
S3.on('llVier',b=>{
  const id=b.dataset.id,p=S.lpunten[id];if(!p||blokVan(p))return false;p.gevierd=ronde(p);savePt(id);S3.render(true);
  const t=(p.stemmen||[]).findIndex(s=>s.keuze==='twijfel');
  focusSoon(t>=0?`[data-b="lpunten|${CSS.escape(id)}|stemmen.${t}.notitie"]`:sel('llStap',id)+'[data-i="3"][data-k="naar"]');return false;
});
S3.on('llAanpassen',b=>{const id=b.dataset.id,p=S.lpunten[id];if(!p)return false;p.status='voorstel';gaNaar(p,id,1);S3.render(true);focusSoon(`[data-b="lpunten|${CSS.escape(id)}|voorstel"]`);return false});
S3.on('llOpnieuw',b=>{
  const id=b.dataset.id,p=S.lpunten[id];if(!p)return false;
  p.eerder=(p.eerder||[]).concat((p.stemmen||[]).filter(s=>s.keuze==='nee').map(s=>({lid:s.lid,waarom:s.waarom||'',ronde:p.ronde||1})));
  p.ronde=(p.ronde||1)+1;for(const s of p.stemmen||[]){s.keuze='';leegStem(s)}delete p.gevierd;
  p.status='kiezen';gaNaar(p,id,2);U.flash('Ronde '+p.ronde+': kies opnieuw');
  S3.render(true);focusSoon(sel('llVote',id)+'[data-i="0"][data-v="ja"]');return false;
});
S3.on('llAfspraak',b=>{
  const id=b.dataset.id,p=S.lpunten[id];if(!p)return false;
  const blok=blokVan(p);if(blok){U.flash(blok);return false}
  if(!(p.afspraak||'').trim()){U.flash('Schrijf eerst de afspraak op');focusSoon(`[data-b="lpunten|${CSS.escape(id)}|afspraak"]`);return false}
  if(!p.checkDatum)p.checkDatum=plusDays(14);
  p.twijfels=(p.stemmen||[]).filter(s=>s.keuze==='twijfel').map(s=>({lid:s.lid,tekst:(s.waarom||'').trim(),notitie:(s.notitie||'').trim(),vanNee:!!s.vanNee,ronde:ronde(p)}));
  p.status='afspraak';p.afspraakDatum=U.today();savePt(id);U.flash('Afspraak vastgelegd. Check op '+U.nl(p.checkDatum));
  S3.render(true);focusSoon(sel('llCheck',id)+'[data-v="houden"]');return false;
});
S3.on('llCheck',b=>{
  const id=b.dataset.id,p=S.lpunten[id],v=b.dataset.v;if(!p)return false;
  p.checks=p.checks||[];p.checks.push({datum:U.today(),uitkomst:v,notitie:p.checkNotitie||''});p.checkNotitie='';
  if(v==='houden'){p.status='klaar';p.resultaat='houden'}
  if(v==='stoppen'){p.status='klaar';p.resultaat='gestopt'}
  if(v==='aanpassen'){p.status='voorstel';p.voorstel=p.afspraak||p.voorstel;p.ronde=(p.ronde||1)+1;for(const s of p.stemmen||[]){s.keuze='';leegStem(s)}delete p.gevierd;p.checkDatum='';S.llStap[id]=1}
  savePt(id);U.flash(v==='aanpassen'?'Pas het voorstel aan en kies opnieuw':'Check vastgelegd');
});
S3.on('llDoor',b=>{
  const id=b.dataset.id,p=S.lpunten[id];if(!p||p.doorgezet)return false;const g=S.lgroepen[p.groep]||{};
  if(!(p.wat||'').trim()){U.flash('Dit punt heeft nog geen beschrijving. Vul eerst stap 1 in.');return false}
  const spanning=[(p.wat||'').trim(),p.nodig?'Wat de groep nodig heeft: '+p.nodig.trim():'',p.voorstel?'Voorstel van de groep: '+p.voorstel.trim():''].filter(Boolean).join('\n');
  const did=U.uid(),kn=D.cur().naam||'het team';
  D.put('drivers',did,{spanning,melder:'Projectgroep '+(g.naam||''),status:'spanning',prio:'middel',gemaakt:U.today(),kring:S.kring},true);
  p.doorgezet={id:did,datum:U.today(),kring:S.kring};savePt(id);S.llBeheer=p.groep;
  S3.render(true);focusSoon('#llBl-'+CSS.escape(id));
  U.flash('Doorgezet naar de backlog van '+kn,()=>{D.remove('drivers',did);const pp=S.lpunten[id];if(pp){delete pp.doorgezet;savePt(id)}focusSoon(sel('llDoor',id))});
  return false;
});
S3.on('llAi',b=>{coach(b.dataset.id);return false});
S3.on('llAiTake',b=>{const id=b.dataset.id,p=S.lpunten[id],k='ll-'+id;if(!p||!S.aiOut[k])return false;p.voorstel=S.aiOut[k].voorstel;if(p.status==='idee')p.status='voorstel';delete S.aiOut[k];savePt(id)});
S3.on('llAiDrop',b=>{delete S.aiOut['ll-'+b.dataset.id]});
async function coach(id){
  const p=S.lpunten[id];if(!p||!S3.ai)return;const k='ll-'+id;
  const v=await S3.ask(k,`Je helpt een projectgroep van leerlingen (12 tot 16 jaar) op een Nederlandse middelbare school die oefent met samen beslissen (Sociocratie 3.0). Herschrijf hun voorstel in eenvoudige, korte zinnen die elke leerling begrijpt. Maak het concreet: wat gaan we doen, wie doet het, en tot wanneer. Verander de bedoeling niet en voeg geen nieuwe ideeën toe. Max 60 woorden.
Antwoord uitsluitend met JSON: {"voorstel":"het herschreven voorstel","tip":"één korte tip voor de groep, max 20 woorden"}
Wat speelt er: ${JSON.stringify(p.wat||'')}
Wat hebben we nodig: ${JSON.stringify(p.nodig||'')}
Voorstel: ${JSON.stringify(p.voorstel||'')}`);
  if(v&&typeof v.voorstel==='string'&&v.voorstel.trim())S.aiOut[k]={voorstel:v.voorstel.trim(),tip:typeof v.tip==='string'?v.tip.trim():''};
  S3.render(true);
}
S3.on('llSeed',()=>{
  const gid=U.uid();
  D.put('lgroepen',gid,{naam:'De Bruggenbouwers',project:'Een groener schoolplein',klas:'2B',leden:['Sanne','Daan','Noor','Mo'],docent:'',kring:S.kring,gemaakt:U.today()},true);
  D.put('lpunten',U.uid(),{groep:gid,wat:'Niet iedereen weet wat hij deze week moet doen. Daardoor doen twee mensen hetzelfde en blijft ander werk liggen.',nodig:'Dat iedereen aan het begin van de les weet wie wat doet.',voorstel:'We maken een takenbord op het whiteboard. Elke maandag verdelen we de taken in vijf minuten. Noor houdt het bord bij tot de herfstvakantie.',stemmen:[],afspraak:'',checkDatum:'',status:'voorstel',gemaakt:U.today()},true);
  U.flash('Voorbeeldgroep geladen. Verwijder hem wanneer je wilt.');
});
}
}
