/* S3 Teamkompas: kern. Stelt window.S3 beschikbaar voor modules (zie API.md). */
{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date());
const plusMonths=m=>{const d=new Date();d.setMonth(d.getMonth()+m);return ymd(d)};
const parse=s=>{const [y,m,d]=String(s||'').split('-').map(Number);return y&&m&&d?new Date(y,m-1,d):null};
const nl=s=>{const d=parse(s);return d?d.toLocaleDateString('nl-NL',{day:'numeric',month:'short',year:'numeric'}):'—'};
const clone=o=>JSON.parse(JSON.stringify(o));

const STAGES=[
  {k:'spanning',t:'Spanning',d:'gemeld, nog niet uitgewerkt'},
  {k:'driver',t:'Driver',d:'situatie en behoefte helder'},
  {k:'voorstel',t:'Voorstel',d:'voorstel in de maak'},
  {k:'consent',t:'Consent',d:'in de consentronde'},
  {k:'besluit',t:'Besluit',d:'genomen, evaluatie gepland'},
  {k:'klaar',t:'Afgerond',d:'geëvalueerd of gesloten'}];
const SORDER=Object.fromEntries(STAGES.map((s,i)=>[s.k,i]));
const STEPS=[
  {t:'Doel',h:'Consent op het doel: toets samen de driver en wat er nodig is. Doe dit liefst al vóór het overleg.'},
  {t:'Presenteren',h:'De indieners (of tuners) presenteren het voorstel: wat, wie is waarvoor verantwoordelijk, een evaluatiedatum en criteria. Stuur het liefst vooraf rond.'},
  {t:'Begrijpen',h:'Vragen om te begrijpen wát er staat ("Wat bedoel je met …?"). Geen waarom-vragen en nog geen meningen.'},
  {t:'Reactie',h:'Een korte ronde: wat denk en voel je bij dit voorstel? Luister zonder te reageren.'},
  {t:'Signaleren',h:'Iedereen geeft tegelijk aan: geen, zorg of mogelijk bezwaar. Twijfel je tussen zorg en bezwaar, kies dan mogelijk bezwaar. De argumenten komen in de volgende stap.'},
  {t:'Toetsen',h:'Neem één mogelijk bezwaar tegelijk en toets of het argument een bezwaar is. Zo niet, dan wordt het een zorg.'},
  {t:'Verwerken',h:'Verwerk het bezwaar met een aanpassing, check of er bezwaren zijn tegen de aanpassing, en signaleer daarna opnieuw.'},
  {t:'Vieren',h:'Er is een besluit. Sta daar even bij stil.'},
  {t:'Zorgen en vastleggen',h:'Zijn er zorgen die de moeite waard zijn om nu te horen? Leg het besluit vast, met de zorgen bij de evaluatiecriteria.'}];
const LAST=STEPS.length-1;
const PRIO={hoog:'Hoog',middel:'Middel',laag:'Laag'};
const {T,soorten,soortNaam}=window.S3TAAL;
const HOOFD='hoofd';

const S={drivers:{},domeinen:{},kringen:{},instellingen:{},team:{naam:'',leden:[],facilitator:'',notulist:''},kring:HOOFD,view:'backlog',filter:'',open:null,sel:null,openDom:null,openEval:null,aiOut:{},busy:{},armed:null,mode:'connecting',moveTo:{}};
let db=null,local=false,ai=null,pending=false,started=false;
const timers={},chains={},cols=['drivers','domeinen','kringen','instellingen'];
const LK='s3-teamkompas-v1',PK='s3-teamkompas-pref';
if(!window.S3DEMO)try{const p=JSON.parse(localStorage.getItem(PK)||'{}');if(p.kring)S.kring=p.kring;if(p.me)S.me=p.me;if(p.meet)S.meet=true}catch(e){}
if(window.S3DEMO)S.kring=window.S3DEMO.start;
function savePref(){if(window.S3DEMO)return;try{localStorage.setItem(PK,JSON.stringify({kring:S.kring,me:S.me||'',meet:!!S.meet}))}catch(e){}}

/* ---------- rol van de gebruiker ---------- */
/* Zelf gehost met accounts zet local.js window.S3USER. Zonder accounts (claude.ai, alleen deze browser, demo)
   geldt iedereen als beheerder: daar regelt het platform de toegang. De server is de echte bescherming. */
const rol=()=>window.S3USER?.rol||'beheerder';
const ADMIN_COLS=['instellingen'];
const canWrite=col=>rol()==='beheerder'||(rol()==='lid'&&!ADMIN_COLS.includes(col));
let roWarned=0;
function denied(col){
  if(Date.now()-roWarned>3000){roWarned=Date.now();flash(rol()==='lezer'?'Je kunt alleen lezen. Vraag de beheerder als je iets wilt wijzigen.':'Dit kan alleen een beheerder wijzigen.')}
  // zet het scherm terug op de echte stand
  if(db?.reload)db.reload(col);else setTimeout(()=>render(true),0);
}
/* standaardtermijnen uit Beheer, met een veilige terugval */
function termijn(k,def){const n=Math.round(Number(S.instellingen?.org?.[k]));return n>=1&&n<=60?n:def}
function flash(m,undo){const t=$('#toast');t.textContent=m;t.classList.toggle('act',!!undo);
  if(undo){const b=document.createElement('button');b.type='button';b.textContent='Ongedaan maken';b.onclick=()=>{try{undo()}catch(e){console.error(e)}t.classList.remove('on');render(true)};t.append(b)}
  t.classList.add('on');clearTimeout(flash.t);flash.t=setTimeout(()=>t.classList.remove('on'),undo?8000:2800)}
let statusBase='',inflight=0;
const setStatus=h=>{statusBase=h;showSave()};
function showSave(){const el=$('#status');if(!el)return;const busy=inflight>0||Object.keys(timers).length>0;el.innerHTML=statusBase+(db&&S.mode==='db'&&!window.S3DEMO?(busy?' · <span>Opslaan…</span>':' · <span>Alles opgeslagen</span>'):'')}
const normTeam=t=>({naam:t?.naam||'',leden:Array.isArray(t?.leden)?[...t.leden]:[],facilitator:t?.facilitator||'',notulist:t?.notulist||''});

/* ---------- opslag ---------- */
function saveLocal(){try{const o={team:S.team};for(const c of cols)o[c]=S[c];localStorage.setItem(LK,JSON.stringify(o))}catch(e){}}
function write(key,obj){inflight++;showSave();chains[key]=(chains[key]||Promise.resolve()).then(()=>db.doc(key).set(clone(obj))).catch(e=>flash('Opslaan mislukt: '+(e?.message||e))).finally(()=>{inflight--;showSave()})}
function put(col,id,obj,now){
  if(!canWrite(col)){denied(col);return}
  if(!S[col])S[col]={};
  if(!cols.includes(col))cols.push(col);
  S[col][id]=obj;
  if(local){saveLocal();return}
  if(!db)return;
  const key=col+'/'+id;
  clearTimeout(timers[key]);
  if(now){delete timers[key];write(key,obj);return}
  timers[key]=setTimeout(()=>{delete timers[key];write(key,obj)},600);showSave();
}
function remove(col,id){
  if(!canWrite(col)){denied(col);return}
  if(S[col])delete S[col][id];
  if(local){saveLocal();return}
  if(!db)return;
  const key=col+'/'+id;clearTimeout(timers[key]);delete timers[key];
  chains[key]=(chains[key]||Promise.resolve()).then(()=>db.doc(key).delete()).catch(e=>flash('Verwijderen mislukt: '+(e?.message||e)));
}
function apply(col,snap){
  const next={},cur=S[col]||{};
  for(const d of snap.docs){next[d.id]=timers[col+'/'+d.id]&&cur[d.id]?cur[d.id]:clone(d.data())}
  for(const k in cur)if(timers[col+'/'+k]&&!next[k])next[k]=cur[k];
  S[col]=next;
}
function subscribe(col){
  if(!S[col])S[col]={};
  if(!cols.includes(col))cols.push(col);
  if(db)db.collection(col).onSnapshot(snap=>{apply(col,snap);render()},e=>flash('Kan '+col+' niet laden'));
}

/* ---------- kringen ---------- */
// De eerste kring heet 'hoofd'. Bestaat hij nog niet als document, dan valt hij terug op het oude team/info.
const virtualHoofd=()=>({naam:S.team.naam||'Mijn team',soort:'team',ouder:'',leden:[...S.team.leden],facilitator:S.team.facilitator,notulist:S.team.notulist,vertegenwoordiger:'',gemaakt:''});
function kringOf(id){return S.kringen[id]||(id===HOOFD?virtualHoofd():null)}
function kringIds(){const ids=Object.keys(S.kringen);if(!ids.includes(HOOFD))ids.unshift(HOOFD);return ids}
function kringen(){return kringIds().map(id=>({id,...kringOf(id)})).sort((a,b)=>(a.id===HOOFD?-1:b.id===HOOFD?1:String(a.naam||'').localeCompare(String(b.naam||''))))}
function cur(){if(!kringOf(S.kring))S.kring=HOOFD;return kringOf(S.kring)}
function curDoc(){if(!S.kringen[S.kring])S.kringen[S.kring]=kringOf(S.kring)||virtualHoofd();return S.kringen[S.kring]}
const inKring=(x,k)=>(x.kring||HOOFD)===(k||S.kring);
const kName=id=>kringOf(id)?.naam||'Onbekende kring';
function setKring(id){S.kring=id;S.open=null;S.sel=null;S.openDom=null;S.filter='';savePref();render(true)}

/* ---------- hulpjes ---------- */
function getDoc(col,id){if(col==='kringen'&&!S.kringen[id]&&id===HOOFD)S.kringen[id]=virtualHoofd();return S[col]?.[id]}
const getPath=(o,p)=>p.split('.').reduce((x,k)=>x==null?undefined:x[k],o);
function setPath(o,p,v){const ks=p.split('.');let x=o;for(let i=0;i<ks.length-1;i++){if(x[ks[i]]==null)x[ks[i]]=/^\d+$/.test(ks[i+1])?[]:{};x=x[ks[i]]}x[ks[ks.length-1]]=v}
function fld(label,col,id,p,type,help,extra){
  const v=getPath(col==='kringen'?kringOf(id):S[col]?.[id],p)??'';
  const fid=('f-'+col+'-'+id+'-'+p).replace(/[^\w-]/g,'-');
  const b=`id="${fid}" data-b="${col}|${id}|${p}" ${extra||''}`;
  const ctl=type==='area'?`<textarea ${b}>${esc(v)}</textarea>`
    :type==='select'?`<select ${b}>${help.map(([k,t])=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(t)}</option>`).join('')}</select>`
    :`<input type="${type||'text'}" ${b} value="${esc(v)}">`;
  return `<label class="f" for="${fid}"><span>${label}</span>${help&&type!=='select'?`<em>${help}</em>`:''}${ctl}</label>`;
}
const ledenList=()=>`<datalist id="leden">${(cur().leden||[]).map(l=>`<option value="${esc(l)}">`).join('')}</datalist>`;
const title=d=>d.titel||(d.spanning||'').slice(0,70)||'Naamloze driver';
const stageOf=k=>STAGES[SORDER[k]??0];
const overdue=d=>d.status==='besluit'&&d.besluit?.evaluatie&&d.besluit.evaluatie<=today();
const o_lt=(a,b)=>(SORDER[a]??0)<(SORDER[b]??0);
const prioIdx=p=>['hoog','middel','laag'].indexOf(p||'middel');
const listDrivers=k=>Object.entries(S.drivers).map(([id,d])=>({id,...d})).filter(d=>k===null?true:inKring(d,k)).sort((a,b)=>(SORDER[a.status]??0)-(SORDER[b.status]??0)||prioIdx(a.prio)-prioIdx(b.prio)||String(a.gemaakt||'').localeCompare(String(b.gemaakt||'')));
const sorted=()=>listDrivers(S.kring);
function statement(d){
  if(!d.situatie&&!d.behoefte)return `<div class="stmt"><p class="mut">Nog geen driver geformuleerd. Vul de situatie en wat er nodig is in.</p></div>`;
  return `<div class="stmt"><p class="small mut">Driver${d.soort==='kans'?' (kans)':d.soort==='probleem'?' (probleem)':''}</p><p><b>Situatie:</b> ${esc(d.situatie||'…')}</p>${d.effect?`<p><b>Effect:</b> ${esc(d.effect)}</p>`:''}${d.impact?`<p><b>Waarom relevant:</b> ${esc(d.impact)}</p>`:''}<p class="small mut" style="margin-top:10px">Wat is nodig (requirement)</p><p>${esc(d.behoefte||'…')}</p>${d.uitkomst?`<p><b>Beoogde uitkomst:</b> ${esc(d.uitkomst)}</p>`:''}${d.voorwaarden?`<p><b>Voorwaarden:</b> ${esc(d.voorwaarden)}</p>`:''}${d.criteria?`<p><b>Acceptatiecriteria:</b> ${esc(d.criteria)}</p>`:''}${d.bezwaarTegen&&S.drivers[d.bezwaarTegen]?`<p class="small"><b>Bezwaar tegen besluit:</b> ${esc(title(S.drivers[d.bezwaarTegen]))}</p>`:''}</div>`;
}
const herkomst=d=>{const h=(d.herkomst||[]).slice(-1)[0];return h?`<span class="chip hot">Van ${esc(kName(h.van))}</span>`:''};

/* ---------- module-registratie ---------- */
const VIEWS=[];
const ACTS={},SUBMITS={},HOOKS={backlogActions:[],overlegEinde:[],besluitGenomen:[],kringPanel:[]};
function addView(v){const i=VIEWS.findIndex(x=>x.key===v.key);if(i>=0)VIEWS.splice(i,1);VIEWS.push({order:50,...v});VIEWS.sort((a,b)=>a.order-b.order);if(started)buildTabs()}
const on=(act,fn)=>{ACTS[act]=fn};
const onSubmit=(id,fn)=>{SUBMITS[id]=fn};
const hook=(name,fn)=>{(HOOKS[name]=HOOKS[name]||[]).push(fn)};
const runHook=(name,...a)=>(HOOKS[name]||[]).map(f=>{try{return f(...a)||''}catch(e){console.error(e);return ''}}).join('');

/* ---------- schaal ---------- */
function renderScale(){
  const c={};for(const s of STAGES)c[s.k]=0;
  const mine=Object.values(S.drivers).filter(d=>inKring(d));
  for(const d of mine)c[d.status||'spanning']=(c[d.status||'spanning']||0)+1;
  const sc=$('#scale');if(sc)sc.innerHTML=STAGES.map(s=>`<button class="st${S.filter===s.k?' on':''}${c[s.k]?'':' z'}" data-act="filter" data-k="${s.k}" aria-pressed="${S.filter===s.k}"><b>${c[s.k]}</b><i></i><span>${s.t}</span><small>${s.d}</small></button>`).join('');
  const od=mine.filter(overdue).length;
  const a=$('#alert');
  if(od){a.hidden=false;a.innerHTML=`<span class="dot"></span><span>${od===1?'1 besluit is':od+' besluiten zijn'} toe aan evaluatie · <a href="#besluiten">Naar het logboek</a></span>`}else a.hidden=true;
  const ks=kringen();
  $('#kr').innerHTML=`<label for="krSel">Kring</label><select id="krSel">${ks.map(k=>`<option value="${esc(k.id)}"${k.id===S.kring?' selected':''}>${esc(k.naam||'Naamloze kring')}</option>`).join('')}</select><a href="#organisatie">${ks.length} ${ks.length===1?'kring':'kringen'} in de organisatie</a>`;
}

/* ---------- views ---------- */
function vBacklog(){
  const all=sorted();
  const list=all.filter(d=>!S.filter||d.status===S.filter);
  const form=`<form class="card bl-form" id="fNew"><h2>Spanning melden</h2>
    <p class="small mut">Een spanning is alles wat je opvalt en waar ${esc(cur().naam||'het team')} iets mee zou moeten: een probleem, een kans, een irritatie.</p>
    <label class="f" for="nTxt"><span>Wat merk je op?</span><textarea id="nTxt" required placeholder="Bijvoorbeeld: ${esc(T('spanning'))}"></textarea></label>
    <label class="f" for="nWie"><span>Gemeld door</span><input id="nWie" list="leden" autocomplete="off" value="${esc(S.me||'')}"></label>
    <button class="b">Toevoegen aan backlog</button>
    ${S.justAdded&&S.drivers[S.justAdded]?`<div class="added" role="status"><p><b>Toegevoegd:</b> ${esc(title(S.drivers[S.justAdded]))}</p><div class="row"><button type="button" class="b o" data-act="open" data-id="${S.justAdded}">Nu uitwerken</button>${S.me?`<button type="button" class="b o" data-act="mine">Mijn meldingen</button>`:''}</div></div>`:''}</form>`;
  const shown=S.mine&&S.me?list.filter(d=>d.melder===S.me):list;
  let body;
  if(!all.length)body=startChecklist();
  else if(!shown.length)body=`<div class="empty"><h3>${S.mine?'Geen meldingen van '+esc(S.me):'Niets in fase “'+esc(stageOf(S.filter).t)+'”'}</h3><button class="b o" data-act="${S.mine?'mine':'filter'}" data-k="${esc(S.filter)}">Toon alles</button></div>`;
  else body=`<div class="list">${shown.map(item).join('')}</div>`;
  const n=shown.length;
  const head=`<div class="row sp" style="margin-bottom:12px"><h3 style="margin:0">${S.filter?'Fase '+esc(stageOf(S.filter).t):'Alle punten'}</h3><div class="row">${S.me?`<button class="b o" data-act="mine" aria-pressed="${!!S.mine}">${S.mine?'Alle meldingen':'Mijn meldingen'}</button>`:''}${S.filter?`<span class="chip hot">Filter: ${esc(stageOf(S.filter).t)}</span>`:''}<span class="small mut">${n} ${n===1?'item':'items'}</span></div></div>`;
  return `${pageHead('Backlog',`Alles wat ${esc(cur().naam||'deze kring')} nog moet oppakken, van spanning tot besluit. Klik op een fase om alleen die punten te zien.`)}<div class="scale" id="scale" role="group" aria-label="Fasen: klik om de backlog te filteren"></div><div class="grid g2">${form}<section>${head}${body}${trail()}</section></div>${ledenList()}`;
}
function startChecklist(){
  const k=cur(),L=k.leden||[];
  const plan=Object.values(S.overleggen||{}).some(o=>inKring(o));
  const items=[[L.length>=2,'Voeg de leden van de kring toe','#kring'],[!!k.facilitator,'Kies een facilitator','#kring'],[false,'Meld de eerste spanning','#nTxt'],[plan,'Plan het eerste overleg','#agenda']];
  return `<div class="empty"><h3>Aan de slag met ${esc(k.naam||'deze kring')}</h3><p>Vier stappen om te beginnen. Nieuw met Sociocratie 3.0? Lees eerst de <a href="#uitleg">uitleg</a>. Wil je eerst rondkijken? ${window.S3LOCAL?'Open <a href="?demo#overzicht">de demo</a> met een ingevulde organisatie, of laad':'Laad'} dan drie voorbeelden.</p>
  <ol class="check">${items.map(([ok,t,h])=>`<li class="${ok?'ok':''}"><i aria-hidden="true">${ok?'✓':''}</i><span>${ok?esc(t):`<a href="${h}"${h==='#nTxt'?' data-act="focusNew"':''}>${esc(t)}</a>`}</span>${ok?'<span class="sr">(gedaan)</span>':''}</li>`).join('')}</ol>
  <button class="b o" data-act="seed">Voorbeelden laden</button></div>`;
}
function trail(){
  const out=Object.entries(S.drivers).map(([id,d])=>({id,...d})).filter(d=>!inKring(d)&&(d.herkomst||[]).some(h=>h.van===S.kring));
  if(!out.length)return '';
  return `<section class="trail"><h3>Doorgezet naar andere kringen</h3>${out.map(d=>{const h=d.herkomst.filter(x=>x.van===S.kring).slice(-1)[0];return `<div class="row sp"><span><b>${esc(title(d))}</b><br><span class="small mut">${nl(h.datum)} naar ${esc(kName(d.kring||HOOFD))} · nu: ${esc(statusLabel(d))}</span></span><button class="b o" data-act="goKring" data-id="${esc(d.kring||HOOFD)}">Bekijk in ${esc(kName(d.kring||HOOFD))}</button></div>`}).join('')}</section>`;
}
const statusLabel=d=>d.status==='klaar'&&d.gesloten?'Gesloten zonder besluit':stageOf(d.status).t;
function item(d){
  const open=S.open===d.id;
  const st=stageOf(d.status);
  const meta=[d.melder?'gemeld door '+esc(d.melder):'',d.eigenaar?'trekker '+esc(d.eigenaar):'',d.gemaakt?nl(d.gemaakt):''].filter(Boolean).join(' · ');
  const bes=d.besluit?.tekst&&d.besluit?.datum?`<span class="bl"><b>Besluit ${nl(d.besluit.datum)}:</b> ${esc(d.besluit.tekst.length>110?d.besluit.tekst.slice(0,108)+'…':d.besluit.tekst)}</span>`:'';
  return `<article class="item${open?' open':''}${S.justAdded===d.id?' new':''}" id="it-${d.id}" data-s="${esc(st.k)}"><button class="head" data-act="open" data-id="${d.id}" aria-expanded="${open}"><span class="t">${esc(title(d))}</span><span class="row">${herkomst(d)}<span class="chip${d.prio==='hoog'?' hot':''}">${PRIO[d.prio||'middel']}</span><span class="chip" data-s="${esc(st.k)}">${esc(statusLabel(d))}</span></span>${meta?`<span class="m">${meta}</span>`:''}${bes}</button>${open?editor(d):''}</article>`;
}
function editor(d){
  const id=d.id;const k='drv-'+id;
  const others=kringen().filter(x=>x.id!==S.kring);
  const hist=(d.herkomst||[]).map(h=>`<p class="small mut">${nl(h.datum)}: doorgezet van ${esc(kName(h.van))} naar ${esc(kName(h.naar))}${h.door?' door '+esc(h.door):''}${h.notitie?': '+esc(h.notitie):''}</p>`).join('');
  return `<div class="body">
    ${hist}
    ${fld('Spanning','drivers',id,'spanning','area')}
    <div class="row" style="margin:-4px 0 14px">${ai?`<button class="b o" data-act="aiDriver" data-id="${id}" ${S.busy[k]?'disabled':''}>${S.busy[k]?'Coach denkt na…':'AI-coach: formuleer als driver'}</button>`:''}<span class="small mut">Een driver beschrijft wat er gebeurt en waarom dat ertoe doet. Wat er nodig is (de requirement) beschrijf je apart, nog zonder oplossing.</span></div>
    ${S.aiOut[k]?`<div class="ai">${esc(S.aiOut[k])}</div>`:''}
    <div class="grid g2b">
      <div><h3 style="margin-top:0">Driver</h3>${fld('Korte titel','drivers',id,'titel')}${fld('Situatie','drivers',id,'situatie','area','Wat gebeurt er? Feitelijk, zonder oordeel.')}${fld('Effect','drivers',id,'effect','area','Wat is het gevolg voor het team of de organisatie?')}</div>
      <div><h3 style="margin-top:0">Wat is nodig (requirement)</h3>${fld('Samenvatting','drivers',id,'behoefte','area','Een toestand die waardevol is om te bereiken of te behouden. Nog geen oplossing.')}
      <div class="grid g2b">${fld('Prioriteit','drivers',id,'prio','select',[['hoog','Hoog'],['middel','Middel'],['laag','Laag']])}${fld('Trekker','drivers',id,'eigenaar','text','Wie zorgt dat het verder komt?','list="leden" autocomplete="off"')}</div></div>
    </div>
    ${(()=>{const extra=['impact','uitkomst','voorwaarden','criteria'].filter(k=>String(d[k]||'').trim()).length;const open=S.moreOpen?.[id]??extra>0;return `<details class="mv more" data-more="${id}"${open?' open':''}><summary>Meer velden (optioneel)${extra?` <span class="small mut">${extra} ingevuld</span>`:''}</summary><p class="small mut" style="margin-top:8px">Handig voor grotere onderwerpen of als je het voorstel vooraf wilt toetsen.</p>
      <div class="grid g2b"><div>${fld('Soort','drivers',id,'soort','select',[['','—'],['probleem','Probleem'],['kans','Kans']])}${fld('Waarom relevant','drivers',id,'impact','area','Waarom doet dit ertoe voor het doel van de organisatie?')}${fld('Beoogde uitkomst','drivers',id,'uitkomst','area','Welke waarneembare resultaten?','style="min-height:56px"')}</div>
      <div>${fld('Voorwaarden','drivers',id,'voorwaarden','area','Wat moet er gelden om dat te bereiken?','style="min-height:56px"')}${fld('Acceptatiecriteria','drivers',id,'criteria','area','Waaraan toets je een voorstel?','style="min-height:56px"')}</div></div></details>`})()}
    ${others.length&&d.status!=='klaar'?`<details class="mv"><summary>Doorzetten naar een andere kring</summary><p class="small mut" style="margin-top:8px">Hoort deze driver bij een andere kring thuis, bijvoorbeeld omdat het mandaat daar ligt? De vertegenwoordiger brengt hem over.</p>
      <div class="grid g2b"><label class="f" for="mvK-${id}"><span>Naar kring</span><select id="mvK-${id}">${others.map(o=>`<option value="${esc(o.id)}">${esc(o.naam||'Naamloze kring')}</option>`).join('')}</select></label><label class="f" for="mvN-${id}"><span>Waarom daar?</span><input id="mvN-${id}" autocomplete="off"></label></div>
      <button class="b o" data-act="move" data-id="${id}">Doorzetten</button></details>`:''}
    ${runHook('backlogActions',d)}
    <div class="row sp"><div class="row"><button class="b a" data-act="startOverleg" data-id="${id}">Bespreken in overleg</button>${d.status==='klaar'?'':`<button class="b o" data-act="close" data-id="${id}">Sluiten zonder besluit</button>`}</div>
    <button class="b d" data-act="del" data-id="${id}">Verwijderen</button></div>
  </div>`;
}

function vOverleg(){
  const cand=sorted().filter(d=>d.status!=='klaar');
  const d=S.sel&&S.drivers[S.sel]&&inKring(S.drivers[S.sel])?{id:S.sel,...S.drivers[S.sel]}:null;
  const pick=`<label class="f" for="selDrv" style="max-width:640px"><span>Welke driver bespreken jullie?</span><select id="selDrv"><option value="">Kies een driver…</option>${cand.map(c=>`<option value="${c.id}"${d&&c.id===d.id?' selected':''}>${esc(title(c))} (${stageOf(c.status).t})</option>`).join('')}</select></label>`;
  const top=runHook('overlegBoven',d);
  if(!d){
    let ready=cand.filter(c=>c.status!=='besluit').slice(0,6);if(!ready.length)ready=cand.slice(0,6);
    return `${top}${pageHead('Eén punt bespreken','De facilitator loopt met de groep door de negen stappen van een consentbesluit, van doel tot besluit. Zet dit scherm groot op, zodat iedereen meekijkt.',top?'':'<a class="b o lnk" href="#agenda">Terug naar Vergadering</a>')}
    ${ready.length?`<div class="card" style="max-width:820px"><h3>Kies een punt</h3><div class="list pick">${ready.map(c=>`<div class="row sp"><span><b>${esc(title(c))}</b><br><span class="chip" data-s="${esc(stageOf(c.status).k)}">${esc(stageOf(c.status).t)}</span>${c.eigenaar?` <span class="small mut">trekker ${esc(c.eigenaar)}</span>`:''}</span><button class="b o" data-act="startOverleg" data-id="${c.id}">Bespreken</button></div>`).join('')}</div>
    ${cand.length>ready.length?`<details class="mv"><summary>Ander punt kiezen</summary><div style="margin-top:10px">${pick}</div></details>`:''}</div>`
    :`<div class="empty"><h3>Nog niets om te bespreken</h3><p>Meld eerst een spanning in de backlog.</p><a class="b o lnk" href="#backlog">Naar de backlog</a></div>`}`;
  }
  const o=normOverleg(S.drivers[d.id]);d.overleg=o;const stap=Math.min(o.stap||0,LAST);
  const steps=`<ol class="steps" aria-label="Stappen van het consentbesluit" style="list-style:none;padding:0;--p:${(stap/LAST).toFixed(3)}">${STEPS.map((s,i)=>{const why=blocked(d,i);return `<li style="display:contents"><button class="${i===stap?'on':i<stap?'done':''}" data-act="stap" data-i="${i}"${i===stap?' aria-current="step"':''}${why&&i>stap?` disabled title="${esc(why)}"`:''}><i>${i+1}</i><span>${s.t}</span></button></li>`}).join('')}</ol>`;
  const k=cur();
  const roles=[k.facilitator&&'facilitator '+esc(k.facilitator),k.notulist&&'notulist '+esc(k.notulist)].filter(Boolean).join(' · ');
  const nx=nextOf(d,stap);const nb=nx==null?'':blocked(d,nx);
  return `${top}<details class="mv" style="margin-top:0"><summary>Andere driver kiezen</summary><div style="margin-top:10px">${pick}</div></details><div class="card" id="ovCard"><div class="row sp"><h2 style="margin:0">${esc(title(d))}</h2>${roles?`<span class="small mut">${roles}</span>`:''}</div>${steps}<h3>Stap ${stap+1}: ${STEPS[stap].t}</h3><p class="hint">${STEPS[stap].h}</p>${stepBody(d,stap)}
  <div class="row sp" style="margin-top:18px;border-top:1px solid var(--line);padding-top:14px"><button class="b o" data-act="stap" data-i="${prevOf(d,stap)}" ${stap?'':'disabled'}>Vorige stap</button>${nx!=null?`<div class="row"><p class="why" id="nextWhy">${esc(nb)}</p><button class="b" id="nextBtn" data-act="stap" data-i="${nx}" ${nb?'disabled':''}>Volgende: ${STEPS[nx].t}</button></div>`:''}</div></div>${runHook('overlegEinde',d)}${ledenList()}`;
}
const members=d=>(d.overleg?.leden)||[];
const driverOK=d=>!!(String(d.situatie||'').trim()&&(String(d.behoefte||'').trim()||String(d.uitkomst||'').trim()));
const DOELVRAGEN=[['helder','Zijn de situatie en wat er nodig is helder genoeg beschreven?'],['organisatie','Is dit een driver voor de organisatie (helpt reageren de organisatie haar doel te bereiken)?'],['relevant','Is het relevant voor ons, deze kring, om op te reageren?'],['passend','Is wat er nodig is (de requirement) passend?']];
const doelOK=d=>DOELVRAGEN.every(([k])=>d.overleg?.doel?.[k]===true);
const consentOK=d=>{const L=members(d);return L.length>0&&L.every(m=>m.keuze)&&!L.some(m=>m.keuze==='bezwaar')};
const KEUZES=[['consent','Geen'],['zorg','Zorg'],['bezwaar','Mogelijk bezwaar']];
function normOverleg(d){const o=d.overleg=d.overleg||{stap:0,ronde:1,leden:[],v2:true};if(!o.v2){const map={0:0,1:1,2:2,3:3,4:4,5:6,6:8};o.stap=map[o.stap||0]??0;o.v2=true}return o}
function nextOf(d,stap){if(stap===4)return members(d).some(m=>m.keuze==='bezwaar')?5:7;if(stap===5||stap===6)return null;return stap<LAST?stap+1:null}
function prevOf(d,stap){if(stap===7)return 4;return Math.max(0,stap-1)}
function blocked(d,i){
  if(i>=1&&!driverOK(d))return 'Vul eerst de situatie en wat er nodig is in.';
  if(i>=1&&!doelOK(d))return 'Beantwoord eerst de vier vragen over het doel.';
  if(i>=2&&!String(d.overleg?.voorstel||'').trim())return 'Er is nog geen voorstel.';
  if(i>=4&&!members(d).length)return 'Er zijn nog geen deelnemers.';
  const L=members(d),open=L.filter(m=>!m.keuze).length;
  if(i>=5&&open)return `Nog ${open} van ${L.length} deelnemers moeten aangeven of ze een mogelijk bezwaar hebben.`;
  if(i===5&&!L.some(m=>m.keuze==='bezwaar'))return 'Er zijn geen mogelijke bezwaren. Ga naar Vieren.';
  if(i===6&&d.overleg?.toets?.uitkomst!=='bezwaar')return 'Toets eerst een argument.';
  if(i>=7&&L.some(m=>m.keuze==='bezwaar'))return 'Er zijn nog mogelijke bezwaren. Toets en verwerk ze eerst.';
  return '';
}
function ensureLeden(d){const o=normOverleg(d);if(!(o.leden||[]).length&&(cur().leden||[]).length)o.leden=cur().leden.map(l=>({lid:l}));return o}
function liveOverleg(id){
  const d=S.drivers[id];if(!d||S.view!=='overleg')return;
  const stap=d.overleg?.stap||0;
  const nx=nextOf(d,stap);const nb=$('#nextBtn');if(nb&&nx!=null){const why=blocked(d,nx);nb.disabled=!!why;const w=$('#nextWhy');if(w)w.textContent=why}
  const bb=$('#btnBesluit');if(bb)bb.disabled=!!blocked(d,LAST)||!String(d.besluit?.tekst||'').trim();
  document.querySelectorAll('.steps button[data-i]').forEach(b=>{const i=+b.dataset.i;if(i>stap){const why=blocked(d,i);b.disabled=!!why;if(why)b.title=why;else b.removeAttribute('title')}});
}
const chk=(label,col,id,p)=>{const v=getPath(S[col]?.[id],p)===true;const fid=('c-'+col+'-'+id+'-'+p).replace(/[^\w-]/g,'-');return `<label class="cb" for="${fid}"><input type="checkbox" id="${fid}" data-b="${col}|${id}|${p}"${v?' checked':''}><span>${label}</span></label>`};
const AMEND=[['aanpassen','Het voorstel aanpassen (iets toevoegen, weglaten of veranderen)'],['uitstellen','Het verwerken uitstellen, met wie en wanneer'],['later','Later een nieuw voorstel maken'],['delegeren','Uitzoeken of een aanpassing voorstellen delegeren aan iemand'],['monitoren','Het voorstel ongewijzigd laten en de uitkomst volgen'],['delegator','De delegator om input vragen'],['bedenktijd','Bedenktijd nemen en later terugkomen op het bezwaar']];
function stepBody(d,stap){
  const id=d.id,o=d.overleg||{},L=members(d);
  const noLeden=!L.length?`<div class="empty" style="padding:20px"><p>${(cur().leden||[]).length?'Nog geen deelnemers in dit overleg.</p><button class="b o" data-act="syncLeden" data-id="'+id+'">Leden van '+esc(cur().naam||'de kring')+' ophalen</button></div>':'Deze kring heeft nog geen leden. Voeg ze toe onder <a href="#kring">Kring</a>.</p></div>'}`:'';
  const ledenBar=L.length?`<div class="row small mut" style="margin-bottom:10px">${L.length} deelnemers <button class="b o" data-act="syncLeden" data-id="${id}">Ledenlijst bijwerken</button></div>`:'';
  const vs=`<div class="stmt"><p><b>Voorstel${o.ronde>1?' (ronde '+o.ronde+')':''}:</b> ${esc(o.voorstel||'Nog geen voorstel.')}</p></div>`;
  if(stap===0)return statement(d)+(driverOK(d)?'':`<div class="ai"><b>De driver is nog niet compleet.</b> Vul de situatie en wat er nodig is hier samen in.</div><div class="grid g2b">${fld('Situatie','drivers',id,'situatie','area','Wat gebeurt er? Feitelijk en waarneembaar.')}${fld('Wat is nodig (requirement)','drivers',id,'behoefte','area','Een toestand die waardevol is om te bereiken. Nog geen oplossing.')}</div>`)
    +`<fieldset class="doel"><legend>Consent op het doel</legend>${DOELVRAGEN.map(([k,t])=>chk(esc(t),'drivers',id,'overleg.doel.'+k)).join('')}</fieldset>`
    +fld('Aanscherpingen','drivers',id,'overleg.driverNotitie','area','Wat passen we aan in de beschrijving? Kost dat veel tijd, doe het dan na het overleg.')
    +`<div class="row"><a href="#backlog" data-act="openFromOverleg" data-id="${id}">Driver bewerken of doorzetten naar een andere kring</a><button class="b o" data-act="close" data-id="${id}">Afvoeren: geen driver voor ons</button></div>`;
  if(stap===1){const k='vs-'+id;return statement(d)+fld('Voorstel','drivers',id,'overleg.voorstel','area','Wat gaan we doen, wie is waarvoor verantwoordelijk, wanneer evalueren we en waaraan zien we dat het werkt?','style="min-height:160px"')
    +(String(o.voorstel||'').trim()?'':`<p class="small mut">Nog geen voorstel? In S3 wordt een voorstel meestal vooraf gevormd en rondgestuurd. Gebruik daarvoor "Voorstel vormen" bij de driver in de backlog, of schrijf het hier ter plekke.</p>`)
    +(ai?`<button class="b o" data-act="aiVoorstel" data-id="${id}" ${S.busy[k]?'disabled':''}>${S.busy[k]?'Coach denkt na…':'AI-coach: schets een eerste voorstel'}</button>`:'')+(S.aiOut[k]?`<div class="ai"><p>${esc(S.aiOut[k])}</p><button class="b o" data-act="takeVoorstel" data-id="${id}">Overnemen als voorstel</button></div>`:'')}
  if(stap===2)return vs+fld('Vragen en antwoorden','drivers',id,'overleg.vragen','area','Alleen vragen om te begrijpen wát er staat. Verduidelijk zo nodig de tekst van het voorstel, maar verander niet wat er wordt voorgesteld.','style="min-height:160px"');
  if(stap===3)return vs+(noLeden||ledenBar+L.map((m,i)=>fld(esc(m.lid),'drivers',id,`overleg.leden.${i}.reactie`,'area','','style="min-height:60px"')).join(''));
  if(stap===4){
    if(noLeden)return noLeden;
    const n=v=>L.filter(m=>m.keuze===v).length;const open=L.filter(m=>!m.keuze).length;
    return vs+`<div class="tally"><div class="sg-geen"><b>${n('consent')}</b>geen</div><div class="sg-zorg"><b>${n('zorg')}</b>${n('zorg')===1?'zorg':'zorgen'}</div><div class="sg-bezwaar"><b>${n('bezwaar')}</b>mogelijke bezwaren</div></div>${segbar([['sg-geen','Geen',n('consent')],['sg-zorg',n('zorg')===1?'Zorg':'Zorgen',n('zorg')],['sg-bezwaar','Mogelijk bezwaar',n('bezwaar')],['sg-open','Nog te horen',open]],'Signalen',L.length)}
    ${open?`<p class="small mut">Nog ${open} van ${L.length} te horen. Tip: laat iedereen tegelijk een handteken geven.</p>`:''}${ledenBar}
    ${L.map((m,i)=>`<div class="member${m.keuze?' mk-'+m.keuze:''}"><div class="row sp"><b>${esc(m.lid)}</b><div class="seg" role="group" aria-label="Signaal van ${esc(m.lid)}">${KEUZES.map(([v,t])=>`<button data-act="keuze" data-id="${id}" data-i="${i}" data-v="${v}" class="${m.keuze===v?'on':''}" aria-pressed="${m.keuze===v}">${t}</button>`).join('')}</div></div>${m.keuze==='zorg'?`<div style="margin-top:10px">${fld('De zorg (mag kort, wordt bij stap 9 besproken)','drivers',id,`overleg.leden.${i}.tekst`,'area','','style="min-height:56px"')}</div>`:''}</div>`).join('')}
    ${L.length&&!open?(n('bezwaar')?`<p><b>${n('bezwaar')===1?'Er is 1 mogelijk bezwaar':'Er zijn '+n('bezwaar')+' mogelijke bezwaren'}.</b> Toets ze één voor één.</p><button class="b a" data-act="stap" data-i="5">Eerste argument toetsen</button>`:`<p><b>Niemand heeft een mogelijk bezwaar.</b> Er is een besluit.</p><button class="b a" data-act="stap" data-i="7">Naar vieren</button>`):''}`;
  }
  if(stap===5){
    const pos=L.map((m,i)=>({...m,i})).filter(m=>m.keuze==='bezwaar');
    if(!pos.length)return `<p>Er zijn geen mogelijke bezwaren meer.</p><button class="b a" data-act="stap" data-i="7">Naar vieren</button>`;
    const ti=pos.some(m=>m.i===o.toets?.i)?o.toets.i:pos[0].i;const m=L[ti];const k='bz-'+id+'-'+ti;
    return vs+(pos.length>1?`<div class="row" style="margin-bottom:12px"><span class="small mut">Wie eerst?</span>${pos.map(p=>`<button class="b ${p.i===ti?'':'o'}" data-act="toetsKies" data-id="${id}" data-i="${p.i}" aria-pressed="${p.i===ti}">${esc(p.lid)}</button>`).join('')}</div>`:'')
      +`<div class="member"><b>${esc(m.lid)}</b>${fld('Het argument','drivers',id,`overleg.leden.${ti}.tekst`,'area','Wat gebeurt er als we het voorstel ongewijzigd aannemen?')}
      <fieldset class="doel"><legend>Laat het argument zien dat het voorstel ongewijzigd…</legend>${chk('leidt tot gevolgen die we willen vermijden','drivers',id,`overleg.leden.${ti}.t1`)}${chk('kan leiden tot gevolgen die we willen vermijden, en dat is een risico dat we niet willen nemen','drivers',id,`overleg.leden.${ti}.t2`)}${chk('of dat er een waardevolle manier is om het beter te doen','drivers',id,`overleg.leden.${ti}.t3`)}</fieldset>
      ${ai?`<button class="b o" data-act="aiBezwaar" data-id="${id}" data-i="${ti}" ${S.busy[k]?'disabled':''}>${S.busy[k]?'Coach denkt na…':'AI-coach: is dit een bezwaar?'}</button>`:''}${S.aiOut[k]?`<div class="ai">${S.aiOut[k]}</div>`:''}
      <div class="row" style="margin-top:12px"><button class="b a" data-act="toetsJa" data-id="${id}" data-i="${ti}">Het is een bezwaar: verwerken</button><button class="b o" data-act="toetsNee" data-id="${id}" data-i="${ti}">Geen bezwaar: noteer als zorg</button></div></div>`;
  }
  if(stap===6){
    const ti=o.toets?.i;const m=L[ti];if(!m)return '<p>Kies eerst een argument bij Toetsen.</p>';
    const a=o.amend||{};
    return `<div class="stmt"><p><b>Bezwaar van ${esc(m.lid)}:</b> ${esc(m.tekst||'(zonder toelichting)')}</p></div>`
      +fld('Hoe verwerken we het?','drivers',id,'overleg.amend.optie','select',[['','Kies een manier…'],...AMEND])
      +fld('De aanpassing','drivers',id,'overleg.amend.tekst','area','Vraag eerst de indiener van het bezwaar om een suggestie, dan de groep. Schrijf de aanpassing op zodat iedereen hem ziet.','style="min-height:70px"')
      +(['uitstellen','delegeren','later','delegator','bedenktijd'].includes(a.optie)?`<div class="grid g2b">${fld('Wie neemt het op zich?','drivers',id,'overleg.amend.wie','text','','list="leden" autocomplete="off"')}${fld('Uiterlijk wanneer?','drivers',id,'overleg.amend.wanneer','date')}</div>`:'')
      +(a.optie==='aanpassen'||!a.optie?fld('Het voorstel, aangepast','drivers',id,'overleg.voorstel','area','','style="min-height:120px"'):'')
      +`<fieldset class="doel"><legend>Mini-consent op de aanpassing</legend>${chk('Er zijn geen mogelijke bezwaren tegen deze aanpassing (vraag het de groep; is er wel een, toets en verwerk die eerst)','drivers',id,'overleg.amend.ok')}</fieldset>`
      +`<button class="b a" data-act="amendDone" data-id="${id}">Aanpassing vastleggen en opnieuw signaleren</button>`;
  }
  if(stap===7)return `<div class="feest"><b>Besluit genomen</b><p>Niemand heeft nog een bezwaar: het voorstel is goed genoeg voor nu en veilig genoeg om te proberen. Neem even de tijd om dat te vieren.</p></div><button class="b a" data-act="stap" data-i="8">Naar zorgen en vastleggen</button>`;
  if(stap===8){
    const why=blocked(d,LAST);const zorg=allZorgen(d);const b=d.besluit||{};const am=o.aanpassingen||[];
    return (why?`<div class="ai"><b>Nog geen besluit.</b> ${esc(why)}</div>`:'')
      +(zorg.length?`<div class="stmt"><p><b>Zorgen. Zijn er die de moeite waard zijn om nu te horen?</b> Ze worden bij de evaluatiecriteria bewaard.</p>${zorg.map(z=>`<p>${esc(z.lid)}${z.ronde?' (ronde '+z.ronde+')':''}: ${esc(z.tekst||'(geen toelichting)')}</p>`).join('')}</div>`+fld('Wat we over de zorgen bespraken','drivers',id,'overleg.zorgenNotitie','area','Blijkt een zorg toch een bezwaar, verwerk het dan als aanpassing van het besluit.','style="min-height:56px"'):'<p class="small mut">Er zijn geen zorgen genoteerd.</p>')
      +(am.length?`<div class="stmt"><p><b>Verwerkte bezwaren:</b></p>${am.map(x=>`<p>${esc(x.lid)}: ${esc((AMEND.find(a=>a[0]===x.optie)||['',x.optie])[1])}${x.tekst?': '+esc(x.tekst):''}${x.wie?' · '+esc(x.wie):''}${x.wanneer?' vóór '+nl(x.wanneer):''}</p>`).join('')}</div>`:'')
      +fld('Besluit','drivers',id,'besluit.tekst','area','Het voorstel zoals besloten, met wie waarvoor verantwoordelijk is.','style="min-height:140px"')
      +fld('Beoogde uitkomst','drivers',id,'besluit.uitkomst','area','Welke waarneembare resultaten willen we bereiken?','style="min-height:60px"')
      +`<div class="grid g2b">${fld('Evaluatiedatum','drivers',id,'besluit.evaluatie','date')}${fld('Verantwoordelijke','drivers',id,'besluit.wie','text','','list="leden" autocomplete="off"')}</div>`
      +fld('Evaluatiecriteria','drivers',id,'besluit.criteria','area','Waaraan zien we dat het werkt?')
      +fld('Metingen en monitoring','drivers',id,'besluit.monitoring','area','Wat houden we bij, hoe vaak en door wie?','style="min-height:60px"')
      +`<button class="b a" id="btnBesluit" data-act="besluit" data-id="${id}" ${why||!String(b.tekst||'').trim()?'disabled':''}>Besluit vastleggen</button>`;
  }
  return '';
}

function allZorgen(d){const o=d.overleg||{};return [...(o.zorgenEerder||[]),...members(d).filter(m=>m.keuze==='zorg').map(m=>({lid:m.lid,tekst:m.tekst||'',ronde:o.ronde||1}))]}
const zorgenHtml=b=>(b.zorgen||[]).length?`<br><span class="small"><b>Zorgen:</b> ${b.zorgen.map(z=>esc(z.lid)+': '+esc(z.tekst||'(geen toelichting)')).join('; ')}</span>`:'';
const EVAL=[
  {t:'Voorbereiden',h:'Zorg dat iedereen het besluit, de criteria, de metingen en de zorgen heeft gelezen. Bereid eventueel een rapportage voor.'},
  {t:'Rapportages',h:'Hoor voorbereide rapportages: cijfers, waargenomen uitkomsten, incidenten.'},
  {t:'Doel',h:'Is het doel nog relevant? Zo niet, beëindig en archiveer het besluit, tenzij er een goede reden is om door te gaan.'},
  {t:'Uitkomsten',h:'Wat is er gedaan, wat gebeurde er, en is wat nodig was bereikt? Kijk ook naar onbedoelde effecten, positief en negatief.'},
  {t:'Doel bijwerken',h:'Pas zo nodig eerst de driver en wat er nodig is aan. Dat gaat voor het besluit zelf.'},
  {t:'Besluit',h:'Wat werkte? Wat kan beter? Wat moet veranderen door een aangepast doel? Kloppen de metingen nog?'},
  {t:'Vervolg',h:'Spreek de volgende evaluatiedatum en vervolgacties af, en kijk naar gevolgen voor andere afspraken.'}];
function evalWizard(d){
  const id=d.id,w=d.evalWiz||{},st=w.stap||0,b=d.besluit||{};
  const steps=`<ol class="steps steps7" aria-label="Stappen van de evaluatie" style="list-style:none;padding:0;--p:${(st/6).toFixed(3)}">${EVAL.map((s,i)=>`<li style="display:contents"><button class="${i===st?'on':i<st?'done':''}" data-act="evalStap" data-id="${id}" data-i="${i}"${i===st?' aria-current="step"':''}><i>${i+1}</i><span>${s.t}</span></button></li>`).join('')}</ol>`;
  let body='';
  if(st===0)body=`<div class="stmt"><p><b>Besluit:</b> ${esc(b.tekst||'')}</p>${b.uitkomst?`<p><b>Beoogde uitkomst:</b> ${esc(b.uitkomst)}</p>`:''}${b.criteria?`<p><b>Criteria:</b> ${esc(b.criteria)}</p>`:''}${b.monitoring?`<p><b>Metingen:</b> ${esc(b.monitoring)}</p>`:''}${(b.zorgen||[]).length?`<p><b>Zorgen bij het besluit:</b> ${b.zorgen.map(z=>esc(z.lid)+': '+esc(z.tekst||'(geen toelichting)')).join('; ')}</p>`:''}${(d.versies||[]).length?`<p class="small mut">${d.versies.length} eerdere ${d.versies.length===1?'versie':'versies'}</p>`:''}</div>`+chk('Iedereen heeft dit vooraf gelezen','drivers',id,'evalWiz.voorbereid');
  if(st===1)body=fld('Rapportages en cijfers','drivers',id,'evalWiz.rapport','area','','style="min-height:110px"');
  if(st===2)body=statement(d)+fld('Is het doel nog relevant?','drivers',id,'evalWiz.relevant','select',[['','Kies…'],['ja','Ja, nog steeds relevant'],['nee','Nee, de situatie is veranderd']])+(w.relevant==='nee'?`<button class="b a" data-act="evalEinde" data-id="${id}">Beëindigen en archiveren</button>`:'');
  if(st===3)body=fld('Wat is er gedaan en wat gebeurde er?','drivers',id,'evalWiz.uitkomsten','area')+fld('Zijn de criteria gehaald?','drivers',id,'evalWiz.criteriaGehaald','select',[['','Kies…'],['ja','Ja'],['deels','Deels'],['nee','Nee']])+fld('Onbedoelde effecten en lessen','drivers',id,'evalWiz.onbedoeld','area','','style="min-height:60px"');
  if(st===4)body=`<div class="grid g2b">${fld('Situatie','drivers',id,'situatie','area')}${fld('Wat is nodig (requirement)','drivers',id,'behoefte','area')}</div>`+fld('Beoogde uitkomst','drivers',id,'uitkomst','area','','style="min-height:60px"');
  if(st===5)body=fld('Wat werkte, wat kan beter?','drivers',id,'evalWiz.verbeter','area')+fld('Wat doen we met het besluit?','drivers',id,'evalWiz.keuze','select',[['','Kies…'],['behouden','Ongewijzigd behouden (er zijn geen bezwaren tegen)'],['aanpassen','Aanpassen via een nieuw voorstel en consent'],['beëindigd','Beëindigen en archiveren']]);
  if(st===6)body=(w.keuze!=='beëindigd'&&w.keuze!=='aanpassen'?fld('Volgende evaluatie','drivers',id,'evalWiz.volgende','date'):'')+fld('Vervolgacties','drivers',id,'evalWiz.vervolg','area','Wie doet wat, en welke andere afspraken raakt dit?','style="min-height:60px"')+`<button class="b a" data-act="evalDone" data-id="${id}">Evaluatie vastleggen</button>`;
  return `<div class="card"><h3>Evalueren: ${esc(title(d))}</h3>${steps}<p class="hint"><b>${st+1}. ${EVAL[st].t}.</b> ${EVAL[st].h}</p>${body}<div class="row sp" style="margin-top:14px"><button class="b o" data-act="evalStap" data-id="${id}" data-i="${st-1}" ${st?'':'disabled'}>Vorige</button>${st<6?`<button class="b" data-act="evalStap" data-id="${id}" data-i="${st+1}">Volgende: ${EVAL[st+1].t}</button>`:''}</div></div>`;
}
function vBesluiten(){
  const ds=sorted().filter(d=>d.besluit?.datum).sort((a,b)=>(a.status==='klaar')-(b.status==='klaar')||String(a.besluit.evaluatie||'9').localeCompare(String(b.besluit.evaluatie||'9')));
  if(!ds.length)return `<h2>Besluitenlogboek</h2><div class="empty"><h3>Nog geen besluiten in deze kring</h3><p>Besluiten verschijnen hier zodra ze in het overleg zijn vastgelegd, met hun evaluatiedatum.</p></div>`;
  return `<h2>Besluitenlogboek</h2><p class="hint">Elk besluit is een experiment: goed genoeg voor nu, veilig genoeg om te proberen tot de evaluatie. Een bezwaar kan ook tegen een bestaand besluit worden ingebracht.</p>
  <div class="tbl"><table class="stack"><thead><tr><th>Besluit</th><th>Genomen</th><th>Evaluatie</th><th>Verantwoordelijke</th><th></th></tr></thead><tbody>
  ${ds.map(d=>{const b=d.besluit;const od=overdue(d);return `<tr><td><b>${esc(title(d))}</b><br><span class="small mut">${esc(b.tekst||'')}</span>${b.uitkomst?`<br><span class="small"><b>Beoogde uitkomst:</b> ${esc(b.uitkomst)}</span>`:''}${b.criteria?`<br><span class="small"><b>Criteria:</b> ${esc(b.criteria)}</span>`:''}${b.monitoring?`<br><span class="small"><b>Metingen:</b> ${esc(b.monitoring)}</span>`:''}${zorgenHtml(b)}${(d.evaluaties||[]).map(e=>`<br><span class="small mut">${nl(e.datum)} · ${esc(e.uitkomst)}${e.notitie?': '+esc(e.notitie):''}</span>`).join('')}${(d.versies||[]).length?`<br><span class="small mut">Versie ${d.versies.length+1}</span>`:''}</td><td>${nl(b.datum)}</td><td>${d.status==='klaar'?`<span class="chip" data-s="klaar">${esc(statusLabel(d))}</span>`:od?`<span class="chip crit">${nl(b.evaluatie)}</span>`:b.evaluatie&&b.evaluatie<=plusDays(30)?`<span class="chip warn">${nl(b.evaluatie)}</span>`:nl(b.evaluatie)}</td><td>${esc(b.wie||'—')}</td><td class="na">${d.status==='klaar'?'':`<div class="row"><button class="b ${od?'a':'o'}" data-act="openEval" data-id="${d.id}">${d.evalWiz?'Verder evalueren':'Evalueren'}</button><button class="b o" data-act="bezwaarBesluit" data-id="${d.id}">Bezwaar inbrengen</button></div>`}</td></tr>${S.openEval===d.id?`<tr><td colspan="5">${evalWizard(d)}</td></tr>`:''}`}).join('')}
  </tbody></table></div>`;
}

function vDomeinen(){
  const ds=Object.entries(S.domeinen).map(([id,d])=>({id,...d})).filter(d=>inKring(d)).sort((a,b)=>String(a.naam||'').localeCompare(String(b.naam||'')));
  const form=`<form class="card" id="fDom"><h2>Domein toevoegen</h2><p class="small mut">Een domein is een afgebakend gebied van verantwoordelijkheid en zeggenschap, belegd bij een persoon, rol of kring.</p>
    <label class="f" for="dNaam"><span>Naam</span><input id="dNaam" required placeholder="Bijvoorbeeld: ${esc(T('domein'))}"></label>
    <label class="f" for="dBij"><span>Belegd bij</span><input id="dBij" list="leden" autocomplete="off"></label>
    <button class="b">Domein toevoegen</button></form>`;
  const list=ds.length?`<div class="list">${ds.map(d=>{const open=S.openDom===d.id;const ev=d.evaluatie&&d.evaluatie<=today();return `<article class="item${open?' open':''}"><button class="head" data-act="openDom" data-id="${d.id}" aria-expanded="${open}"><span class="t">${esc(d.naam||'Naamloos domein')}</span><span class="row">${ev?'<span class="chip hot">Evalueren</span>':''}<span class="chip">${esc(d.belegdBij||'niet belegd')}</span></span>${d.doel?`<span class="m">${esc(d.doel)}</span>`:''}</button>${open?`<div class="body"><p class="small mut">Begin met de vijf kernpunten (gemarkeerd met *). Vul de rest aan zodra je het domein beter kent.</p><div class="grid g2b"><div>${fld('Naam','domeinen',d.id,'naam')}${fld('Doel (primaire driver) *','domeinen',d.id,'doel','area','Waarom bestaat dit domein? Welke driver beantwoordt het?')}${fld('Kernverantwoordelijkheden *','domeinen',d.id,'verantwoordelijkheden','area','Wat wordt hier gedaan en besloten?')}${fld('Klanten en wat zij krijgen *','domeinen',d.id,'klanten','area','Voor wie, en wat leveren we op?','style="min-height:56px"')}${fld('Verantwoordelijkheden van de delegator *','domeinen',d.id,'delegatorVerantw','area','Wat doet de delegator: middelen, steun, evaluatie?','style="min-height:56px"')}${fld('Afhankelijkheden','domeinen',d.id,'afhankelijkheden','area','Met wie moet je afstemmen?','style="min-height:56px"')}</div><div>${fld('Randvoorwaarden','domeinen',d.id,'randvoorwaarden','area','Grenzen: budget, beleid, wat niet mag.')}${fld('Externe uitdagingen','domeinen',d.id,'uitdagingen','area','Wat kan tegenzitten?','style="min-height:56px"')}${fld('Middelen','domeinen',d.id,'middelen','area','Tijd, budget, ruimtes, materialen.','style="min-height:56px"')}${fld('Benodigde competenties','domeinen',d.id,'competenties','area','','style="min-height:56px"')}${fld('Metingen en rapportage','domeinen',d.id,'metrics','area','Wat houden we bij en hoe vaak delen we het?','style="min-height:56px"')}<div class="grid g2b">${fld('Gedelegeerd door','domeinen',d.id,'delegator')}${fld('Belegd bij','domeinen',d.id,'belegdBij','text','','list="leden" autocomplete="off"')}</div>${fld('Evaluatiedatum *','domeinen',d.id,'evaluatie','date')}</div></div><div class="row" style="justify-content:flex-end"><button class="b d" data-act="delDom" data-id="${d.id}">Verwijderen</button></div></div>`:''}</article>`}).join('')}</div>`
    :`<div class="empty"><h3>Nog geen domeinen</h3><p>Leg vast wie waarover beslist. Dat voorkomt dat iedereen overal over praat.</p></div>`;
  return `<div class="grid g2">${form}<section><h2>Domeinen van ${esc(cur().naam||'deze kring')}</h2>${list}</section></div>${ledenList()}`;
}

function vKring(){
  const k=cur(),id=S.kring,L=k.leden||[];
  const opts=[['','—'],...L.map(l=>[l,l])];
  const parents=[['','Geen (bovenste kring)'],...kringen().filter(x=>x.id!==id&&!isDescendant(x.id,id)).map(x=>[x.id,x.naam||'Naamloze kring'])];
  const empty=!Object.values(S.drivers).some(d=>inKring(d,id))&&!Object.values(S.domeinen).some(d=>inKring(d,id));
  return `<div class="grid g2b"><div class="card"><h2>Kring: ${esc(k.naam||'naamloos')}</h2>
    ${fld('Naam','kringen',id,'naam','text','',`placeholder="Bijvoorbeeld: ${esc(T('kring'))}"`)}
    <div class="grid g2b">${fld('Soort','kringen',id,'soort','select',soorten(k.soort))}${fld('Bovenliggende kring','kringen',id,'ouder','select',parents)}</div>
    <form id="fLid" class="row" style="align-items:flex-end;margin-bottom:12px"><label class="f" for="lidNaam" style="flex:1;margin:0"><span>Lid toevoegen</span><input id="lidNaam" autocomplete="off" required></label><button class="b">Toevoegen</button></form>
    <div class="chips" style="margin-bottom:16px">${L.length?L.map((l,i)=>`<span class="chip">${esc(l)}<button data-act="delLid" data-i="${i}" aria-label="${esc(l)} verwijderen">×</button></span>`).join(''):'<span class="small mut">Nog geen leden.</span>'}</div>
    <div class="grid g2b">${fld('Facilitator','kringen',id,'facilitator','select',opts)}${fld('Notulist','kringen',id,'notulist','select',opts)}</div>
    ${fld('Vertegenwoordiger','kringen',id,'vertegenwoordiger','select',opts)}
    <p class="small mut">De vertegenwoordiger neemt deel aan het overleg van de bovenliggende kring en brengt drivers en informatie over, in beide richtingen. In S3 kiest de kring de vertegenwoordiger (en andere rollen) via een selectie met consent, voor een afgesproken termijn.${VIEWS.some(v=>v.key==='rollen')?' <a href="#rollen">Kies een rol via selectie</a>.':''}</p>
    ${runHook('kringPanel',k,id)}
    ${id!==HOOFD?`<div class="row" style="justify-content:flex-end">${empty?`<button class="b d" data-act="delKring">Kring verwijderen</button>`:'<span class="small mut">Een kring met drivers of domeinen kan niet verwijderd worden.</span>'}</div>`:''}
  </div>
  <div class="grid" style="align-content:start"><form class="card" id="fKring"><h2>Nieuwe kring</h2><p class="small mut">Bijvoorbeeld ${esc(T('subkring'))}. Je kunt de huidige kring als bovenliggende kring kiezen.</p>
    <label class="f" for="kNaam"><span>Naam</span><input id="kNaam" required autocomplete="off"></label>
    <label class="f" for="kSoort"><span>Soort</span><select id="kSoort">${soorten().map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>
    <label class="f" for="kOuder"><span>Bovenliggende kring</span><select id="kOuder"><option value="">Geen</option>${kringen().map(x=>`<option value="${esc(x.id)}"${x.id===id?' selected':''}>${esc(x.naam||'Naamloze kring')}</option>`).join('')}</select></label>
    <button class="b">Kring aanmaken</button></form>
  <div class="card"><h2>Spiekbrief</h2><dl class="pr">
    <dt>Driver</dt><dd>Wat iemand of een groep beweegt om te reageren: een situatie en waarom die ertoe doet. Wat er nodig is heet de requirement.</dd>
    <dt>Bezwaar</dt><dd>Een argument over een voorstel, besluit of activiteit dat laat zien dat het gevolgen of risico's heeft die de organisatie liever vermijdt, of dat het op een waardevolle manier beter kan.</dd>
    <dt>Zorg</dt><dd>Een aanname die (nog) niet met redenering of genoeg aanwijzingen te onderbouwen is als bezwaar. Bespreek ze na het besluit en bewaar ze bij de evaluatiecriteria.</dd>
    <dt>Voorkeur</dt><dd>“Ik zou het anders doen.” Geen bezwaar: het voorstel hoeft niet ieders favoriet te zijn.</dd>
    <dt>Consent</dt><dd>Goed genoeg voor nu, veilig genoeg om te proberen.</dd>
    <dt>De zeven principes</dt><dd>Effectiviteit, consent, empirisme, continu verbeteren, gelijkwaardigheid, transparantie en verantwoordelijkheid.</dd>
  </dl></div></div></div>`;
}
function isDescendant(a,b){let x=kringOf(a),n=0;while(x&&x.ouder&&n++<50){if(x.ouder===b)return true;x=kringOf(x.ouder)}return false}

function vOrganisatie(){
  return `${window.S3.cirkels?.view()||''}${orgOverview()}
  <p class="small mut" style="margin-top:24px">Soort organisatie: <b>${esc((window.S3TAAL.keuzes.find(k=>k[0]===window.S3TAAL.soort())||['',''])[1])}</b>. De voorbeelden, kringsoorten, rollen en de AI-coach passen zich daaraan aan.${rol()==='beheerder'&&VIEWS.some(v=>v.key==='beheer')?' Wijzigen kan onder <a href="#beheer">Beheer</a>.':''}</p>`;
}
function orgOverview(){
  const all=listDrivers(null);
  const soon=plusDays(30);
  const ev=all.filter(d=>d.status==='besluit'&&d.besluit?.evaluatie&&d.besluit.evaluatie<=soon).sort((a,b)=>String(a.besluit.evaluatie).localeCompare(String(b.besluit.evaluatie)));
  const mv=all.filter(d=>(d.herkomst||[]).length&&d.status!=='klaar');
  const goBtn=d=>`<button class="b o" data-act="goKring" data-id="${esc(d.kring||HOOFD)}">Naar ${esc(kName(d.kring||HOOFD))}</button>`;
  return `<div class="grid g2b" style="margin-top:24px"><section class="card"><h2>Evaluaties, komende 30 dagen</h2>${ev.length?`<div class="tbl"><table class="stack"><thead><tr><th>Besluit</th><th>Kring</th><th>Evaluatie</th><th></th></tr></thead><tbody>${ev.map(d=>`<tr><td>${esc(title(d))}</td><td>${esc(kName(d.kring||HOOFD))}</td><td>${overdue(d)?`<span class="chip crit">${nl(d.besluit.evaluatie)}</span>`:`<span class="chip warn">${nl(d.besluit.evaluatie)}</span>`}</td><td class="na">${goBtn(d)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="mut">Geen evaluaties in de komende 30 dagen.</p>'}</section>
  <section class="card"><h2>Doorgezette drivers</h2>${mv.length?`<div class="tbl"><table class="stack"><thead><tr><th>Driver</th><th>Van, naar</th><th>Nu</th><th></th></tr></thead><tbody>${mv.map(d=>{const h=d.herkomst.slice(-1)[0];return `<tr><td>${esc(title(d))}</td><td>${esc(kName(h.van))}, ${esc(kName(h.naar))}</td><td>${esc(statusLabel(d))}</td><td class="na">${goBtn(d)}</td></tr>`}).join('')}</tbody></table></div>`:'<p class="mut">Er zijn geen openstaande doorgezette drivers.</p>'}</section></div>`;
}
const plusDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return ymd(d)};
/* kleur per kring: vaste volgorde op aanmaak (hoofd eerst), zes kleuren, daarna grijs */
function kSlot(id){const ids=kringIds().filter(x=>x!==HOOFD).sort((a,b)=>String(S.kringen[a]?.gemaakt||'').localeCompare(String(S.kringen[b]?.gemaakt||''))||a.localeCompare(b));const i=id===HOOFD?0:ids.indexOf(id)+1;return i>=0&&i<6?i+1:0}
/* segmentbalk: parts = [[klasse,label,aantal]]; thin = zonder tekst */
function segbar(parts,name,total,thin){
  const tot=total??parts.reduce((a,p)=>a+p[2],0);
  const desc=parts.filter(p=>p[2]).map(p=>p[1]+' '+p[2]).join(', ');
  if(!tot)return `<div class="segbar${thin?' thin':''}" role="img" aria-label="${esc(name)}: nog niets"></div>`;
  return `<div class="segbar${thin?' thin':''}" role="img" aria-label="${esc(name)}: ${esc(desc)}">${parts.filter(p=>p[2]).map(([c,l,n])=>{const pct=n/tot*100;return `<span class="${c}" style="flex:${n} 1 0" title="${esc(l)}: ${n}">${!thin&&pct>=12?n:''}</span>`}).join('')}</div>`+(thin?'':`<ul class="legend" aria-hidden="true">${parts.map(([c,l,n])=>`<li class="${c}">${esc(l)}${n&&n/tot*100>=12?'':` <b>${n}</b>`}</li>`).join('')}</ul>`);
}
const stageBar=(ds,thin)=>{const c={};for(const d of ds)c[d.status||'spanning']=(c[d.status||'spanning']||0)+1;return segbar(STAGES.map(s=>['lg-'+s.k,s.t,c[s.k]||0]),'Drivers per fase',null,thin)};

addView({key:'backlog',label:'Backlog',order:10,render:vBacklog});
addView({key:'overleg',label:'Overleg',order:20,render:vOverleg});
addView({key:'besluiten',label:'Besluiten',order:30,render:vBesluiten});
addView({key:'domeinen',label:'Domeinen',order:40,render:vDomeinen});
addView({key:'kring',label:'Kring',order:60,render:vKring});
addView({key:'organisatie',label:'Organisatie',order:70,render:vOrganisatie});
addView({key:'bronnen',label:'Bronnen en licentie',hidden:true,order:99,render:vBronnen});
function vBronnen(){
  const P=[['Navigate via tension','Spanningen melden en ordenen in de backlog'],['Describe organizational drivers','Driver en requirement'],['Consent decision-making','Het overleg in negen stappen'],['Resolve objections','Bezwaren verwerken met aanpassingen'],['Proposal forming','Voorstel vormen'],['Evaluate and evolve agreements','Besluiten evalueren in zeven stappen'],['Record governance decisions','Het besluitenlogboek'],['Describe deliverables / Clarify domains','Domeinen'],['Circle, Double linking, Representative','Kringen en vertegenwoordigers'],['Role selection','Rollen kiezen'],['Peer review, Development plan','Rolreview'],['Governance backlog, Meeting facilitation','Vergaderingen en agenda']];
  return `<div class="card" style="max-width:820px"><h2>Bronnen en licentie</h2>
  <p>Deze app helpt teams te werken met <b>Sociocratie 3.0 (S3)</b>. De beschrijvingen zijn gebaseerd op de officiële S3-gids: <i>Sociocracy 3.0 – A Practical Guide</i> door Bernhard Bockelbrink, James Priest en Liliana David, beschikbaar via sociocracy30.org.</p>
  <p>Het S3-materiaal is gepubliceerd onder de licentie <b>Creative Commons Naamsvermelding-GelijkDelen 4.0 (CC BY-SA 4.0)</b>. De Nederlandse teksten in deze app zijn eigen bewerkingen en worden onder dezelfde licentie gedeeld.</p>
  <h3>Gebruikte patronen</h3><dl class="pr">${P.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
  <p class="small mut">De app is een hulpmiddel, geen officiële S3-uitgave. Pas de werkwijze aan wat bij jullie organisatie past: S3 is bedoeld om patronen te kiezen die helpen, niet om alles over te nemen.</p></div>`;
}

/* ---------- render ---------- */
/* Navigatie in groepen: één hoofdtab per groep, met subnavigatie boven de pagina. Hashes blijven per view gelijk. */
/* Hoofdmenu: vijf tekstnavigatie-items. Uitleg, Beheer en het account staan als pictogram rechts (zie index.html). */
const GROUPS={
  start:{label:'Overzicht',keys:['overzicht','verslag'],sub:{overzicht:'Overzicht',verslag:'Verslag'}},
  verg:{label:'Vergadering',keys:['agenda','hackathon'],sub:{agenda:'Vergadering',hackathon:'Hackathon'}},
  org:{label:'Organisatie',keys:['organisatie','kring','rollen','domeinen'],sub:{organisatie:'Kaart',kring:'Kring en leden',rollen:'Rollen',domeinen:'Domeinen'}},
  beheer:{label:'Beheer',icon:true,keys:['beheer','beheer-mensen','beheer-gebruikers','beheer-gegevens','beheer-berichten','beheer-coach'],sub:{beheer:'Organisatie','beheer-mensen':'Kringen en mensen','beheer-gebruikers':'Gebruikers','beheer-gegevens':'Gegevens','beheer-berichten':'Berichten','beheer-coach':'Coach'}}};
const lastIn={};
function tabKey(key){const v=VIEWS.find(x=>x.key===key);return v?.tab||key}
function grpOf(key){const k=tabKey(key);return Object.keys(GROUPS).find(g=>GROUPS[g].keys.includes(k))||null}
const grpKeys=g=>GROUPS[g].keys.filter(k=>VIEWS.some(x=>x.key===k&&!x.hidden));
function buildTabs(){
  const seen=new Set(),out=[];
  for(const v of VIEWS){if(v.hidden||v.icon)continue;const g=grpOf(v.key);
    if(g){if(seen.has(g)||GROUPS[g].icon)continue;seen.add(g);const ks=grpKeys(g);out.push(`<a href="#${lastIn[g]||ks[0]}" data-g="${g}" data-v="${ks[0]}">${esc(GROUPS[g].label)}</a>`)}
    else out.push(`<a href="#${v.key}" data-v="${v.key}">${esc(v.label)}</a>`)}
  $('#tabs').innerHTML=out.join('');
  const bh=$('#beheerBtn');if(bh)bh.hidden=!(VIEWS.some(v=>v.key==='beheer')&&rol()==='beheerder');
}
function subnav(key){
  const g=grpOf(key);if(!g)return '';const ks=grpKeys(g);if(ks.length<2)return '';const act=tabKey(key);
  return `<nav class="subnav" aria-label="${esc(GROUPS[g].label)}">${ks.map(k=>`<a href="#${k}"${k===act?' class="on" aria-current="page"':''}>${esc(GROUPS[g].sub[k]||VIEWS.find(x=>x.key===k).label)}</a>`).join('')}</nav>`;
}
function syncTabs(){
  const act=tabKey(S.view),g=grpOf(S.view),t=$('#tabs');if(!t)return;
  let cur=null;
  for(const a of document.querySelectorAll('#tabs a,#tools a[data-v]')){const on=a.dataset.g?a.dataset.g===g:a.dataset.v===act;a.classList.toggle('on',on);if(on){a.setAttribute('aria-current','page');cur=a}else a.removeAttribute('aria-current');if(a.dataset.g)a.setAttribute('href','#'+(lastIn[a.dataset.g]||a.dataset.v))}
  if(cur&&t.scrollWidth>t.clientWidth){const r=cur.getBoundingClientRect(),tr=t.getBoundingClientRect();if(r.left<tr.left+8||r.right>tr.right-8)t.scrollLeft+=r.left-tr.left-(tr.width-r.width)/2}
  fadeTabs();
}
function fadeTabs(){const t=$('#tabs');if(!t)return;const more=t.scrollWidth>t.clientWidth+2;t.classList.toggle('fl',more&&t.scrollLeft>4);t.classList.toggle('fr',more&&t.scrollLeft+t.clientWidth<t.scrollWidth-4)}
function pageBar(v){const sn=subnav(v.key),h=runHook('viewTop',v);return (rol()==='lezer'?'<p class="ro-note" role="note"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span><b>Je kunt alleen lezen.</b> Wil je iets toevoegen of wijzigen? Vraag de beheerder om de rol lid.</span></p>':'')+(sn||h?`<div class="pbar">${sn}${h}</div>`:'')}
/* lezer: geen bewerkknoppen. Alleen acties die niets opslaan blijven bruikbaar. */
const SAFE_ACTS=new Set(['open','openDom','openEval','filter','mine','goKring','ulGa','exBereik','exPeriode','exCopyRich','exCopyMd','exCopyClose','exMd','exHtml','dbAlles','dbKring','dbGa','dbScope','ckWeergave','ckKies','ckBewerk','ckPng','hkTab','agOpenDrv','rlOpen','rlResume','rlBack','rvList','hkGoDrv','bhZoek']);
function guardRO(root){
  if(rol()!=='lezer')return;
  for(const el of root.querySelectorAll('[data-b],form input,form textarea,form select,form button,input[type=file]'))el.disabled=true;
  for(const b of root.querySelectorAll('button[data-act]'))if(!SAFE_ACTS.has(b.dataset.act))b.disabled=true;
}
function pageHead(t,lead,act){return `<div class="ph"><div><h2>${t}</h2>${lead?`<p class="why">${lead}</p>`:''}</div>${act?`<div class="row">${act}</div>`:''}</div>`}
let restore=null;
function focusKey(el){
  if(!el||el===document.body||!$('#main').contains(el))return null;
  if(el.id)return '#'+CSS.escape(el.id);
  const ds=el.dataset||{};if(!ds.act&&!ds.b)return null;
  return (ds.act?`[data-act="${CSS.escape(ds.act)}"]`:`[data-b="${CSS.escape(ds.b)}"]`)+['id','i','v','k'].filter(k=>ds[k]!=null).map(k=>`[data-${k}="${CSS.escape(ds[k])}"]`).join('');
}
function editing(){const a=document.activeElement;return a&&$('#main').contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)}
function render(force){
  if(!started)return;
  syncTabs();
  if(!force&&editing()){pending=true;renderScale();return}
  pending=false;
  const m=$('#main');
  if(S.mode==='connecting'&&!local){m.innerHTML='<p class="mut">Gegevens van je team ophalen…</p>';return}
  const v=VIEWS.find(x=>x.key===S.view)||VIEWS[0];
  try{m.innerHTML=pageBar(v)+v.render()}catch(e){console.error(e);m.innerHTML=`<div class="empty"><h3>Dit onderdeel kon niet worden getoond</h3><p>${esc(e.message)}</p></div>`}
  try{v.after&&v.after(m)}catch(e){console.error(e)}
  guardRO(m);
  renderScale();
  if(restore){const k=restore;restore=null;let el=null;try{el=document.querySelector(k)}catch(e){}
    if(el&&m.contains(el)&&!el.disabled)el.focus({preventScroll:true});else if(document.activeElement===document.body||!document.activeElement)m.focus({preventScroll:true})}
}
document.addEventListener('toggle',e=>{const k=e.target.dataset?.more;if(k&&e.target.isConnected){(S.moreOpen=S.moreOpen||{})[k]=e.target.open}},true);
document.addEventListener('focusout',()=>setTimeout(()=>{if(pending&&!editing())render()},0));

/* ---------- invoer ---------- */
document.addEventListener('input',e=>{
  const el=e.target.closest('[data-b]');if(!el)return;
  const [col,id,p]=el.dataset.b.split('|');const d=getDoc(col,id);if(!d)return;
  setPath(d,p,el.type==='checkbox'?el.checked:el.value);
  if(col==='drivers'&&d.status==='spanning'&&d.situatie?.trim()&&d.behoefte?.trim())d.status='driver';
  if(col==='drivers'&&p==='overleg.voorstel'&&o_lt(d.status,'voorstel'))d.status='voorstel';
  put(col,id,d);renderScale();
  if(col==='drivers')liveOverleg(id);
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='orgSoort'){put('instellingen','org',{...(S.instellingen.org||{}),soort:t.value},true);restore='#orgSoort';t.blur();render(true);flash('De app gebruikt nu woorden voor: '+t.selectedOptions[0].text);return}
  if(t.id==='krSel'){setKring(t.value);return}
  if(t.id==='selDrv'){S.sel=t.value||null;if(S.sel&&S.drivers[S.sel]){ensureLeden(S.drivers[S.sel]);put('drivers',S.sel,S.drivers[S.sel],true)}restore=S.sel?'#ovCard h2':'#selDrv';render(true);return}
  if(t.matches('select[data-b]')){restore=focusKey(t);t.blur();render(true)}
});
document.addEventListener('submit',e=>{
  e.preventDefault();const f=e.target;
  if(SUBMITS[f.id]){SUBMITS[f.id](f,e);return}
  if(f.id==='fNew'){const t=$('#nTxt').value.trim();if(!t)return;const me=$('#nWie').value.trim();if(me&&me!==S.me){S.me=me;savePref()}const id=uid();put('drivers',id,{spanning:t,melder:me,status:'spanning',prio:'middel',gemaakt:today(),kring:S.kring},true);S.open=null;S.justAdded=id;S.filter='';S.mine=false;restore='#nTxt';render(true);flash('Spanning toegevoegd aan de backlog')}
  if(f.id==='fDom'){const n=$('#dNaam').value.trim();if(!n)return;const id=uid();put('domeinen',id,{naam:n,belegdBij:$('#dBij').value.trim(),evaluatie:plusMonths(termijn('domeinMaanden',3)),kring:S.kring},true);S.openDom=id;render(true)}
  if(f.id==='fLid'){const n=$('#lidNaam').value.trim();if(!n)return;const k=curDoc();k.leden=k.leden||[];if(!k.leden.includes(n))k.leden.push(n);put('kringen',S.kring,k,true);render(true);$('#lidNaam')?.focus()}
  if(f.id==='fKring'){const n=$('#kNaam').value.trim();if(!n)return;if(!S.kringen[HOOFD])put('kringen',HOOFD,virtualHoofd(),true);const id=uid();put('kringen',id,{naam:n,soort:$('#kSoort').value,ouder:$('#kOuder').value,leden:[],facilitator:'',notulist:'',vertegenwoordiger:'',gemaakt:today()},true);setKring(id);flash('Kring '+n+' aangemaakt')}
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b||b.tagName==='SELECT')return;
  const act=b.dataset.act,id=b.dataset.id,d=id?S.drivers[id]:null;
  restore=focusKey(b);
  if(act!=='open'&&act!=='mine')S.justAdded=null;
  if(ACTS[act]){const r=ACTS[act](b,e);if(r!==false)render(true);return}
  if(!['del','delDom','delKring'].includes(act))S.armed=null;
  const save=()=>put('drivers',id,d,true);
  switch(act){
  case 'filter':S.filter=S.filter===b.dataset.k?'':b.dataset.k;if(S.view!=='backlog')location.hash='backlog';break;
  case 'open':S.open=S.open===id?null:id;if(S.justAdded===id){S.justAdded=null;restore=`[data-act="open"][data-id="${id}"].head`;setTimeout(()=>document.getElementById('it-'+id)?.scrollIntoView({block:'start'}),0)}break;
  case 'mine':S.mine=!S.mine;S.justAdded=null;break;
  case 'focusNew':e.preventDefault();$('#nTxt')?.focus();return;
  case 'openDom':S.openDom=S.openDom===id?null:id;break;
  case 'openEval':S.openEval=S.openEval===id?null:id;break;
  case 'openFromOverleg':S.open=id;return;
  case 'goKring':setKring(id);location.hash='backlog';return;
  case 'del':{const copy=clone(d);remove('drivers',id);S.open=null;if(S.sel===id)S.sel=null;flash('Driver verwijderd',()=>put('drivers',id,copy,true));break}
  case 'delDom':{const copy=clone(S.domeinen[id]);remove('domeinen',id);flash('Domein verwijderd',()=>put('domeinen',id,copy,true));break}
  case 'delKring':{const kid=S.kring,copy=clone(curDoc()),n=copy.naam;remove('kringen',kid);setKring(HOOFD);flash('Kring '+(n||'')+' verwijderd',()=>{put('kringen',kid,copy,true);setKring(kid)});return}
  case 'delLid':{const k=curDoc(),i=+b.dataset.i,n=k.leden[i];k.leden.splice(i,1);put('kringen',S.kring,k,true);restore='#lidNaam';flash(n+' verwijderd',()=>{const kk=curDoc();kk.leden.splice(i,0,n);put('kringen',S.kring,kk,true)});break}
  case 'close':{const prev=d.status;d.status='klaar';d.gesloten=true;save();flash('Gesloten zonder besluit',()=>{d.status=prev;delete d.gesloten;put('drivers',id,d,true)});break}
  case 'move':{const to=$('#mvK-'+id)?.value;if(!to)return;const note=$('#mvN-'+id)?.value.trim()||'';d.herkomst=d.herkomst||[];d.herkomst.push({van:d.kring||HOOFD,naar:to,datum:today(),notitie:note,door:cur().vertegenwoordiger||''});d.kring=to;if(d.overleg)d.overleg.leden=[];save();S.open=null;flash('Doorgezet naar '+kName(to));break}
  case 'startOverleg':S.sel=id;ensureLeden(d);save();if(location.hash==='#overleg'){restore='#ovCard h2';render(true)}else location.hash='overleg';return;
  case 'syncLeden':{const o=d.overleg=d.overleg||{stap:0,ronde:1};const have=o.leden||[];o.leden=(cur().leden||[]).map(l=>have.find(m=>m.lid===l)||{lid:l});save();if(!(cur().leden||[]).length)flash('Voeg eerst leden toe onder Kring');break}
  case 'stap':{const i=+b.dataset.i;if(i<0||i>LAST)return;const dd=S.drivers[S.sel];if(!dd)return;ensureLeden(dd);const cs=dd.overleg.stap||0;if(i>cs){const why=blocked(dd,i);if(why){flash(why);return}}dd.overleg.stap=i;restore=`.steps [data-i="${i}"]`;
    if(i>=1&&o_lt(dd.status,'voorstel'))dd.status='voorstel';if(i>=4&&o_lt(dd.status,'consent'))dd.status='consent';
    if(i===5&&!dd.overleg.toets)dd.overleg.toets={i:dd.overleg.leden.findIndex(m=>m.keuze==='bezwaar')};
    if(i===LAST){dd.besluit=dd.besluit||{};if(!dd.besluit.tekst)dd.besluit.tekst=dd.overleg.voorstel||'';if(!dd.besluit.evaluatie)dd.besluit.evaluatie=plusMonths(termijn('besluitMaanden',3));if(!dd.besluit.wie)dd.besluit.wie=dd.eigenaar||'';if(!dd.besluit.uitkomst)dd.besluit.uitkomst=dd.uitkomst||'';if(!dd.besluit.criteria)dd.besluit.criteria=dd.criteria||''}
    put('drivers',S.sel,dd,true);window.scrollTo({top:$('main').offsetTop-10});break}
  case 'keuze':{const m=d.overleg.leden[+b.dataset.i];m.keuze=m.keuze===b.dataset.v?'':b.dataset.v;save();break}
  case 'toetsKies':d.overleg.toets={i:+b.dataset.i};save();break;
  case 'toetsJa':{const i=+b.dataset.i,m=d.overleg.leden[i];if(!(m.t1||m.t2||m.t3)){flash('Vink aan wat het argument laat zien, of noteer het als zorg.');return}m.getoetst='bezwaar';d.overleg.toets={i,uitkomst:'bezwaar'};d.overleg.amend={};d.overleg.stap=6;save();window.scrollTo({top:$('main').offsetTop-10});break}
  case 'toetsNee':{const i=+b.dataset.i,m=d.overleg.leden[i];m.keuze='zorg';m.getoetst='zorg';d.overleg.toets=null;const meer=d.overleg.leden.some(x=>x.keuze==='bezwaar');d.overleg.stap=meer?5:4;save();flash(meer?'Genoteerd als zorg. Toets het volgende argument.':'Genoteerd als zorg.');break}
  case 'amendDone':{const o=d.overleg,a=o.amend||{},m=o.leden[o.toets?.i];if(!a.optie){flash('Kies eerst hoe jullie het bezwaar verwerken.');return}if(!a.ok){flash('Check eerst of er bezwaren zijn tegen de aanpassing.');return}
    o.aanpassingen=o.aanpassingen||[];o.aanpassingen.push({lid:m?.lid||'',bezwaar:m?.tekst||'',optie:a.optie,tekst:a.tekst||'',wie:a.wie||'',wanneer:a.wanneer||'',ronde:o.ronde||1});
    o.zorgenEerder=o.zorgenEerder||[];for(const x of o.leden)if(x.keuze==='zorg')o.zorgenEerder.push({lid:x.lid,tekst:x.tekst||'',ronde:o.ronde||1});
    o.ronde=(o.ronde||1)+1;for(const x of o.leden){if(x.keuze==='bezwaar'&&x.tekst)x.vorig=(x.vorig?x.vorig+' | ':'')+x.tekst;x.keuze='';x.tekst='';x.t1=x.t2=x.t3=false;delete x.getoetst}
    o.amend={};o.toets=null;o.stap=4;save();flash('Aanpassing vastgelegd. Ronde '+o.ronde+': signaleer opnieuw.');break}
  case 'bezwaarBesluit':{const nid=uid();put('drivers',nid,{titel:'Bezwaar tegen besluit: '+title(d),spanning:'',situatie:'',status:'spanning',prio:'hoog',kring:d.kring||HOOFD,melder:S.me||'',bezwaarTegen:id,gemaakt:today()},true);S.open=nid;S.justAdded=nid;location.hash='backlog';flash('Bezwaar aangemaakt als nieuwe spanning, gekoppeld aan het besluit.');return}
  case 'evalStap':{const i=+b.dataset.i;if(i<0||i>6)return;d.evalWiz=d.evalWiz||{};d.evalWiz.stap=i;save();restore=`[data-act="evalStap"][data-i="${i}"]`;break}
  case 'evalEinde':case 'evalDone':{const w=d.evalWiz||{};const v=act==='evalEinde'?'beëindigd':(w.keuze||'behouden');
    const note=[w.uitkomsten,w.criteriaGehaald&&('criteria: '+w.criteriaGehaald),w.onbedoeld,w.verbeter,w.vervolg].filter(Boolean).join(' · ');
    d.evaluaties=d.evaluaties||[];d.evaluaties.push({datum:today(),uitkomst:v,notitie:note,details:clone(w)});
    d.versies=d.versies||[];d.versies.push({datum:today(),besluit:clone(d.besluit),situatie:d.situatie||'',behoefte:d.behoefte||'',uitkomst:d.uitkomst||''});
    delete d.evalWiz;
    if(v==='behouden')d.besluit.evaluatie=w.volgende||plusMonths(termijn('besluitMaanden',3));
    if(v==='beëindigd'){d.status='klaar';d.gearchiveerd=today()}
    if(v==='aanpassen'){d.status='voorstel';d.overleg={stap:1,ronde:1,v2:true,doel:{helder:true,organisatie:true,relevant:true,passend:true},voorstel:d.besluit.tekst||'',leden:(cur().leden||[]).map(l=>({lid:l}))};d.besluit={...d.besluit,datum:''};S.sel=id}
    save();S.openEval=null;if(v==='aanpassen'){location.hash='overleg';flash('Evaluatie vastgelegd. Werk het voorstel bij en vraag consent.');return}flash(v==='beëindigd'?'Besluit beëindigd en gearchiveerd':'Evaluatie vastgelegd');break}
  case 'nieuweRonde':{const o=d.overleg;o.zorgenEerder=o.zorgenEerder||[];for(const m of o.leden)if(m.keuze==='zorg')o.zorgenEerder.push({lid:m.lid,tekst:m.tekst||'',ronde:o.ronde||1});o.ronde=(o.ronde||1)+1;for(const m of o.leden){if(m.keuze==='bezwaar'&&m.tekst)m.vorig=(m.vorig?m.vorig+' | ':'')+m.tekst;m.keuze='';m.tekst='';m.aanpassing=''}o.stap=4;save();flash('Ronde '+o.ronde+': vraag opnieuw om consent');break}
  case 'besluit':{if(blocked(d,LAST)||!String(d.besluit?.tekst||'').trim()){flash(blocked(d,LAST)||'Vul de besluittekst in');return}d.besluit.zorgen=allZorgen(d);d.besluit.aanpassingen=d.overleg.aanpassingen||[];d.besluit.datum=today();d.status='besluit';save();S.sel=null;runHook('besluitGenomen',{id,...d});location.hash=Object.values(S.overleggen||{}).some(o=>o.status==='bezig'&&inKring(o))?'agenda':'besluiten';flash('Besluit vastgelegd. Evaluatie op '+nl(d.besluit.evaluatie));return}
  case 'eval':{const v=b.dataset.v;d.evaluaties=d.evaluaties||[];d.evaluaties.push({datum:today(),uitkomst:v,notitie:d.evalNotitie||''});d.evalNotitie='';
    if(v==='behouden')d.besluit.evaluatie=plusMonths(termijn('besluitMaanden',3));
    if(v==='beëindigd')d.status='klaar';
    if(v==='aanpassen'){d.status='voorstel';d.overleg={stap:1,ronde:1,voorstel:d.besluit.tekst||'',leden:(cur().leden||[]).map(l=>({lid:l}))};d.besluit={...d.besluit,datum:''};S.sel=id}
    save();S.openEval=null;if(v==='aanpassen'){location.hash='overleg';return}flash('Evaluatie vastgelegd');break}
  case 'seed':seed();break;
  case 'takeVoorstel':d.overleg.voorstel=S.aiOut['vs-'+id];delete S.aiOut['vs-'+id];if(o_lt(d.status,'voorstel'))d.status='voorstel';save();break;
  case 'aiDriver':aiDriver(id);return;
  case 'aiVoorstel':aiVoorstel(id);return;
  case 'aiBezwaar':aiBezwaar(id,+b.dataset.i);return;
  default:return;
  }
  render(true);
});

/* ---------- coach (Claude) ---------- */
async function ask(key,prompt){
  if(!ai)return null;
  S.busy[key]=true;render(true);
  try{
    let v;
    if(typeof ai.json==='function')v=await ai.json(prompt);
    else{const r=await ai(prompt);const m=(r.text||'').match(/\{[\s\S]*\}/);v=m?JSON.parse(m[0]):null}
    return v;
  }catch(e){
    if(e?.code==='not_granted'){ai=null;flash('De coach is niet beschikbaar')}
    else if(e?.code==='rate_limited')flash('De coach is even overbelast. Probeer het zo opnieuw.');
    else flash('De coach gaf geen antwoord');
    return null;
  }finally{delete S.busy[key]}
}
async function aiDriver(id){
  const d=S.drivers[id];const k='drv-'+id;
  const v=await ask(k,`Je bent een ervaren coach in Sociocratie 3.0. Zet de spanning hieronder om in een driver volgens S3: beschrijf de situatie en waarom die ertoe doet (de driver), en apart wat er nodig is (de requirement), nog zonder oplossing. Schrijf in helder, kort Nederlands, zonder jargon.
Antwoord uitsluitend met JSON in deze vorm:
{"titel":"korte titel, max 8 woorden","situatie":"wat er feitelijk gebeurt","effect":"het gevolg voor team of organisatie","impact":"waarom het relevant is voor de organisatie","behoefte":"wat er nodig is (requirement), zonder oplossing","uitkomst":"beoogde waarneembare uitkomst","tip":"één zin coachingtip voor het team"}
Spanning: ${JSON.stringify(d.spanning||'')}
${d.situatie?'Huidige situatie-tekst: '+JSON.stringify(d.situatie):''}`);
  const dd=S.drivers[id];
  if(v&&dd){for(const f of ['titel','situatie','effect','behoefte','impact','uitkomst'])if(typeof v[f]==='string'&&v[f].trim())dd[f]=v[f].trim();
    if(dd.status==='spanning'&&dd.situatie&&dd.behoefte)dd.status='driver';
    S.aiOut[k]=typeof v.tip==='string'?'AI-coach: '+v.tip+' Controleer de tekst en pas aan waar nodig.':'Controleer de tekst en pas aan waar nodig.';
    put('drivers',id,dd,true)}
  render(true);
}
async function aiVoorstel(id){
  const d=S.drivers[id];const k='vs-'+id;
  const v=await ask(k,`Je bent een coach in Sociocratie 3.0. Schets een eerste, eenvoudig voorstel dat reageert op de driver hieronder. Het moet "goed genoeg voor nu en veilig genoeg om te proberen" zijn: concreet, klein, met wie waarvoor verantwoordelijk is, binnen welke termijn, een evaluatiedatum en waaraan je ziet dat het werkt. Max 90 woorden, Nederlands.
Antwoord uitsluitend met JSON: {"voorstel":"..."}
Driver: situatie ${JSON.stringify(d.situatie||d.spanning||'')}; effect ${JSON.stringify(d.effect||'')}; wat nodig is ${JSON.stringify(d.behoefte||'')}; beoogde uitkomst ${JSON.stringify(d.uitkomst||'')}.`);
  if(v&&typeof v.voorstel==='string')S.aiOut[k]=v.voorstel.trim();
  render(true);
}
async function aiBezwaar(id,i){
  const d=S.drivers[id];const m=d.overleg.leden[i];const k='bz-'+id+'-'+i;
  const v=await ask(k,`Je bent een facilitator in Sociocratie 3.0. Toets of het argument hieronder een bezwaar is volgens S3: een argument dat laat zien dat het voorstel ongewijzigd leidt tot gevolgen of risico's die de organisatie liever vermijdt, of dat er een waardevolle manier is om het beter te doen. Kan het argument (nog) niet met redenering of genoeg aanwijzingen worden onderbouwd, dan is het een zorg. Persoonlijke smaak is een voorkeur. Wees mild en concreet. Nederlands.
Antwoord uitsluitend met JSON: {"oordeel":"bezwaar|zorg|voorkeur|onduidelijk","uitleg":"max 2 zinnen","vraag":"één verhelderende vraag die de facilitator kan stellen","aanpassing":"als het een bezwaar is: een mogelijke aanpassing van het voorstel, anders leeg"}
Driver: situatie ${JSON.stringify(d.situatie||d.spanning||'')}; wat nodig is ${JSON.stringify(d.behoefte||'')}
Voorstel: ${JSON.stringify(d.overleg.voorstel||'')}
Inbreng: ${JSON.stringify(m.tekst||'')}`);
  if(v)S.aiOut[k]=`<p><b>Waarschijnlijk: ${esc(v.oordeel||'onduidelijk')}.</b> ${esc(v.uitleg||'')}</p>${v.vraag?`<p><b>Vraag:</b> ${esc(v.vraag)}</p>`:''}${v.aanpassing?`<p><b>Mogelijke aanpassing:</b> ${esc(v.aanpassing)}</p>`:''}<p class="small mut">Advies van de coach. De groep beslist.</p>`;
  render(true);
}

/* ---------- voorbeelden ---------- */
function seed(){
  const [a,b]=T('seed');
  const ex=[
    {titel:a[0],spanning:a[1],situatie:a[2],effect:a[3],behoefte:a[4],impact:a[5],status:'driver',prio:'hoog',melder:'Voorbeeld'},
    {titel:'Overleg loopt structureel uit',spanning:'Ons teamoverleg loopt bijna altijd uit en we komen niet aan de belangrijke punten toe.',status:'spanning',prio:'middel',melder:'Voorbeeld'},
    {titel:b[0],spanning:b[1],situatie:b[2],effect:b[3],behoefte:b[4],status:'besluit',prio:'middel',melder:'Voorbeeld',
      besluit:{tekst:b[5],datum:today(),evaluatie:today(),wie:'Voorbeeld',criteria:'Minder dan 2 klachten per maand hierover.'}}];
  for(const x of ex)put('drivers',uid(),{...x,gemaakt:today(),kring:S.kring},true);
  flash('Drie voorbeelden geladen. Verwijder ze wanneer je wilt.');
}

/* ---------- start ---------- */
function goLocal(){
  local=true;S.mode='local';
  try{const o=JSON.parse(localStorage.getItem(LK)||'null');if(o){for(const c of cols)S[c]=o[c]||{};S.team=normTeam(o.team)}}catch(e){}
  setStatus('<b>Alleen in deze browser</b> · gedeelde opslag niet beschikbaar');
  render(true);
}
document.addEventListener('s3user',()=>{document.body.classList.toggle('ro',rol()==='lezer');if(started){buildTabs();render(true)}});
function route(){const h=location.hash.slice(1);S.view=VIEWS.some(v=>v.key===h)?h:VIEWS.some(v=>v.key==='overzicht')?'overzicht':'backlog';const g=grpOf(S.view);if(g)lastIn[g]=tabKey(S.view);render(true)}
function start(){
  if(started)return;started=true;
  const ov=VIEWS.find(v=>v.key==='overleg');if(ov&&VIEWS.some(v=>v.key==='agenda')){ov.hidden=true;ov.tab='agenda'}
  document.body.classList.toggle('ro',rol()==='lezer');
  buildTabs();
  $('#tabs').addEventListener('scroll',fadeTabs,{passive:true});window.addEventListener('resize',fadeTabs);
  const mb=$('#meetBtn');
  const setMeet=on=>{S.meet=on;document.body.classList.toggle('meet',on);mb.setAttribute('aria-pressed',String(on));const l=on?'Vergaderweergave sluiten (Esc)':'Vergaderweergave: grote tekst voor op een scherm';mb.setAttribute('aria-label',l);mb.dataset.tip=l;savePref()};
  mb.addEventListener('click',()=>setMeet(!S.meet));
  // Smal scherm: pictogrammen naar de kop, zodat de vijf tabs de hele breedte krijgen. In de vergaderweergave blijven ze in de balk (de kop is dan verborgen).
  const mq=matchMedia('(max-width:600px)');
  const placeTools=()=>{const t=$('#tools'),h=$('header .top h1'),w=$('nav .wrap');if(!t||!h||!w)return;const head=mq.matches&&!S.meet;
    if(head&&t.previousElementSibling!==h)h.after(t);else if(!head&&t.parentElement!==w)w.append(t);t.classList.toggle('in-head',head);fadeTabs()};
  mq.addEventListener('change',placeTools);
  mb.addEventListener('click',placeTools);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setTimeout(placeTools,0)});
  placeTools();
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.meet&&!e.target.closest('input,textarea,select'))setMeet(false)});
  if(S.meet)setMeet(true);
  placeTools();
  window.addEventListener('hashchange',()=>{route();const h=$('header')?.offsetHeight||0;if(window.scrollY>h)window.scrollTo({top:h})});
  route();
  (async()=>{
    if(!window.claude?.use){goLocal();return}
    window.claude.use('sample').then(s=>{if(s){ai=s;render()}}).catch(()=>{});
    const slow=setTimeout(()=>{if(S.mode==='connecting')setStatus('Verbinden duurt langer dan normaal…')},10000);
    let d=null;try{d=await window.claude.use('db')}catch(e){}
    if(!d){clearTimeout(slow);goLocal();return}
    db=d;
    const err=e=>{clearTimeout(slow);setStatus('<b>Kan gegevens niet laden</b> · '+esc(e?.message||'onbekende fout'))};
    const nodig=new Set(['drivers','kringen']);
    const klaar=c=>{nodig.delete(c);if(!nodig.size&&S.mode==='connecting'){clearTimeout(slow);S.mode='db';setStatus(window.S3DEMO?'<b>Demo</b> · er wordt niets bewaard':'<b>Gedeeld met je team</b> · wijzigingen worden automatisch opgeslagen')}};
    // Pas tonen als ook de kringen er zijn; anders valt de gekozen kring terug op de eerste.
    db.collection('drivers').onSnapshot(snap=>{apply('drivers',snap);klaar('drivers');render()},err);
    for(const c of cols.filter(c=>c!=='drivers'))db.collection(c).onSnapshot(snap=>{apply(c,snap);klaar(c);render()},err);
    db.doc('team/info').onSnapshot(snap=>{S.team=normTeam(snap.exists?snap.data():{});render()},err);
  })();
}

window.S3={
  state:S,start,render,addView,on,onSubmit,hook,runHook,subscribe,
  get ai(){return ai},ask,
  data:{cols,put,remove,getDoc,cur,curDoc,kringen,kringOf,kName,setKring,listDrivers,drivers:sorted,inKring,ensureLeden,blocked,consentOK,allZorgen,HOOFD,get mode(){return S.mode}},
  rol,canWrite,
  util:{termijn,pageHead,kSlot,segbar,stageBar,$,esc,uid,today,ymd,plusMonths,plusDays,parse,nl,clone,fld,flash,title,stageOf,statusLabel,statement,overdue,ledenList,focusKey,STAGES,STEPS,PRIO}
};
}
