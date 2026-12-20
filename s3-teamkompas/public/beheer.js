/* Beheer (#beheer, #beheer-mensen, #beheer-gebruikers, #beheer-gegevens, #beheer-berichten, #beheer-coach) en Mijn account (#account).
   Alleen beheerders zien Beheer. Zelf gehost (Docker) met accounts komen gebruikers en coachstatus van de server;
   op claude.ai, in de demo en in alleen-deze-browser regelt het platform de toegang en vervallen die delen. */
{
const S3=window.S3;
if(S3){
const S=S3.state,D=S3.data,{esc,flash,pageHead,fld,clone,nl,$}=S3.util;
const T=window.S3TAAL.T;
const B={q:'',ren:null,renTo:'',pw:null,users:null,uErr:'',uBusy:false,armed:null,status:null,sErr:'',wipe:'',me:{}};
const accounts=()=>!!(window.S3AUTH&&window.S3USER);
const isAdmin=()=>S3.rol()==='beheerder';
const ROLLEN=[['beheerder','Beheerder','Kan alles: ook instellingen, accounts, back-ups en wissen.'],['lid','Lid','Kan alles lezen en meewerken: spanningen, overleggen, besluiten, rollen.'],['lezer','Lezer','Kan alles lezen, maar niets wijzigen.']];
const rolNaam=r=>(ROLLEN.find(x=>x[0]===r)||['',r])[1];
const where=()=>window.S3DEMO?'demo':!window.S3LOCAL?'claude':D.mode==='local'?'browser':accounts()?'server':'browser';

const css=document.createElement('style');
css.textContent=`
.bh-grid{display:grid;gap:20px;grid-template-columns:minmax(0,1fr)}
@media(min-width:960px){.bh-grid.two{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
.bh-num{display:grid;gap:0 16px;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr))}
.bh-num input{max-width:9em}
.bh-prev{background:var(--soft);border-radius:10px;padding:12px 14px;font-size:15px}
.bh-prev p{margin:0 0 4px}
.bh-roles{list-style:none;margin:0 0 6px;padding:0;display:grid;gap:6px}
.bh-roles li{font-size:15px}
.bh-roles b{display:inline-block;min-width:6.5em}
.bh-pw{border:2px solid var(--accbg);border-radius:12px;padding:14px 16px;margin:0 0 18px;background:var(--soft)}
.bh-pw code{display:inline-block;font:500 22px/1.3 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.04em;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:6px 12px;margin:6px 0 10px;user-select:all;overflow-wrap:anywhere}
.bh-users td{vertical-align:middle}
.bh-users select{min-width:9em;width:auto}
.bh-users .row{flex-wrap:wrap;justify-content:flex-end}
.bh-users td.na{width:1%;white-space:nowrap}
@media(max-width:900px){.bh-users td.na{white-space:normal;width:auto}.bh-users .row{justify-content:flex-start}}
.bh-person{border-top:1px solid var(--line);padding:12px 0;display:grid;gap:6px 16px;grid-template-columns:minmax(0,1fr) auto;align-items:start}
.bh-person:first-child{border-top:0}
.bh-person .chips{display:flex;flex-wrap:wrap;gap:6px}
.bh-person .row{justify-content:flex-end}
.bh-ren{grid-column:1/-1;background:var(--soft);border-radius:10px;padding:12px 14px}
@media(max-width:600px){.bh-person{grid-template-columns:minmax(0,1fr)}.bh-person .row{justify-content:flex-start}}
.bh-danger{border-color:var(--critfg)}
.bh-danger h2{color:var(--critfg)}
.bh-stat{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 12px;font-size:17px}
.bh-env{font:15px/1.5 ui-monospace,Menlo,Consolas,monospace;background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin:8px 0 12px;white-space:pre-wrap;overflow-wrap:anywhere}
.bh-note{border-left:4px solid var(--viz);background:var(--soft);border-radius:0 10px 10px 0;padding:12px 14px;margin:0 0 16px}
.bh-note p{margin:0 0 6px}.bh-note p:last-child{margin:0}
.chip.warnc{border-color:var(--warnfg);color:var(--warnfg)}
.bh-msg{border-top:1px solid var(--line);padding:14px 0}
.bh-msg:first-child{border-top:0}
.bh-msg h3{margin:0;font-size:18px}
.bh-msg.nieuw h3{font-weight:700}
.bh-vraag{white-space:pre-wrap;background:var(--soft);border-radius:10px;padding:10px 14px;margin:8px 0 10px;overflow-wrap:anywhere}
.chip.critc{border-color:var(--critfg);color:var(--critfg)}
`;
document.head.append(css);

/* ---------- algemeen ---------- */
const gate=()=>isAdmin()?'':`<div class="empty"><h3>Alleen voor beheerders</h3><p>Je bent ingelogd als ${esc(rolNaam(S3.rol()).toLowerCase())}. Instellingen, accounts en back-ups regelt de beheerder.</p><p><a href="#overzicht">Naar het overzicht</a></p></div>`;
const orgNaam=()=>String(S.instellingen.org?.naam||'').trim()||String(D.kringOf(D.HOOFD)?.naam||'').trim();
function ensureOrg(){if(!S.instellingen.org)S.instellingen.org={}} // alleen lokaal; schrijven gebeurt pas bij invoer
// Naam van de organisatie in de titel van het tabblad.
S3.hook('viewTop',()=>{const n=String(S.instellingen.org?.naam||'').trim();const t=n?n+' · S3 Teamkompas':'S3 Teamkompas';if(document.title!==t)document.title=t;return ''});
function platformNote(){
  const w=where();
  const txt={claude:'<p><b>Toegang regelt claude.ai.</b> Iedereen met wie je deze app deelt, kan alles lezen en wijzigen.</p><p>Accounts met een rol per persoon (beheerder, lid, lezer) zijn er in de zelf-gehoste versie, die je met Docker op een eigen server draait. Zie de README.</p>',
    demo:'<p><b>Dit is de demo.</b> Er zijn geen accounts en er wordt niets bewaard.</p><p>In de zelf-gehoste versie (Docker) log je in met een eigen account en heeft iedereen een rol: beheerder, lid of lezer.</p>',
    browser:'<p><b>De app bewaart nu alleen in deze browser.</b> Er zijn geen accounts.</p><p>Met de meegeleverde server (Docker) delen collega\'s dezelfde gegevens en log je in met een eigen account met een rol: beheerder, lid of lezer.</p>'}[w];
  return txt?`<div class="bh-note" role="note">${txt}</div>`:'';
}

/* ---------- Organisatie ---------- */
function vOrg(){
  const g=gate();if(g)return g;
  ensureOrg();
  const soortSel=`<label class="f" for="orgSoort"><span>Soort organisatie</span><em>Bepaalt de woorden, de voorbeelden, de kringsoorten, de voorbeeldrollen en de AI-coach. Geldt voor iedereen.</em><select id="orgSoort">${window.S3TAAL.keuzes.map(([v,t])=>`<option value="${v}"${v===window.S3TAAL.soort()?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const prev=`<div class="bh-prev" aria-live="polite"><p class="small mut">Zo klinkt de app nu</p><p><b>Voorbeeldspanning:</b> “${esc(T('spanning'))}”</p><p><b>Kringsoorten:</b> ${esc(T('soorten').map(x=>x[1]).join(', '))}</p><p><b>Verslag voor:</b> ${esc(T('lezers'))}</p></div>`;
  const num=(label,k,def,help)=>fld(label,'instellingen','org',k,'number',help,`min="1" max="60" step="1" inputmode="numeric" placeholder="${def}"`);
  return `${pageHead('Organisatie','Instellingen die voor iedereen in de app gelden.')}
  <div class="bh-grid two"><section class="card"><h2>Naam en soort</h2>
    ${fld('Naam van de organisatie','instellingen','org','naam','text','Staat in de titel van het tabblad en wordt gevraagd als bevestiging bij alles wissen.',`maxlength="80" autocomplete="organization" placeholder="${esc(D.kringOf(D.HOOFD)?.naam||'Bijvoorbeeld: Waterkant Fietsen')}"`)}
    ${soortSel}${prev}</section>
  <section class="card"><h2>Standaardtermijnen</h2><p class="small mut">In maanden. De app vult deze termijnen voor bij nieuwe besluiten, domeinen en rolselecties. Per besluit, domein of rol kun je altijd een andere datum kiezen.</p>
    <div class="bh-num">${num('Evaluatie van een besluit','besluitMaanden',3,'Standaard 3.')}${num('Evaluatie van een domein','domeinMaanden',3,'Standaard 3.')}${num('Termijn van een rol','rolMaanden',12,'Standaard 12.')}</div>
    <p class="small mut">Leeg of ongeldig betekent: de standaardwaarde.</p></section></div>`;
}

/* ---------- Kringen en mensen ---------- */
const FUN={facilitator:'facilitator',notulist:'notulist',vertegenwoordiger:'vertegenwoordiger'};
function people(){
  const m=new Map();
  const add=n=>{n=String(n||'').trim();if(!n)return null;if(!m.has(n))m.set(n,{naam:n,kringen:[],functies:[],rollen:[]});return m.get(n)};
  for(const k of D.kringen()){for(const l of k.leden||[])add(l)?.kringen.push(k);for(const f in FUN)if(k[f])add(k[f])?.functies.push([f,k])}
  for(const [id,r] of Object.entries(S.rollen||{}))if(r&&r.houder)add(r.houder)?.rollen.push({id,...r});
  return [...m.values()].sort((a,b)=>a.naam.localeCompare(b.naam,'nl'));
}
// Een naam overal vervangen: alleen waarden die precies gelijk zijn, niet de namen van kringen, rollen en domeinen zelf.
const SKIP_TOP=new Set(['naam','titel','kring','ouder','rol','id','gemaakt','status']);
const SKIP_ANY=new Set(['kring','van','naar','ouder','rol','datum']);
function swap(v,a,b,top,cnt){
  if(typeof v==='string'){if(v===a){cnt.n++;return b}return v}
  if(Array.isArray(v))return v.map(x=>swap(x,a,b,false,cnt));
  if(v&&typeof v==='object'){const o={};for(const [k,x] of Object.entries(v))o[k]=(top&&SKIP_TOP.has(k))||SKIP_ANY.has(k)?x:swap(x,a,b,false,cnt);return o}
  return v;
}
const scanCols=()=>D.cols.filter(c=>c!=='instellingen'&&S[c]&&typeof S[c]==='object');
function renamePlan(a,b){
  D.getDoc('kringen',D.HOOFD); // de eerste kring bestaat soms nog niet als document
  const out=[];let total=0;
  for(const c of scanCols())for(const [id,doc] of Object.entries(S[c])){
    const cnt={n:0},nd=swap(doc,a,b,true,cnt);
    if(cnt.n){if(c==='kringen'&&Array.isArray(nd.leden))nd.leden=[...new Set(nd.leden)];out.push([c,id,clone(doc),nd]);total+=cnt.n}
  }
  return {out,total};
}
function rename(a,b){
  const {out,total}=renamePlan(a,b);
  for(const [c,id,,nd] of out)D.put(c,id,nd,true);
  if(S.me===a)S.me=b;
  flash(`${a} heet nu ${b} (${total} ${total===1?'plek':'plekken'})`,()=>{for(const [c,id,old] of out)D.put(c,id,clone(old),true)});
}
function removeFromAll(n){
  D.getDoc('kringen',D.HOOFD);
  const old=[];
  for(const [id,k] of Object.entries(S.kringen)){
    const hit=(k.leden||[]).includes(n)||Object.keys(FUN).some(f=>k[f]===n);if(!hit)continue;
    old.push([id,clone(k)]);
    const nk=clone(k);nk.leden=(nk.leden||[]).filter(l=>l!==n);for(const f in FUN)if(nk[f]===n)nk[f]='';
    D.put('kringen',id,nk,true);
  }
  flash(`${n} is uit ${old.length} ${old.length===1?'kring':'kringen'} gehaald`,()=>{for(const [id,k] of old)D.put('kringen',id,clone(k),true)});
}
function personHtml(p){
  const on=B.ren===p.naam;
  const kChips=p.kringen.map(k=>`<span class="chip"><span class="kdot kc${S3.util.kSlot(k.id)}" aria-hidden="true"></span>${esc(k.naam||'Naamloze kring')}</span>`).join('');
  const fChips=p.functies.map(([f,k])=>`<span class="chip">${esc(FUN[f])} ${esc(k.naam||'')}</span>`).join('');
  const rChips=p.rollen.map(r=>`<span class="chip hot">rol: ${esc(r.naam||'Naamloze rol')}</span>`).join('');
  let ren='';
  if(on){
    const to=B.renTo.trim(),plan=to&&to!==p.naam?renamePlan(p.naam,to):null,exists=to&&to!==p.naam&&people().some(x=>x.naam===to);
    ren=`<form class="bh-ren" id="fRen"><label class="f" for="renTo"><span>Nieuwe naam voor ${esc(p.naam)}</span><input id="renTo" value="${esc(B.renTo)}" autocomplete="off" maxlength="80" required></label>
      <p class="small" id="renInfo" aria-live="polite">${plan?`Wordt op ${plan.total} ${plan.total===1?'plek':'plekken'} aangepast: in kringen, rollen, drivers, besluiten en overleggen.${exists?` <b>${esc(to)} bestaat al: de twee worden samengevoegd.</b>`:''}`:'Typ de nieuwe naam.'}</p>
      <div class="row"><button class="b a">Overal wijzigen</button><button type="button" class="b o" data-act="bhRenStop">Annuleren</button></div></form>`;
  }
  return `<div class="bh-person"><div><p style="margin:0 0 6px"><b>${esc(p.naam)}</b> <span class="small mut">${p.kringen.length} ${p.kringen.length===1?'kring':'kringen'}${p.rollen.length?`, ${p.rollen.length} ${p.rollen.length===1?'rol':'rollen'}`:''}</span></p><div class="chips">${kChips}${fChips}${rChips}</div></div>
    <div class="row">${on?'':`<button type="button" class="b o" data-act="bhRen" data-n="${esc(p.naam)}" aria-label="Naam van ${esc(p.naam)} wijzigen">Naam wijzigen</button>`}${p.kringen.length||p.functies.length?`<button type="button" class="b d" data-act="bhOut" data-n="${esc(p.naam)}" aria-label="${esc(p.naam)} uit alle kringen halen">Uit alle kringen</button>`:''}</div>${ren}</div>`;
}
function peopleList(){
  const q=B.q.trim().toLowerCase(),all=people(),list=q?all.filter(p=>p.naam.toLowerCase().includes(q)):all;
  if(!all.length)return '<p class="mut">Nog geen mensen. Voeg leden toe aan een kring.</p>';
  if(!list.length)return `<p class="mut">Niemand gevonden met “${esc(B.q)}”.</p>`;
  return list.map(personHtml).join('');
}
function vMensen(){
  const g=gate();if(g)return g;
  const ks=D.kringen();
  const kt=`<div class="tbl"><table class="stack"><thead><tr><th>Kring</th><th>Soort</th><th>Bovenliggend</th><th>Leden</th><th>Facilitator</th><th>Vertegenwoordiger</th><th></th></tr></thead><tbody>${ks.map(k=>`<tr><td><span class="kdot kc${S3.util.kSlot(k.id)}" aria-hidden="true"></span><b>${esc(k.naam||'Naamloze kring')}</b></td><td>${esc(window.S3TAAL.soortNaam(k.soort)||'—')}</td><td>${k.ouder?esc(D.kName(k.ouder)):'—'}</td><td>${(k.leden||[]).length}</td><td>${esc(k.facilitator||'—')}</td><td>${esc(k.vertegenwoordiger||'—')}</td><td class="na"><button type="button" class="b o" data-act="bhKring" data-id="${esc(k.id)}" aria-label="${esc(k.naam||'Kring')} bewerken">Bewerken</button></td></tr>`).join('')}</tbody></table></div>`;
  const n=people().length;
  return `${pageHead('Kringen en mensen','Alle kringen, leden en rollen op één plek. Een naam wijzigen of iemand uit alle kringen halen doe je hier in één keer.')}
  <div class="grid"><section class="card"><div class="row sp"><h2 style="margin:0">Kringen <span class="small mut">${ks.length}</span></h2><a href="#kring">Nieuwe kring maken</a></div>${kt}</section>
  <section class="card"><h2>Mensen <span class="small mut">${n}</span></h2><p class="small mut">Iedereen die lid is van een kring, een kringfunctie heeft of een rol houdt. Haal je iemand uit alle kringen, dan blijven rollen en eerdere besluiten staan.</p>
    <label class="f" for="bhZoek" style="max-width:420px"><span>Zoek een persoon</span><input id="bhZoek" type="search" value="${esc(B.q)}" autocomplete="off"></label>
    <div id="bhPeople">${peopleList()}</div></section></div>`;
}
document.addEventListener('input',e=>{
  if(e.target.id==='bhZoek'){B.q=e.target.value;const el=$('#bhPeople');if(el)el.innerHTML=peopleList()}
  if(e.target.id==='renTo'){B.renTo=e.target.value;const p=people().find(x=>x.naam===B.ren);const info=$('#renInfo');if(p&&info){const tmp=document.createElement('div');tmp.innerHTML=personHtml(p);info.innerHTML=tmp.querySelector('#renInfo').innerHTML}}
});
S3.on('bhKring',b=>{D.setKring(b.dataset.id);location.hash='kring';return false});
S3.on('bhRen',b=>{B.ren=b.dataset.n;B.renTo=b.dataset.n;setTimeout(()=>{const i=$('#renTo');if(i){i.focus();i.select()}},0)});
S3.on('bhRenStop',()=>{const n=B.ren;B.ren=null;setTimeout(()=>document.querySelector(`[data-act="bhRen"][data-n="${CSS.escape(n||'')}"]`)?.focus(),0)});
S3.on('bhOut',b=>{removeFromAll(b.dataset.n)});
S3.onSubmit('fRen',()=>{const a=B.ren,to=B.renTo.replace(/\s+/g,' ').trim();if(!a||!to)return;if(to===a){B.ren=null;S3.render(true);return}B.ren=null;rename(a,to);S3.render(true)});

/* ---------- Gebruikers ---------- */
async function loadUsers(){
  if(B.uBusy)return;B.uBusy=true;
  try{B.users=(await window.S3AUTH.api('users')).users;B.uErr=''}catch(e){B.uErr=e.message}
  B.uBusy=false;S3.render(true);
}
const ago=s=>{if(!s)return 'nog niet';const d=new Date(s);return d.toLocaleDateString('nl-NL',{day:'numeric',month:'short',year:'numeric'})+', '+d.toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})};
function vGebruikers(){
  const g=gate();if(g)return g;
  const head=pageHead('Gebruikers','Wie mag inloggen, en wat mag die persoon.');
  const roles=`<ul class="bh-roles">${ROLLEN.map(([,n,t])=>`<li><b>${n}</b> ${esc(t)}</li>`).join('')}</ul>`;
  if(!accounts())return `${head}${platformNote()}<section class="card"><h2>De drie rollen in de zelf-gehoste versie</h2>${roles}</section>`;
  if(B.users===null&&!B.uErr){loadUsers();return `${head}<p class="mut">Accounts ophalen…</p>`}
  const me=window.S3USER.email;
  const pw=B.pw?`<div class="bh-pw" role="status" tabindex="-1" id="bhPw"><p><b>${B.pw.nieuw?'Account gemaakt':'Nieuw wachtwoord'} voor ${esc(B.pw.naam)}</b> (${esc(B.pw.email)})</p><p class="small">Eenmalig wachtwoord. Je ziet het maar één keer. Geef het liefst mondeling of via een ander kanaal door dan het e-mailadres. Bij het inloggen kiest ${esc(B.pw.naam)} meteen een eigen wachtwoord.</p>
    <code id="bhPwCode">${esc(B.pw.wachtwoord)}</code><div class="row"><button type="button" class="b o" data-act="bhPwCopy">Kopiëren</button><button type="button" class="b" data-act="bhPwDone">Klaar, verbergen</button></div></div>`:'';
  const rows=(B.users||[]).map(u=>{
    const self=u.email===me,armed=B.armed===u.id;
    const st=!u.actief?'<span class="chip critc">Uit</span>':u.wachtwoordWijzigen?'<span class="chip warnc">Moet wachtwoord kiezen</span>':'<span class="chip ok">Actief</span>';
    const sel=self?`<span>${esc(rolNaam(u.rol))}</span>`:`<label class="sr" for="rol-${esc(u.id)}">Rol van ${esc(u.naam)}</label><select id="rol-${esc(u.id)}" class="bh-rol" data-uid="${esc(u.id)}">${ROLLEN.map(([v,n])=>`<option value="${v}"${v===u.rol?' selected':''}>${n}</option>`).join('')}</select>`;
    const acts=self?'<span class="small mut">Dit ben jij. Je naam en wachtwoord wijzig je onder <a href="#account">Mijn account</a>.</span>'
      :armed?`<span class="small"><b>${esc(u.naam)} verwijderen?</b></span><button type="button" class="b d" data-act="bhDel" data-id="${esc(u.id)}">Ja, verwijderen</button><button type="button" class="b o" data-act="bhDelStop">Annuleren</button>`
      :`<button type="button" class="b o" data-act="bhActief" data-id="${esc(u.id)}" aria-label="${u.actief?'Account van '+esc(u.naam)+' uitzetten':'Account van '+esc(u.naam)+' aanzetten'}">${u.actief?'Uitzetten':'Aanzetten'}</button><button type="button" class="b o" data-act="bhReset" data-id="${esc(u.id)}" aria-label="Nieuw wachtwoord voor ${esc(u.naam)}">Nieuw wachtwoord</button><button type="button" class="b d" data-act="bhDelAsk" data-id="${esc(u.id)}" aria-label="Account van ${esc(u.naam)} verwijderen">Verwijderen</button>`;
    return `<tr><td><b>${esc(u.naam)}</b>${self?' <span class="chip">jij</span>':''}<br><span class="small mut">${esc(u.email)}</span></td><td>${sel}</td><td>${st}</td><td class="small">${esc(ago(u.laatstIngelogd))}</td><td class="na"><div class="row">${acts}</div></td></tr>`;
  }).join('');
  const form=`<form class="card" id="fUser"><h2>Collega toevoegen</h2>
    <label class="f" for="uNaam"><span>Naam</span><input id="uNaam" autocomplete="off" maxlength="80" required></label>
    <label class="f" for="uMail"><span>E-mailadres</span><em>Hiermee logt de collega in. Er wordt geen e-mail verstuurd.</em><input id="uMail" type="email" autocomplete="off" maxlength="200" required></label>
    <label class="f" for="uRol"><span>Rol</span><select id="uRol">${ROLLEN.map(([v,n])=>`<option value="${v}"${v==='lid'?' selected':''}>${n}</option>`).join('')}</select></label>
    <button class="b">Account maken</button><p class="small mut" style="margin:10px 0 0">Je krijgt een eenmalig wachtwoord om door te geven.</p></form>`;
  return `${head}${pw}<div class="bh-grid two">${form}<section class="card"><h2>Rollen</h2>${roles}<p class="small mut" style="margin:10px 0 0">Wie welke rol in een kring heeft (facilitator, rolhouder), staat los hiervan: dat regel je bij Organisatie.</p></section></div>
    <div class="grid" style="margin-top:20px"><section class="card"><div class="row sp"><h2 style="margin:0">Accounts <span class="small mut">${(B.users||[]).length}</span></h2><button type="button" class="b o" data-act="bhUsersReload">Vernieuwen</button></div>
    ${B.uErr?`<p class="ai" role="alert">${esc(B.uErr)}</p>`:''}
    <div class="tbl"><table class="stack bh-users"><thead><tr><th>Naam</th><th>Rol</th><th>Status</th><th>Laatst ingelogd</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="small mut">Uitzetten of een nieuw wachtwoord maken logt de persoon direct overal uit. Er blijft altijd minstens één actieve beheerder.</p></section></div>`;
}
async function userCall(fn,ok){
  try{const j=await fn();if(ok)ok(j);await loadUsers()}catch(e){flash(e.message||'Dat lukte niet');B.uErr='';S3.render(true)}
}
S3.onSubmit('fUser',f=>{
  const naam=$('#uNaam').value.trim(),email=$('#uMail').value.trim(),rol=$('#uRol').value;
  if(!naam||!email){flash('Vul een naam en een e-mailadres in');return}
  userCall(()=>window.S3AUTH.api('users','POST',{naam,email,rol}),j=>{B.pw={naam:j.user.naam,email:j.user.email,wachtwoord:j.wachtwoord,nieuw:true};f.reset();setTimeout(()=>$('#bhPw')?.focus(),50);flash('Account gemaakt voor '+j.user.naam)});
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t.classList?.contains('bh-rol'))return;
  const u=(B.users||[]).find(x=>x.id===t.dataset.uid);if(!u)return;const prev=u.rol;
  userCall(()=>window.S3AUTH.api('users/'+encodeURIComponent(u.id),'PATCH',{rol:t.value}),j=>flash(`${j.user.naam} is nu ${rolNaam(j.user.rol).toLowerCase()}`,()=>userCall(()=>window.S3AUTH.api('users/'+encodeURIComponent(u.id),'PATCH',{rol:prev}))));
});
S3.on('bhActief',b=>{const u=(B.users||[]).find(x=>x.id===b.dataset.id);if(!u)return false;
  userCall(()=>window.S3AUTH.api('users/'+encodeURIComponent(u.id),'PATCH',{actief:!u.actief}),j=>flash(j.user.actief?`Account van ${j.user.naam} staat weer aan`:`Account van ${j.user.naam} staat uit. ${j.user.naam} is overal uitgelogd.`));return false});
S3.on('bhReset',b=>{const u=(B.users||[]).find(x=>x.id===b.dataset.id);if(!u)return false;
  userCall(()=>window.S3AUTH.api('users/'+encodeURIComponent(u.id),'PATCH',{resetWachtwoord:true}),j=>{B.pw={naam:j.user.naam,email:j.user.email,wachtwoord:j.wachtwoord};setTimeout(()=>$('#bhPw')?.focus(),50)});return false});
S3.on('bhDelAsk',b=>{B.armed=b.dataset.id});
S3.on('bhDelStop',()=>{B.armed=null});
S3.on('bhDel',b=>{const id=b.dataset.id;B.armed=null;const u=(B.users||[]).find(x=>x.id===id);
  userCall(()=>window.S3AUTH.api('users/'+encodeURIComponent(id),'DELETE'),()=>flash(`Account van ${u?.naam||''} verwijderd`));return false});
S3.on('bhUsersReload',()=>{loadUsers();return false});
S3.on('bhPwDone',()=>{B.pw=null});
S3.on('bhPwCopy',()=>{const t=B.pw?.wachtwoord;if(!t)return false;try{navigator.clipboard.writeText(t).then(()=>flash('Wachtwoord gekopieerd'),()=>flash('Selecteer het wachtwoord en kopieer het zelf'))}catch(e){flash('Selecteer het wachtwoord en kopieer het zelf')}return false});

/* ---------- Gegevens ---------- */
const voorbeelden=()=>Object.entries(S.drivers).filter(([,d])=>d.melder==='Voorbeeld');
const wipeWord=()=>orgNaam()||'alles wissen';
function vGegevens(){
  const g=gate();if(g)return g;
  const vb=voorbeelden(),w=wipeWord();
  const n=scanCols().reduce((a,c)=>a+Object.keys(S[c]||{}).length,0);
  const ok=B.wipe.trim().toLowerCase()===w.toLowerCase();
  const scope={server:'Dit wist de gegevens van iedereen op deze server. De accounts blijven bestaan. De server bewaart vooraf een kopie in de gegevensmap.',claude:'Dit wist de gedeelde gegevens van deze app, voor iedereen met wie hij gedeeld is.',demo:'In de demo wis je alleen wat nu in het geheugen staat. Herladen brengt de demo terug.',browser:'Dit wist de gegevens in deze browser.'}[where()];
  return `${pageHead('Gegevens','Back-ups maken en terugzetten, en opruimen.')}
  <div class="bh-grid two"><section class="card">${S3.backup?S3.backup.html():'<p class="mut">Back-up is niet beschikbaar.</p>'}
    ${where()==='server'?'<p class="small mut" style="margin-top:14px">Voor een volledige serverback-up, met accounts, kopieer je de hele gegevensmap van de server. Zie de README.</p>':''}</section>
  <div class="grid" style="align-content:start">
    <section class="card"><h2>Voorbeelden verwijderen</h2><p class="small mut">De voorbeelden die je met “Voorbeelden laden” in de backlog zette.</p>
      ${vb.length?`<button type="button" class="b o" data-act="bhVb">${vb.length} ${vb.length===1?'voorbeeld':'voorbeelden'} verwijderen</button>`:'<p class="small">Er staan geen voorbeelden in de app.</p>'}</section>
    <section class="card bh-danger"><h2>Alles wissen</h2><p>Verwijdert alle ${n} items: kringen, drivers, besluiten, overleggen, rollen en instellingen. Dit kun je niet ongedaan maken.</p><p class="small mut">${esc(scope)} Maak eerst een back-up.</p>
      <label class="f" for="bhWipe"><span>Typ ter bevestiging: <b>${esc(w)}</b></span><input id="bhWipe" value="${esc(B.wipe)}" autocomplete="off" spellcheck="false"></label>
      <button type="button" class="b d" id="bhWipeGo" data-act="bhWipeGo"${ok&&n?'':' disabled'}>Alles definitief wissen</button></section></div></div>`;
}
function vGegevensAfter(m){S3.backup?.after(m)}
document.addEventListener('input',e=>{if(e.target.id!=='bhWipe')return;B.wipe=e.target.value;const b=$('#bhWipeGo');if(b)b.disabled=!(B.wipe.trim().toLowerCase()===wipeWord().toLowerCase())});
S3.on('bhVb',()=>{const vb=voorbeelden().map(([id,d])=>[id,clone(d)]);for(const [id] of vb)D.remove('drivers',id);flash(vb.length+' '+(vb.length===1?'voorbeeld':'voorbeelden')+' verwijderd',()=>{for(const [id,d] of vb)D.put('drivers',id,clone(d),true)})});
S3.on('bhWipeGo',()=>{
  if(B.wipe.trim().toLowerCase()!==wipeWord().toLowerCase()){flash('Typ eerst de bevestiging');return false}
  B.wipe='';
  if(where()==='server'){
    window.S3AUTH.api('wipe','POST',{bevestig:'alles wissen'}).then(j=>{flash(`Alles gewist (${j.documenten} items). Een kopie staat op de server: ${j.kopie}`)}).catch(e=>flash('Wissen is mislukt: '+e.message)).finally(()=>S3.render(true));
    return false;
  }
  let n=0;for(const c of D.cols)for(const id of Object.keys(S[c]||{})){D.remove(c,id);n++}
  D.remove('team','info');
  flash(`Alles gewist (${n} items)`);
});

/* ---------- Coach ---------- */
async function loadStatus(){try{B.status=await window.S3AUTH.api('admin/status');B.sErr=''}catch(e){B.sErr=e.message}S3.render(true)}
function vCoach(){
  const g=gate();if(g)return g;
  const head=pageHead('Coach en koppelingen','De AI-coach helpt formuleren en denkt mee. Hij beslist niets: dat doet de kring.');
  const how=`<h3 style="margin-top:18px">Zo zet je de coach aan</h3><p>Zet in het bestand <code>.env</code> naast <code>docker-compose.yml</code> één van deze twee, en start de app opnieuw met <code>docker compose up -d</code>.</p>
    <p class="small mut" style="margin:10px 0 0"><b>Via je eigen Azure</b> (aanbevolen voor verwerking binnen de EU). Vul alle drie in.</p><pre class="bh-env">AZURE_OPENAI_ENDPOINT=https://&lt;resource&gt;.openai.azure.com
AZURE_OPENAI_API_KEY=&lt;sleutel&gt;
AZURE_OPENAI_DEPLOYMENT=&lt;naam van de implementatie&gt;</pre>
    <p class="small mut" style="margin:0"><b>Of via Anthropic (Claude)</b>. Geldt alleen als Azure leeg is.</p><pre class="bh-env">ANTHROPIC_API_KEY=&lt;sleutel&gt;
AI_MODEL=claude-sonnet-5-5</pre>
    <p class="small mut">Sleutels staan alleen op de server. De app toont ze nooit. Wat je bij een coachknop invult, gaat naar die dienst: vermijd onnodige persoonsgegevens.</p>`;
  if(where()!=='server'){
    const on=!!S3.ai;
    const txt=where()==='claude'?(on?'Aan, via Claude op claude.ai.':'Uit. Op claude.ai regelt het platform de coach.'):where()==='demo'?(on?'Aan, via de coach van de server.':'Uit in de demo.'):'Uit: zonder server is er geen coach.';
    return `${head}<section class="card"><div class="bh-stat"><span class="chip ${on?'ok':''}">${on?'Aan':'Uit'}</span><span>${esc(txt)}</span></div>${where()==='claude'?'':how}</section>`;
  }
  if(!B.status&&!B.sErr){loadStatus();return `${head}<p class="mut">Status ophalen…</p>`}
  if(B.sErr)return `${head}<p class="ai" role="alert">${esc(B.sErr)}</p>`;
  const c=B.status.coach,az=c.azure,half=[az.endpoint,az.sleutel,az.deployment].filter(Boolean).length;
  const label=c.aanbieder==='azure'?'Aan via Azure OpenAI':c.aanbieder==='anthropic'?'Aan via Anthropic (Claude)':'Uit';
  const miss=[!az.endpoint&&'AZURE_OPENAI_ENDPOINT',!az.sleutel&&'AZURE_OPENAI_API_KEY',!az.deployment&&'AZURE_OPENAI_DEPLOYMENT'].filter(Boolean);
  return `${head}<div class="bh-grid two"><section class="card"><h2>AI-coach</h2><div class="bh-stat"><span class="chip ${c.aanbieder!=='uit'?'ok':''}">${c.aanbieder!=='uit'?'Aan':'Uit'}</span><span>${esc(label)}${c.model?` · ${c.aanbieder==='azure'?'implementatie':'model'} <b>${esc(c.model)}</b>`:''}</span></div>
    ${half===1||half===2?`<p class="ai" role="alert"><b>Azure is half ingesteld, daarom staat de coach uit.</b> Ontbreekt: ${esc(miss.join(', '))}.</p>`:''}
    ${c.aanbieder==='uit'?how:`<p class="small mut">Wil je wisselen of de coach uitzetten? Pas <code>.env</code> aan en start de app opnieuw. Maak de instellingen leeg om de coach uit te zetten.</p>`}</section>
  <section class="card"><h2>Server</h2><dl class="pr"><dt>Accounts</dt><dd>${B.status.gebruikers}</dd><dt>Nu verbonden</dt><dd>${B.status.verbonden} ${B.status.verbonden===1?'venster':'vensters'}</dd><dt>Opslag</dt><dd>Eén gegevensbestand op de server, live gedeeld.</dd></dl><button type="button" class="b o" data-act="bhStatus">Vernieuwen</button></section></div>`;
}
S3.on('bhStatus',()=>{B.status=null;loadStatus();return false});

/* ---------- Berichten van de landingspagina ---------- */
B.msgs=null;B.mErr='';B.mBusy=false;B.mArmed=null;B.webhook=false;
async function loadMsgs(){
  if(B.mBusy)return;B.mBusy=true;
  try{const j=await window.S3AUTH.api('berichten');B.msgs=j.berichten;B.webhook=!!j.webhook;B.mErr=''}catch(e){B.mErr=e.message}
  B.mBusy=false;S3.render(true);
}
const ONDW={'Informatie aanvragen':'Informatie','Een demo of eerste gesprek':'Demo of gesprek','Een hackathon organiseren':'Hackathon','Iets anders':'Iets anders'};
function vBerichten(){
  const g=gate();if(g)return g;
  const head=pageHead('Berichten','Vragen die via het contactformulier op de landingspagina binnenkomen.');
  if(where()!=='server')return `${head}<div class="bh-note"><p><b>Berichten zijn er alleen op de eigen server.</b> Het contactformulier staat op de landingspagina van de zelf-gehoste versie (<code>LANDING=1</code>). De server bewaart de berichten en toont ze hier.</p></div>`;
  if(B.msgs===null&&!B.mErr){loadMsgs();return `${head}<p class="mut">Berichten ophalen…</p>`}
  if(B.mErr)return `${head}<p class="ai" role="alert">${esc(B.mErr)}</p><button type="button" class="b o" data-act="bhMsgReload">Opnieuw proberen</button>`;
  const n=B.msgs.filter(m=>!m.gelezen).length;
  const fwd=B.webhook?'<p class="small mut">Nieuwe berichten gaan ook door naar de ingestelde koppeling (<code>CONTACT_WEBHOOK</code>).</p>'
    :'<p class="small mut">De server verstuurt zelf geen e-mail. Wil je een melding in je mailbox? Zet <code>CONTACT_WEBHOOK</code> in <code>.env</code> op een webhook van bijvoorbeeld Power Automate of n8n.</p>';
  const list=B.msgs.length?B.msgs.map(m=>{
    const armed=B.mArmed===m.id;
    const mail=`mailto:${encodeURIComponent(m.email).replace(/%40/g,'@')}?subject=${encodeURIComponent('Re: S3 Teamkompas, '+(ONDW[m.onderwerp]||m.onderwerp).toLowerCase())}`;
    return `<article class="bh-msg${m.gelezen?'':' nieuw'}"><div class="row sp"><h3>${m.gelezen?'':'<span class="chip warnc">Nieuw</span> '}${esc(m.naam)}${m.organisatie?` <span class="mut">· ${esc(m.organisatie)}</span>`:''}</h3><span class="small mut">${esc(ago(m.tijd))}</span></div>
    <p class="small"><span class="chip">${esc(ONDW[m.onderwerp]||m.onderwerp)}</span> <a href="mailto:${esc(m.email)}">${esc(m.email)}</a></p>
    <p class="bh-vraag">${esc(m.vraag)}</p>
    <div class="row">${armed?`<span class="small"><b>Bericht van ${esc(m.naam)} verwijderen?</b></span><button type="button" class="b d" data-act="bhMsgDel" data-id="${esc(m.id)}">Ja, verwijderen</button><button type="button" class="b o" data-act="bhMsgDelStop">Annuleren</button>`
      :`<a class="b" href="${esc(mail)}" data-act="bhMsgMail" data-id="${esc(m.id)}">Beantwoorden per e-mail</a><button type="button" class="b o" data-act="bhMsgRead" data-id="${esc(m.id)}">${m.gelezen?'Markeer als ongelezen':'Markeer als gelezen'}</button><button type="button" class="b o" data-act="bhMsgDelAsk" data-id="${esc(m.id)}" aria-label="Bericht van ${esc(m.naam)} verwijderen">Verwijderen</button>`}</div></article>`}).join('')
    :'<div class="empty"><h3>Nog geen berichten</h3><p>Zodra iemand het contactformulier invult, staat het bericht hier.</p></div>';
  return `${head}<section class="card"><div class="row sp"><h2 style="margin:0">Inbox <span class="small mut">${B.msgs.length} ${B.msgs.length===1?'bericht':'berichten'}${n?`, ${n} nieuw`:''}</span></h2><button type="button" class="b o" data-act="bhMsgReload">Vernieuwen</button></div>${fwd}<div class="bh-msgs">${list}</div></section>`;
}
async function msgCall(fn,ok){try{const j=await fn();if(ok)ok(j)}catch(e){flash(e.message)}await loadMsgs()}
const setRead=(id,v)=>msgCall(()=>window.S3AUTH.api('berichten/'+encodeURIComponent(id),'PATCH',{gelezen:v}));
S3.on('bhMsgReload',()=>{loadMsgs();return false});
S3.on('bhMsgRead',b=>{const m=(B.msgs||[]).find(x=>x.id===b.dataset.id);if(!m)return false;setRead(m.id,!m.gelezen);return false});
S3.on('bhMsgMail',b=>{const m=(B.msgs||[]).find(x=>x.id===b.dataset.id);if(m&&!m.gelezen)setRead(m.id,true);return false});
S3.on('bhMsgDelAsk',b=>{B.mArmed=b.dataset.id});
S3.on('bhMsgDelStop',()=>{B.mArmed=null});
S3.on('bhMsgDel',b=>{const id=b.dataset.id;B.mArmed=null;msgCall(()=>window.S3AUTH.api('berichten/'+encodeURIComponent(id),'DELETE'),()=>flash('Bericht verwijderd'));return false});

/* ---------- Mijn account ---------- */
function vAccount(){
  const u=window.S3USER;
  if(!accounts())return `${pageHead('Mijn account','')}${platformNote()||'<p class="mut">Er zijn hier geen accounts.</p>'}`;
  return `${pageHead('Mijn account',`Je bent ingelogd als <b>${esc(u.naam)}</b> (${esc(rolNaam(u.rol).toLowerCase())}), met ${esc(u.email)}.`)}
  <div class="bh-grid two"><form class="card" id="fMe"><h2>Naam</h2><label class="f" for="meNaam"><span>Je naam</span><em>Zo zien beheerders je in de lijst met accounts.</em><input id="meNaam" value="${esc(u.naam)}" autocomplete="name" maxlength="80" required></label><button class="b">Naam opslaan</button></form>
  <form class="card" id="fPw"><h2>Wachtwoord wijzigen</h2>
    <label class="f" for="pwOld"><span>Huidig wachtwoord</span><input id="pwOld" type="password" autocomplete="current-password" maxlength="200" required></label>
    <label class="f" for="pwNew"><span>Nieuw wachtwoord</span><em id="pwNew-h">Minstens 10 tekens. Je wordt op andere apparaten uitgelogd.</em><input id="pwNew" type="password" autocomplete="new-password" minlength="10" maxlength="200" aria-describedby="pwNew-h" required></label>
    <label class="f" for="pwNew2"><span>Nieuw wachtwoord nog een keer</span><input id="pwNew2" type="password" autocomplete="new-password" minlength="10" maxlength="200" required></label>
    <div class="auth-err" role="alert" id="pwErr"></div><button class="b">Wachtwoord wijzigen</button></form></div>
  <section class="card" style="margin-top:20px"><h2>Uitloggen</h2><p class="small mut">Op een gedeelde computer? Log uit als je klaar bent.</p><button type="button" class="b o" data-act="bhLogout">Uitloggen</button></section>`;
}
S3.onSubmit('fMe',()=>{const n=$('#meNaam').value.trim();if(!n)return;window.S3AUTH.account({naam:n}).then(()=>flash('Naam opgeslagen')).catch(e=>flash(e.message))});
S3.onSubmit('fPw',f=>{
  const err=$('#pwErr'),a=$('#pwOld').value,b=$('#pwNew').value,c=$('#pwNew2').value;
  const say=t=>{err.textContent=t};
  if(b.length<10)return say('Kies een nieuw wachtwoord van minstens 10 tekens.');
  if(b!==c)return say('De twee nieuwe wachtwoorden zijn niet gelijk.');
  window.S3AUTH.account({huidig:a,wachtwoord:b}).then(()=>{f.reset();say('');flash('Wachtwoord gewijzigd. Andere apparaten zijn uitgelogd.')}).catch(e=>say(e.message));
});
S3.on('bhLogout',()=>{window.S3AUTH?.uitloggen();return false});

/* ---------- accountmenu rechtsboven ---------- */
function acctMenu(){
  const box=$('#acct'),btn=$('#acctBtn'),menu=$('#acctMenu');if(!box)return;
  const u=window.S3USER;box.hidden=!u;if(!u)return;
  const tip=`Ingelogd als ${u.naam} (${rolNaam(u.rol).toLowerCase()})`;
  btn.setAttribute('aria-label','Account: '+tip);btn.dataset.tip=tip;
  menu.innerHTML=`<p class="acct-who"><b>${esc(u.naam)}</b><span class="small mut">${esc(u.email)}</span><span class="small">Ingelogd als ${esc(rolNaam(u.rol).toLowerCase())}</span></p><a href="#account" data-menu>Mijn account</a><button type="button" data-menu="uit">Uitloggen</button>`;
}
function setMenu(open){const btn=$('#acctBtn'),menu=$('#acctMenu');if(!btn)return;menu.hidden=!open;btn.setAttribute('aria-expanded',String(open));if(open)menu.querySelector('a,button')?.focus()}
document.addEventListener('click',e=>{
  if(e.target.closest('#acctBtn')){setMenu($('#acctMenu').hidden);return}
  const it=e.target.closest('[data-menu]');
  if(it){setMenu(false);if(it.dataset.menu==='uit')window.S3AUTH?.uitloggen();return}
  if(!e.target.closest('#acctMenu'))setMenu(false);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#acctMenu')&&!$('#acctMenu').hidden){setMenu(false);$('#acctBtn').focus()}});
document.addEventListener('s3user',()=>{acctMenu();B.users=null;B.status=null});
acctMenu();
window.addEventListener('hashchange',()=>{B.mArmed=null;B.msgs=null;B.mErr='';B.pw=null;B.armed=null;B.ren=null;B.wipe=''});

S3.addView({key:'beheer',label:'Beheer',order:95,icon:true,render:vOrg});
S3.addView({key:'beheer-mensen',label:'Kringen en mensen',order:96,icon:true,render:vMensen});
S3.addView({key:'beheer-gebruikers',label:'Gebruikers',order:97,icon:true,render:vGebruikers});
S3.addView({key:'beheer-gegevens',label:'Gegevens',order:98,icon:true,render:vGegevens,after:vGegevensAfter});
S3.addView({key:'beheer-berichten',label:'Berichten',order:98.5,icon:true,render:vBerichten});
S3.addView({key:'beheer-coach',label:'Coach',order:99,icon:true,render:vCoach});
S3.addView({key:'account',label:'Mijn account',order:100,icon:true,render:vAccount});
}
}
