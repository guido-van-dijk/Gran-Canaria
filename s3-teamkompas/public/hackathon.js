/* hackathon: design thinking (wat je doet) met S3 (hoe je besluit en wat er daarna gebeurt). Collecties 'hackathons' (één per evenement) en 'hteams' (één per team per evenement). Tab #hackathon. */
{
const S3=window.S3;
const S=S3.state;
const D=S3.data;
const {esc,uid,today,nl,fld,flash,plusDays,clone,kSlot,segbar}=S3.util;
const HC='hackathons',TC='hteams';
const $=s=>document.querySelector(s);

S3.subscribe(HC);
S3.subscribe(TC);

/* ---------- stijl ---------- */
const css=`
.hk-head{display:flex;flex-wrap:wrap;gap:10px 20px;align-items:flex-end;justify-content:space-between;margin:0 0 14px}
.hk-head h2{margin:0;font-size:26px;letter-spacing:-.02em;overflow-wrap:anywhere}
.hk-kick{margin:0 0 2px;font-size:14px;color:var(--mut);font-weight:500}
.hk-tabs{display:flex;flex-wrap:wrap;border:1px solid var(--field);border-radius:10px;overflow:hidden;background:var(--card);margin:0 0 18px;width:max-content;max-width:100%}
.hk-tabs button{font:inherit;font-size:15px;font-weight:500;min-height:44px;padding:6px 14px;border:0;background:transparent;color:var(--ink);cursor:pointer}
.hk-tabs button+button{border-left:1px solid var(--line)}
.hk-tabs button[aria-pressed=true]{background:var(--ink);color:var(--bg)}
.hk-tabs button:focus-visible,.hk-ib:focus-visible,.hk-pill:focus-visible{outline:2px solid var(--acc);outline-offset:-3px}
.hk-tabs .hk-n{display:inline-block;min-width:20px;padding:0 6px;margin-left:6px;border-radius:99px;background:var(--crit);color:var(--crit-ink);font-size:13px}
.hk-cards{display:grid;gap:16px}
.hk-box{border:1px solid var(--line);border-radius:12px;padding:14px;margin:0 0 12px;background:var(--card)}
.hk-box>.row.sp:first-child{margin-bottom:8px}
.hk-add{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:flex-end;margin:0 0 14px}
.hk-add .f{margin:0;flex:1 1 220px}
.hk-add .f.hk-sm{flex:0 1 180px}
.hk-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.hk-it{display:flex;gap:8px 10px;align-items:flex-start;justify-content:space-between;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:8px 8px 8px 12px}
.hk-it>span{flex:1 1 auto;overflow-wrap:anywhere;padding-top:9px}
.hk-it .hk-by{display:block;font-size:13px;color:var(--mut)}
.hk-ib{font:inherit;font-size:14px;font-weight:500;min-width:44px;min-height:44px;padding:0 10px;border-radius:8px;border:1px solid var(--field);background:transparent;color:var(--ink);cursor:pointer;flex:none}
.hk-ib[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.hk-ib.hk-x{font-size:20px;line-height:1}
.hk-fasen{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr))}
.hk-fasen .f{margin:0}
.hk-live{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr))}
.hk-tc{background:var(--card);border:1px solid var(--line);border-top:4px solid var(--kc,var(--line));border-radius:var(--r);box-shadow:var(--shadow);padding:14px 16px;display:grid;gap:8px;align-content:start}
.hk-tc.hk-help{box-shadow:0 0 0 2px var(--crit)}
.hk-tc h3{margin:0;font-size:18px;display:flex;align-items:center;gap:0;overflow-wrap:anywhere}
.hk-tc .hk-u{font-size:14px;color:var(--mut);margin:0}
.hk-big{font-size:28px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:-.02em;line-height:1.1}
.hk-tm{font-variant-numeric:tabular-nums;font-weight:700}
.hk-tm.hk-late{color:var(--critfg)}
.hk-tbar{display:block;height:6px;border-radius:99px;background:var(--line);overflow:hidden;margin:4px 0 2px}
.hk-tbar>i{display:block;height:100%;width:0;background:var(--good);border-radius:99px}
.hk-tbar.hk-late>i{background:var(--crit)}
.hk-dots{display:flex;gap:4px;margin:4px 0 2px}
.hk-dots i{flex:1 1 0;max-width:40px}
.hk-dots i{width:22px;height:8px;border-radius:99px;background:var(--line)}
.hk-dots i.d{background:var(--good)}
.hk-dots i.c{background:var(--accbg)}
.hk-timer{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;background:var(--soft);border-radius:12px;padding:12px 14px;margin:0 0 16px}
.hk-timer>div{flex:1 1 220px}
.hk-timer .hk-big{display:block}
.hk-fac{background:var(--soft);border-radius:10px;padding:10px 14px;margin:0 0 12px;font-size:15px}
.hk-fac b{font-weight:500}
.hk-s3{border-left:3px solid var(--st-driver);padding:6px 12px;margin:0 0 16px;font-size:14px;color:var(--mut)}
.hk-s3 b{color:var(--ink);font-weight:500}
.steps.hk-steps{grid-template-columns:repeat(7,minmax(0,1fr))}
.steps.hk-steps::before{left:7%;right:7%}
.hk-nav{margin-top:18px;border-top:1px solid var(--line);padding-top:14px}
.hk-pick{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}
.hk-pill{font:inherit;font-size:15px;font-weight:500;min-height:44px;padding:6px 14px;border-radius:99px;border:1px solid var(--field);background:var(--card);color:var(--ink);cursor:pointer;display:inline-flex;align-items:center;gap:0}
.hk-pill[aria-pressed=true]{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
.hk-ck{display:flex;gap:12px;align-items:flex-start;padding:10px 12px;border:1px solid var(--line);border-radius:10px;margin:0 0 8px;cursor:pointer;min-height:44px}
.hk-ck input{flex:none;width:24px;height:24px;min-height:0;margin:1px 0 0;padding:0;accent-color:var(--accbg)}
.hk-ck:has(input:checked){border-color:var(--ok)}
fieldset.hk-fs{border:0;padding:0;margin:0 0 14px}
fieldset.hk-fs legend{font-weight:500;font-size:16px;margin:0 0 8px;padding:0}
.hk-mem{border:1px solid var(--line);border-left-width:4px;border-radius:10px;padding:10px 12px;margin:0 0 8px;display:grid;gap:8px}
.hk-mem.mk-consent{border-left-color:var(--good)}.hk-mem.mk-zorg{border-left-color:var(--warn)}.hk-mem.mk-bezwaar{border-left-color:var(--crit)}
.hk-mem .f{margin:0}
.hk-ok{border-radius:12px;padding:14px 16px;margin:0 0 14px;background:color-mix(in srgb,var(--good) 14%,var(--card));border:1px solid var(--good)}
.hk-ok b{font-size:18px}
.hk-obj{border:1px solid var(--crit);border-radius:12px;padding:14px;margin:0 0 14px;background:color-mix(in srgb,var(--crit) 6%,var(--card))}
.hk-pitch{border:2px solid var(--ink);border-radius:16px;padding:20px 22px;background:var(--card);margin:0 0 14px}
.hk-pitch h3{font-size:24px;margin:0 0 4px;overflow-wrap:anywhere}
.hk-pitch dl{display:grid;grid-template-columns:minmax(0,200px) minmax(0,1fr);gap:8px 16px;margin:14px 0 0}
.hk-pitch dt{font-weight:500;color:var(--mut);font-size:14px;padding-top:2px}
.hk-pitch dd{margin:0;white-space:pre-line;overflow-wrap:anywhere}
.hk-pitch .hk-kern{font-size:19px;margin:6px 0 0}
@media(max-width:600px){.hk-pitch dl{grid-template-columns:minmax(0,1fr);gap:2px}.hk-pitch dd{margin-bottom:8px}.hk-pitch{padding:16px}}
.hk-res{display:grid;gap:14px}
.hk-rc{border:1px solid var(--line);border-left:4px solid var(--kc,var(--line));border-radius:var(--r);background:var(--card);padding:14px 16px;box-shadow:var(--shadow)}
.hk-rc h3{margin:0 0 4px;display:flex;align-items:center;overflow-wrap:anywhere}
.hk-rc p{margin:0 0 6px}
.hk-to{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:flex-end;margin-top:10px}
.hk-to .f{margin:0;flex:0 1 380px}
.hk-done{background:var(--soft);border-radius:10px;padding:10px 12px;margin-top:10px;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between}
.hk-seg{display:inline-flex;flex-wrap:wrap;border:1px solid var(--field);border-radius:8px;overflow:hidden}
.hk-seg button{font:inherit;font-size:15px;font-weight:500;min-height:44px;min-width:44px;padding:6px 10px;border:0;background:transparent;color:var(--ink);cursor:pointer}
.hk-seg button+button{border-left:1px solid var(--line)}
.hk-seg button[aria-pressed=true]{background:var(--ink);color:var(--bg)}
.hk-seg button:focus-visible{outline:2px solid var(--acc);outline-offset:-3px}
.hk-jr{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid var(--line)}
.hk-jr>span{flex:1 1 220px;overflow-wrap:anywhere}
.hk-avg{font-size:22px;font-weight:700;font-variant-numeric:tabular-nums}
.hk-credit{margin-top:22px}
.hk-alert{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;border:1px solid var(--crit);border-radius:12px;padding:10px 14px;margin:0 0 14px;background:color-mix(in srgb,var(--crit) 6%,var(--card))}
.hk-ctl{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:flex-end;margin:0 0 16px}
.hk-ctl .f{margin:0;flex:0 1 260px}
.hk-intro{max-width:760px}
.hk-intro ol{padding-left:20px;margin:8px 0 14px}
.hk-intro li{margin:4px 0}
@media(max-width:520px){.hk-tabs{width:100%}.hk-tabs button{flex:1 1 auto}.hk-it{flex-wrap:wrap}.steps.hk-steps button span{display:none}}
body.meet .hk-pitch{font-size:22px;padding:30px 34px}
body.meet .hk-pitch h3{font-size:36px}
body.meet .hk-pitch .hk-kern{font-size:26px}
body.meet .hk-pitch dt{font-size:18px}
body.meet .hk-big{font-size:44px}
body.meet .hk-tc h3{font-size:22px}
body.meet .hk-tc .small,body.meet .hk-tc .hk-u,body.meet #main .why,body.meet .hk-kick,body.meet .hk-rc .small{font-size:17px}
body.meet .hk-it,body.meet .hk-fac,body.meet .hk-ck,body.meet .hk-s3{font-size:19px}
body.meet .hk-tabs button,body.meet .hk-pill,body.meet .hk-seg button{min-height:52px;font-size:17px}
body.meet .hk-ib{min-height:52px;font-size:17px}
body.meet .steps.hk-steps button{font-size:17px}
@media print{body:has(.hk-pitch) header,body:has(.hk-pitch) nav,body:has(.hk-pitch) footer,body:has(.hk-pitch) .hk-noprint{display:none!important}body:has(.hk-pitch) .hk-pitch{border-color:#000}}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* ---------- inhoud (eigen woorden) ---------- */
const FASEN=[
  {k:'inleven',t:'Inleven',min:60,
   h:'Ga naar de mensen voor wie je dit oplost. Kijk, luister en vraag door. Noteer wat je ziet en hoort, nog zonder oplossing.',
   f:'Wat hebben jullie gezien en gehoord? Wie merkt hier het meest van, en hoe?',
   s3:'Zo ontdek je de <b>driver</b>: wat gebeurt er, en waarom doet het ertoe? Bundel de inzichten in een situatie en een effect.'},
  {k:'definieren',t:'Definiëren',min:45,
   h:'Kies uit de inzichten wat het zwaarst weegt en maak er één vraag van die begint met “Hoe kunnen we …”. Leg vast wat er na afloop waarneembaar anders is en waaraan je dat toetst.',
   f:'Welke vraag lossen we op, voor wie, en waaraan zien we straks dat het gelukt is?',
   s3:'De Hoe-kunnen-we-vraag is jullie <b>requirement</b>: wat er nodig is, nog zonder oplossing. De acceptatiecriteria worden later de toets voor het resultaat. Geef samen consent op het doel.'},
  {k:'ideeen',t:'Ideeën',min:45,
   h:'Verzamel zoveel mogelijk ideeën, ook rare en halve. Nog niet beoordelen. Iedereen draagt bij: typ een idee en druk op Enter. Kies aan het eind twee of drie tuners.',
   f:'Welke ideeën heb je bij onze Hoe-kunnen-we-vraag? Wie wil de ideeën samenvoegen tot één concept?',
   s3:'Dit lijkt op <b>voorstel vormen</b>: eerst breed verzamelen, daarna maken twee of drie <b>tuners</b> er één samenhangend concept van.'},
  {k:'kiezen',t:'Kiezen',min:20,
   h:'De tuners maken van de beste ideeën één concept. Daarna volgt een snelle consentronde: iedereen geeft tegelijk aan of ze geen bezwaar, een zorg of een bezwaar heeft. Een bezwaar los je op door het concept aan te passen.',
   f:'Is dit concept goed genoeg voor nu en veilig genoeg om te proberen? Zie je een reden waarom het niet zo is?',
   s3:'Dit is een lichte versie van het <b>consentbesluit</b>, genoeg voor een concept binnen de hackathon. Gaat het resultaat de organisatie in, dan doorloopt de kring die het oppakt het volledige consentbesluit in het overleg.'},
  {k:'prototypen',t:'Prototypen',min:120,
   h:'Maak het concept tastbaar: een schets, een nagespeeld gesprek, een mock-up, een proefversie van een formulier of rooster. Snel en goedkoop.',
   f:'Wat is het kleinste dat we kunnen maken om ons concept te testen?',
   s3:'Klein beginnen en snel leren past bij <b>empirisme</b>: een prototype is een experiment, geen eindproduct.'},
  {k:'testen',t:'Testen',min:45,
   h:'Laat het prototype zien aan mensen voor wie het bedoeld is. Kijk wat ze doen en vraag wat ze denken. Leg vast wat je leert en wat je aanpast.',
   f:'Wat werkte, wat niet, en wat passen we aan?',
   s3:'In S3 hoort bij elk besluit een <b>evaluatie</b>. Hier oefen je dat al: toets het concept aan de acceptatiecriteria.'},
  {k:'pitchen',t:'Pitchen',min:30,
   h:'De pitchkaart vult zich vanzelf met jullie werk. Vul de kern en de volgende stap aan en oefen de pitch: hooguit drie minuten.',
   f:'Wat moet de organisatie na vandaag doen om hiermee verder te gaan, en welke kring pakt het op?',
   s3:'De pitchkaart heeft de vorm van een <b>driver met voorstel</b>. Daardoor kan een kring het resultaat meteen in de eigen backlog oppakken.'}];
const NF=FASEN.length,LASTF=NF-1;
const DOEL=[
  ['helder','De situatie en wat er nodig is (de Hoe-kunnen-we-vraag) zijn helder genoeg beschreven.'],
  ['organisatie','Het is een driver voor de organisatie: erop reageren helpt de organisatie haar doel te bereiken.'],
  ['relevant','Het is relevant voor dit team om erop te reageren, binnen deze uitdaging.'],
  ['passend','Wat er nodig is past bij de situatie en is haalbaar.']];
const SOORT=[['observatie','Observatie'],['citaat','Citaat'],['gebruiker','Gebruiker of persona']];
const KEUZES=[['consent','Geen'],['zorg','Zorg'],['bezwaar','Bezwaar']];
const JURYDEF=['Waarde voor de organisatie','Haalbaar om mee te beginnen','Geleerd van gebruikers'];
const credit=`<p class="small mut hk-credit">Combineert design thinking met patronen uit Sociocratie 3.0 (sociocracy30.org, CC BY-SA 4.0).</p>`;

/* ---------- gegevens ---------- */
const has=s=>!!String(s??'').trim();
const A=(o,k)=>Array.isArray(o?.[k])?o[k]:[];
const H=()=>S[HC]||{};
const T=()=>S[TC]||{};
const tidOf=(hid,kid)=>hid+'_'+kid;
const putH=(id,now=true)=>D.put(HC,id,H()[id],now);
const putT=(id,now=true)=>D.put(TC,id,T()[id],now);
const mins=(h,i)=>{const v=parseInt(h?.minuten?.[i],10);return v>0&&v<1000?v:FASEN[i].min};
const hacks=()=>Object.entries(H()).filter(([,h])=>h&&typeof h==='object').sort((a,b)=>(b[1].ts||0)-(a[1].ts||0));
function curH(){
  if(S.hkId&&H()[S.hkId])return S.hkId;
  const l=hacks();return l.length?l[0][0]:null;
}
function teams(hid){
  const h=H()[hid];if(!h)return [];
  return A(h,'teams').map(kid=>{const tid=tidOf(hid,kid),ht=T()[tid];if(!ht)return null;const k=D.kringOf(kid);return {kid,tid,ht,k,naam:k?.naam||ht.naam||'Naamloos team',leden:k?.leden||[]}}).filter(Boolean);
}
const uitd=(h,id)=>A(h,'uitdagingen').find(u=>u.id===id)||null;
const faseOf=ht=>Math.min(Math.max(parseInt(ht.fase,10)||0,0),LASTF);
const endOf=ht=>ht.faseStart?ht.faseStart+(ht.faseMin||0)*60000:0;
function late(h,ht){const e=endOf(ht);return (e&&Date.now()>e)||((h.fase??-1)>faseOf(ht))}
function statusChip(h,ht){
  if(ht.hulp)return `<span class="chip crit">Vraagt hulp</span>`;
  const e=endOf(ht);
  const lateNow=(h.fase??-1)>faseOf(ht);
  if(lateNow)return `<span class="chip warn">Loopt achter</span>`;
  return `<span class="hk-st" data-end="${e||''}">${e&&Date.now()>e?`<span class="chip warn">Loopt achter</span>`:`<span class="chip good">Op schema</span>`}</span>`;
}
const crit=ht=>String(ht.criteria||'').split(/\n|;/).map(s=>s.replace(/^[-*•\s]+/,'').trim()).filter(Boolean).slice(0,6);
const otherKringen=hid=>{const own=new Set(A(H()[hid],'teams'));return D.kringen().filter(k=>!own.has(k.id))};
function why(hid,ht,i,leden){
  // reden waarom fase i (nog) niet kan, '' als het mag
  if(i>=2){if(!has(ht.hkw))return 'Formuleer eerst de Hoe-kunnen-we-vraag.';const o=DOEL.filter(([k])=>!ht.doel?.[k]).length;if(o)return `Nog ${o} van de 4 doelvragen af te vinken.`}
  if(i>=3){if(!A(ht,'ideeen').length)return 'Verzamel eerst minstens één idee.';const n=A(ht,'tuners').length,m=Math.min(2,Math.max(1,leden.length));if(n<m)return m===1?'Kies eerst een tuner.':'Kies eerst twee of drie tuners.'}
  if(i>=4){if(!has(ht.concept))return 'Beschrijf eerst het concept.';if(!ht.consentOK)return 'Rond eerst de snelle consentronde af.'}
  return '';
}
const tFmt=ms=>{const neg=ms<0;let s=Math.round(Math.abs(ms)/1000);const h=Math.floor(s/3600);s-=h*3600;const m=Math.floor(s/60);s-=m*60;const p=n=>String(n).padStart(2,'0');return (neg?'+':'')+(h?h+':'+p(m):m)+':'+p(s)};
function timer(end,start,big){
  if(!end)return `<span class="hk-tm${big?' hk-big':''}">Timer niet gestart</span>`;
  const left=end-Date.now();
  return `<span class="hk-tm${big?' hk-big':''}${left<0?' hk-late':''}" role="timer" data-end="${end}">${left<0?tFmt(left)+' over tijd':tFmt(left)+' over'}</span>`;
}
function tbar(end,start){
  if(!end||!start)return '';
  const pct=Math.min(100,Math.max(0,(Date.now()-start)/(end-start)*100));
  return `<span class="hk-tbar${Date.now()>end?' hk-late':''}" data-end="${end}" data-start="${start}" aria-hidden="true"><i style="width:${pct}%"></i></span>`;
}
function dots(ht){const f=faseOf(ht),done=f===LASTF&&has(ht.pitch?.volgende);return `<span class="hk-dots" role="img" aria-label="Voortgang: ${doneCount(ht)} van ${NF} fasen klaar">${FASEN.map((x,i)=>`<i class="${i<f||(done&&i===f)?'d':i===f?'c':''}" title="${x.t}"></i>`).join('')}</span>`}
const doneCount=ht=>faseOf(ht)+(faseOf(ht)===LASTF&&has(ht.pitch?.volgende)?1:0);

/* ---------- timer: alleen kleine elementen bijwerken, nooit opslaan ---------- */
setInterval(()=>{
  if(S.view!=='hackathon'||document.hidden)return;
  const now=Date.now();
  document.querySelectorAll('.hk-tm[data-end]').forEach(el=>{const e=+el.dataset.end;const l=e-now;const t=l<0?tFmt(l)+' over tijd':tFmt(l)+' over';if(el.textContent!==t)el.textContent=t;el.classList.toggle('hk-late',l<0)});
  document.querySelectorAll('.hk-tbar[data-end]').forEach(el=>{const e=+el.dataset.end,s=+el.dataset.start;const i=el.firstElementChild;if(i)i.style.width=Math.min(100,Math.max(0,(now-s)/(e-s)*100))+'%';el.classList.toggle('hk-late',now>e)});
  document.querySelectorAll('.hk-st[data-end]').forEach(el=>{const e=+el.dataset.end;if(e&&now>e&&!el.dataset.late){el.dataset.late='1';el.innerHTML='<span class="chip warn">Loopt achter</span>'}});
},1000);

/* ---------- kleine bouwstenen ---------- */
const ck=(label,col,id,p,v)=>{const fid=('hc-'+id+'-'+p).replace(/[^\w-]/g,'-');return `<label class="hk-ck" for="${fid}"><input type="checkbox" id="${fid}" data-b="${col}|${esc(id)}|${p}"${v?' checked':''}><span>${esc(label)}</span></label>`};
const addForm=(kind,id,label,ph,extra='',btn='Toevoegen')=>{const fid='hkIn-'+kind+'-'+id;return `<form class="hk-add" data-hk="${kind}" data-id="${esc(id)}">${extra}<label class="f" for="${fid}"><span>${label}</span><input id="${fid}" autocomplete="off" placeholder="${esc(ph)}"></label><button class="b" disabled>${btn}</button></form>`};
const kdot=kid=>`<span class="kdot kc${kSlot(kid)}" aria-hidden="true"></span>`;
const short=t=>{t=String(t||'');return t.length>40?t.slice(0,38)+'…':t};
const delBtn=(act,id,k,label)=>`<button type="button" class="hk-ib hk-x" data-act="${act}" data-id="${esc(id)}" data-k="${esc(k)}" aria-label="Verwijderen: ${esc(short(label))}">×</button>`;

/* ---------- lege staat ---------- */
function newForm(open){
  const ks=D.kringen();
  return `<form class="card" data-hk="new" data-id="x" id="hkNew"><h2>${open?'Nieuwe hackathon':'Hackathon opzetten'}</h2>
  <label class="f" for="hkNaam"><span>Naam</span><input id="hkNaam" autocomplete="off" placeholder="Bijvoorbeeld: Hackathon Samen beter werken"></label>
  <div class="grid g2b"><label class="f" for="hkDatum"><span>Datum</span><input type="date" id="hkDatum" value="${today()}"></label>
  <label class="f" for="hkKring"><span>Organiserende kring</span><select id="hkKring">${ks.map(k=>`<option value="${esc(k.id)}"${k.id===S.kring?' selected':''}>${esc(k.naam||'Naamloze kring')}</option>`).join('')}</select></label></div>
  <p class="small mut">De organiserende kring zet de uitdagingen klaar. De teams worden subkringen van deze kring, zodat resultaten gewoon als driver kunnen worden doorgezet.</p>
  <button class="b" disabled>Hackathon aanmaken</button></form>`;
}
function emptyView(){
  return `<div class="hk-intro"><p class="hk-kick">Hackathon</p><h2>Samen een vraagstuk oplossen in één dag</h2>
  <p class="hint">Teams uit de hele organisatie werken een dag aan een echte uitdaging. Design thinking geeft de route: inleven, definiëren, ideeën, kiezen, prototypen, testen en pitchen. S3 geeft de manier van besluiten: drivers, consent en tuners. En S3 zorgt dat het resultaat niet in een la verdwijnt: elk resultaat wordt een driver in de backlog van een kring.</p></div>
  <div class="grid g2b">${newForm(false)}
  <div class="empty"><h3>Eerst rondkijken?</h3><p>Laad een voorbeeld met drie teams en uitdagingen als onboarding van nieuwe medewerkers, minder vergaderdruk en duurzaam reizen. De teams worden subkringen van de huidige kring. Je kunt alles daarna weer verwijderen.</p><button class="b o" data-act="hkSeed">Voorbeeld-hackathon laden</button></div></div>${credit}`;
}

/* ---------- opzet ---------- */
function vOpzet(hid,h){
  const opts=otherKringen(hid).map(k=>[k.id,k.naam||'Naamloze kring']);
  const U=A(h,'uitdagingen');
  const ts=teams(hid);
  const uopts=[['','Nog niet gekozen'],...U.map(u=>[u.id,u.titel||'Naamloze uitdaging'])];
  return `<div class="grid g2b">
  <section class="card"><h2>Gegevens</h2>
    ${fld('Naam',HC,hid,'naam','text','','autocomplete="off"')}
    <div class="grid g2b">${fld('Datum',HC,hid,'datum','date')}${fld('Organiserende kring',HC,hid,'kring','select',opts)}</div>
    ${fld('Waarom deze hackathon?',HC,hid,'doel','area','Wat wil de organisatie bereiken met deze dag?','style="min-height:60px"')}
  </section>
  <section class="card"><h2>Fasen en tijden</h2><p class="small mut">Minuten per fase. De timer per team gebruikt deze tijden.</p>
    <div class="hk-fasen">${FASEN.map((f,i)=>fld(f.t,HC,hid,'minuten.'+i,'number','','min="1" max="999" inputmode="numeric"')).join('')}</div>
    <p class="small mut" style="margin-top:10px">Totaal: <b id="hkTot">${FASEN.reduce((a,f,i)=>a+mins(h,i),0)}</b> minuten, zonder pauzes.</p>
  </section></div>
  <section class="card" style="margin-top:20px"><h2>Uitdagingen</h2><p class="small mut">Een uitdaging is een driver in het klein: wat gebeurt er, waarom doet het ertoe, en wie vraagt erom. Geef nog geen oplossing; die bedenken de teams.</p>
    ${addForm('uitd',hid,'Nieuwe uitdaging','Bijvoorbeeld: Onboarding nieuwe medewerkers')}
    ${U.length?U.map((u,i)=>`<div class="hk-box"><div class="row sp"><b>${esc(u.titel||'Naamloze uitdaging')}</b><button type="button" class="b d" data-act="hkDelU" data-id="${esc(hid)}" data-k="${esc(u.id)}">Verwijderen</button></div>
      <div class="grid g2b"><div>${fld('Titel',HC,hid,`uitdagingen.${i}.titel`,'text','','autocomplete="off"')}${fld('Opdrachtgever',HC,hid,`uitdagingen.${i}.opdrachtgever`,'text','Wie vraagt erom en ontvangt het resultaat?','autocomplete="off"')}</div>
      <div>${fld('Situatie',HC,hid,`uitdagingen.${i}.situatie`,'area','Wat gebeurt er? Feitelijk, zonder oordeel.','style="min-height:60px"')}${fld('Waarom relevant',HC,hid,`uitdagingen.${i}.waarom`,'area','Waarom doet dit ertoe voor de organisatie?','style="min-height:60px"')}</div></div></div>`).join(''):'<p class="small mut">Nog geen uitdagingen.</p>'}
  </section>
  <section class="card" style="margin-top:20px"><h2>Teams</h2><p class="small mut">Elk team wordt een werkgroep onder ${esc(D.kName(h.kring||D.HOOFD))}, en staat daarmee ook onder Organisatie. Kies per team een facilitator (bewaakt de werkwijze) en een tijdbewaker (bewaakt de timer).</p>
    <form class="hk-add" data-hk="team" data-id="${esc(hid)}"><label class="f" for="hkIn-team-${esc(hid)}"><span>Naam van het team</span><input id="hkIn-team-${esc(hid)}" autocomplete="off" placeholder="Bijvoorbeeld: Team Welkom"></label><label class="f" for="hkTeamLeden"><span>Leden (met komma's)</span><input id="hkTeamLeden" autocomplete="off" placeholder="Anna, Bram, Chantal"></label><button class="b" disabled>Team toevoegen</button></form>
    ${ts.length?ts.map(t=>{const L=t.leden;const lo=[['','—'],...L.map(l=>[l,l])];return `<div class="hk-box"><div class="row sp"><b class="row" style="gap:0">${kdot(t.kid)}${esc(t.naam)}</b><button type="button" class="b d" data-act="hkDelTeam" data-id="${esc(hid)}" data-k="${esc(t.kid)}">Team verwijderen</button></div>
      <div class="grid g2b"><div>${t.k?fld('Naam','kringen',t.kid,'naam','text','','autocomplete="off"'):''}${fld('Uitdaging',TC,t.tid,'uitdaging','select',uopts)}
      <div class="grid g2b">${fld('Facilitator',TC,t.tid,'facilitator','select',lo)}${fld('Tijdbewaker',TC,t.tid,'tijdbewaker','select',lo)}</div></div>
      <div>${addForm('lid',t.kid,'Lid toevoegen','Naam','','Toevoegen')}<div class="chips">${L.length?L.map((l,i)=>`<span class="chip">${esc(l)}<button type="button" data-act="hkDelLid" data-id="${esc(t.kid)}" data-i="${i}" aria-label="${esc(l)} verwijderen">×</button></span>`).join(''):'<span class="small mut">Nog geen leden.</span>'}</div></div></div></div>`}).join(''):'<p class="small mut">Nog geen teams.</p>'}
  </section>
  <section class="card" style="margin-top:20px"><h2>Jury</h2>
    <p class="small mut">Standaard is er geen wedstrijd: elk resultaat gaat als driver naar een kring, en daar beslist de kring met consent. S3 kiest liever voor consent dan voor stemmen, omdat stemmen winnaars en verliezers maakt en zwakke punten niet oplost. Wil je toch een jury, dan beoordeelt die elk team op zijn eigen acceptatiecriteria en een paar criteria voor de hele dag.</p>
    <button type="button" class="b o" data-act="hkJury" data-id="${esc(hid)}" aria-pressed="${!!h.jury?.aan}">${h.jury?.aan?'Jury staat aan':'Jury aanzetten'}</button>
    ${h.jury?.aan?`<h3 style="margin-top:14px">Criteria voor de hele dag</h3>${addForm('jcrit',hid,'Nieuw criterium','Bijvoorbeeld: Waarde voor de organisatie')}<ul class="hk-list">${A(h.jury,'criteria').map((c,i)=>`<li class="hk-it"><span>${esc(c)}</span>${delBtn('hkDelJC',hid,i,c)}</li>`).join('')}</ul>`:''}
  </section>
  <div class="row hk-noprint" style="justify-content:flex-end;margin-top:16px"><button type="button" class="b d" data-act="hkDelHack" data-id="${esc(hid)}">Hackathon verwijderen</button></div>`;
}

/* ---------- live overzicht ---------- */
function vLive(hid,h){
  const ts=teams(hid);
  if(!ts.length)return `<div class="empty"><h3>Nog geen teams</h3><p>Voeg teams toe onder Opzet.</p><button class="b o" data-act="hkTab" data-v="opzet">Naar Opzet</button></div>`;
  const ef=h.fase??-1;
  const help=ts.filter(t=>t.ht.hulp);
  const sel=S.hkAll??Math.min(ef+1,LASTF);
  return `${help.length?`<div class="hk-alert" role="status"><span class="chip crit">Vraagt hulp</span><span>${help.map(t=>`<b>${esc(t.naam)}</b>`).join(', ')} ${help.length===1?'vraagt':'vragen'} om hulp.</span></div>`:''}
  <section class="card" style="margin-bottom:18px"><div class="row sp"><div><h2 style="margin:0">Live overzicht</h2><p class="why">${ef>=0?`Fase voor iedereen: <b>${FASEN[ef].t}</b> · gestart om ${new Date(h.faseStart||Date.now()).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})}`:'De hackathon is nog niet gestart.'}</p></div>${ef>=0&&h.faseStart?`<div>${timer(h.faseStart+mins(h,ef)*60000,h.faseStart,true)}</div>`:''}</div>
    <div class="hk-ctl" style="margin-top:12px"><label class="f" for="hkAllFase"><span>Fase starten voor alle teams</span><select id="hkAllFase">${FASEN.map((f,i)=>`<option value="${i}"${i===sel?' selected':''}>${i+1}. ${f.t} (${mins(h,i)} min)</option>`).join('')}</select></label><button type="button" class="b a" data-act="hkStartAll" data-id="${esc(hid)}">Start voor alle teams</button><button type="button" class="b o" data-act="hkStopAll" data-id="${esc(hid)}">Timers stoppen</button></div>
    <p class="small mut" style="margin:0">Teams die al verder zijn, blijven waar ze zijn. Een team kan ook zelf naar de volgende fase.</p></section>
  <div class="hk-live">${ts.map(t=>{const ht=t.ht,f=faseOf(ht),u=uitd(h,ht.uitdaging),e=endOf(ht);const n=doneCount(ht);
    return `<article class="hk-tc kc${kSlot(t.kid)}${ht.hulp?' hk-help':''}"><div class="row sp"><h3>${kdot(t.kid)}${esc(t.naam)}</h3>${statusChip(h,ht)}</div>
    <p class="hk-u">${u?esc(u.titel):'Nog geen uitdaging gekozen'}</p>
    <div class="row sp"><span><span class="small mut">Fase ${f+1} van ${NF}</span><br><b>${FASEN[f].t}</b></span><span style="text-align:right">${timer(e,ht.faseStart)}</span></div>
    ${tbar(e,ht.faseStart)}
    ${dots(ht)}
    <p class="small mut" style="margin:0">${t.leden.length} leden${ht.facilitator?' · facilitator '+esc(ht.facilitator):''}${ht.tijdbewaker?' · tijdbewaker '+esc(ht.tijdbewaker):''}${ht.doorgezet?' · doorgezet':''}</p>
    <div class="row"><button type="button" class="b o" data-act="hkTeam" data-id="${esc(t.tid)}">Open team</button>${ht.hulp?`<button type="button" class="b" data-act="hkHulp" data-id="${esc(t.tid)}" data-v="0">Hulp gegeven</button>`:''}<button type="button" class="b o" data-act="hkTimer" data-id="${esc(t.tid)}">${ht.faseStart?'Timer opnieuw':'Start timer'}</button></div></article>`}).join('')}</div>`;
}

/* ---------- team: fasen ---------- */
function lijst(tid,key,xs,showSoort){
  return xs.length?`<ul class="hk-list">${xs.map(x=>`<li class="hk-it"><span>${esc(x.tekst)}<span class="hk-by">${showSoort?esc((SOORT.find(s=>s[0]===x.soort)||['',''])[1])+(x.door?' · ':''):''}${x.door?esc(x.door):(showSoort?'':'Het team')}</span></span>${delBtn('hkDelX',tid,key+':'+x.id,x.tekst)}</li>`).join('')}</ul>`:'';
}
function alsSel(t){
  const me=S.hkAls||'';
  return `<label class="f hk-sm" for="hkAls"><span>Toevoegen als</span><select id="hkAls"><option value="">Het team</option>${t.leden.map(l=>`<option value="${esc(l)}"${l===me?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`;
}
function fInleven(t,h){
  const ht=t.ht,xs=A(ht,'inzichten');const so=S.hkSoort||'observatie';
  const pre=alsSel(t)+`<label class="f hk-sm" for="hkSoort"><span>Soort</span><select id="hkSoort">${SOORT.map(([k,l])=>`<option value="${k}"${k===so?' selected':''}>${l}</option>`).join('')}</select></label>`;
  const u=uitd(h,ht.uitdaging);
  return `${u?`<div class="stmt"><p class="small mut">Uitdaging${u.opdrachtgever?' van '+esc(u.opdrachtgever):''}</p><p><b>${esc(u.titel)}</b></p>${u.situatie?`<p>${esc(u.situatie)}</p>`:''}${u.waarom?`<p><b>Waarom relevant:</b> ${esc(u.waarom)}</p>`:''}</div>`:'<p class="why">Kies onder Opzet een uitdaging voor dit team.</p>'}
  ${addForm('inz',t.tid,'Wat zag of hoorde je?','Bijvoorbeeld: de laptop was pas op dag 4 klaar',pre)}
  ${SOORT.map(([k,l])=>{const ys=xs.filter(x=>(x.soort||'observatie')===k);return ys.length?`<h3 style="margin-top:12px">${l} <span class="chip">${ys.length}</span></h3>${lijst(t.tid,'inzichten',ys,false)}`:''}).join('')||'<p class="small mut">Nog niets genoteerd.</p>'}
  <h3 style="margin-top:18px">Bundel tot een driver</h3><p class="small mut">Wat gebeurt er, en wat is het gevolg? Kort en feitelijk.</p>
  ${xs.length&&!has(ht.situatie)?`<button type="button" class="b o" data-act="hkBundel" data-id="${esc(t.tid)}" style="margin-bottom:10px">Observaties overnemen in de situatie</button>`:''}
  <div class="grid g2b">${fld('Situatie',TC,t.tid,'situatie','area','Wat gebeurt er? Zonder oordeel.')}${fld('Effect',TC,t.tid,'effect','area','Wat is het gevolg voor mensen of voor de organisatie?')}</div>`;
}
function fDefinieren(t){
  const ht=t.ht,k='hkw-'+t.tid,ai=S.aiOut[k],busy=S.busy[k];
  return `${has(ht.situatie)?`<div class="stmt"><p><b>Situatie:</b> ${esc(ht.situatie)}</p>${ht.effect?`<p><b>Effect:</b> ${esc(ht.effect)}</p>`:''}</div>`:''}
  ${fld('Hoe kunnen we …?',TC,t.tid,'hkw','area','Eén vraag, nog zonder oplossing. Dit is jullie requirement.','style="min-height:60px" placeholder="Hoe kunnen we …"')}
  ${S3.ai?`<div class="row" style="margin:-4px 0 12px"><button type="button" class="b o" data-act="hkAiHkw" data-id="${esc(t.tid)}" ${busy?'disabled':''}>${busy?'Coach denkt na…':'Coach: maak er een Hoe-kunnen-we-vraag van'}</button></div>`:''}
  ${ai&&typeof ai==='object'?`<div class="ai"><p><b>Voorstel van de coach</b></p><p><b>Hoe kunnen we:</b> ${esc(ai.hkw)}</p>${ai.uitkomst?`<p><b>Beoogde uitkomst:</b> ${esc(ai.uitkomst)}</p>`:''}${ai.criteria?`<p class="vf-pre" style="white-space:pre-line"><b>Criteria:</b>\n${esc(ai.criteria)}</p>`:''}<div class="row"><button type="button" class="b o" data-act="hkAiHkwTake" data-id="${esc(t.tid)}">Overnemen</button><button type="button" class="b o" data-act="hkAiDrop" data-id="${esc(k)}">Verwerpen</button></div></div>`:''}
  <div class="grid g2b">${fld('Beoogde uitkomst',TC,t.tid,'uitkomst','area','Wat is er na afloop waarneembaar anders?')}${fld('Acceptatiecriteria',TC,t.tid,'criteria','area','Eén per regel. Hieraan toetsen jullie, en eventueel de jury, het resultaat.')}</div>
  <fieldset class="hk-fs"><legend>Consent op het doel: vink af als het team het eens is</legend>${DOEL.map(([k,l])=>ck(l,TC,t.tid,'doel.'+k,ht.doel?.[k])).join('')}</fieldset>`;
}
function fIdeeen(t){
  const ht=t.ht,xs=A(ht,'ideeen'),Tn=A(ht,'tuners');
  const c={};for(const x of xs)if(x.door)c[x.door]=(c[x.door]||0)+1;
  const no=t.leden.filter(l=>!c[l]);
  return `${has(ht.hkw)?`<div class="stmt"><p><b>${esc(ht.hkw)}</b></p></div>`:''}
  ${addForm('idee',t.tid,'Idee','Typ een idee en druk op Enter',alsSel(t))}
  <p class="small mut">${xs.length} ${xs.length===1?'idee':'ideeën'}.${t.leden.length?(no.length?' Nog niets van '+no.map(esc).join(', ')+'.':' Iedereen heeft bijgedragen.'):''}</p>
  ${lijst(t.tid,'ideeen',xs,false)}
  <h3 style="margin-top:18px">Tuners</h3><p class="small mut">Twee of drie mensen die van de ideeën één concept maken. Zij besluiten niet: het team geeft daarna consent. ${Tn.length?'Gekozen: <b>'+Tn.map(esc).join(', ')+'</b>.':''}</p>
  ${t.leden.length?`<div class="hk-pick" role="group" aria-label="Tuners kiezen">${t.leden.map(l=>`<button type="button" class="hk-pill" data-act="hkTuner" data-id="${esc(t.tid)}" data-v="${esc(l)}" aria-pressed="${Tn.includes(l)}">${esc(l)}</button>`).join('')}</div>`:'<p class="why">Voeg eerst teamleden toe onder Opzet.</p>'}`;
}
function fKiezen(t){
  const ht=t.ht,c=ht.consent,L=t.leden;
  let cs='';
  if(!c){cs=`<p class="small mut">Iedereen geeft tegelijk aan: <b>geen</b> (goed genoeg voor nu, veilig genoeg om te proberen), <b>zorg</b> (twijfel, maar geen reden om te stoppen) of <b>bezwaar</b> (een reden waarom het concept zo schade doet of het doel mist).</p>
    ${L.length?`<button type="button" class="b a" data-act="hkCStart" data-id="${esc(t.tid)}" ${has(ht.concept)?'':'disabled'} id="hkCStart">Start consentronde (3 min)</button>${has(ht.concept)?'':'<p class="why" id="hkCWhy">Beschrijf eerst het concept.</p>'}`:'<p class="why">Voeg eerst teamleden toe onder Opzet.</p>'}`}
  else{
    const M=A(c,'leden');const n=k=>M.filter(m=>m.keuze===k).length;const open=M.filter(m=>!m.keuze).length;
    const bz=M.map((m,i)=>({m,i})).filter(o=>o.m.keuze==='bezwaar');
    cs=`<div class="row sp" style="margin-bottom:10px"><b>Ronde ${c.ronde||1}</b>${c.eind&&!ht.consentOK?timer(c.eind,c.start):''}</div>
    ${segbar([['sg-geen','Geen',n('consent')],['sg-zorg','Zorg',n('zorg')],['sg-bezwaar','Bezwaar',n('bezwaar')],['sg-open','Nog te horen',open]],'Signalen',M.length)}
    ${ht.consentOK?`<div class="hk-ok" role="status"><b>Consent op het concept.</b><p style="margin:4px 0 0">Goed genoeg voor nu en veilig genoeg om te proberen. ${A(c,'zorgen').length?'De zorgen zijn bewaard en gaan mee naar de pitch.':''}</p></div>`:''}
    ${M.map((m,i)=>`<div class="hk-mem${m.keuze?' mk-'+m.keuze:''}"><div class="row sp"><b>${esc(m.lid)}</b><div class="seg" role="group" aria-label="Signaal van ${esc(m.lid)}">${KEUZES.map(([k,l])=>`<button type="button" data-act="hkKeuze" data-id="${esc(t.tid)}" data-i="${i}" data-v="${k}" class="${m.keuze===k?'on':''}" aria-pressed="${m.keuze===k}" ${ht.consentOK?'disabled':''}>${l}</button>`).join('')}</div></div>
      ${m.keuze==='zorg'||m.keuze==='bezwaar'?fld(m.keuze==='zorg'?'Zorg':'Bezwaar: waarom doet het concept zo schade of mist het het doel?',TC,t.tid,`consent.leden.${i}.tekst`,'text','','autocomplete="off"'):''}</div>`).join('')}
    ${bz.length&&!ht.consentOK?`<div class="hk-obj"><h3>Bezwaar verwerken</h3><p class="small">Pas het concept hierboven aan zodat het bezwaar is opgelost, en beschrijf kort wat er veranderd is. Daarna signaleert iedereen opnieuw.</p>
      ${bz.map(o=>`<p class="small"><b>${esc(o.m.lid)}:</b> <span data-hk-bz="${o.i}">${esc(o.m.tekst||'(nog geen toelichting)')}</span></p>`).join('')}
      ${fld('Wat passen we aan?',TC,t.tid,'consent.aanpassing','area','','style="min-height:56px"')}
      <button type="button" class="b a" data-act="hkCAanpas" data-id="${esc(t.tid)}" id="hkCAanpas" ${has(c.aanpassing)?'':'disabled'}>Aanpassing vastleggen en opnieuw signaleren</button>${has(c.aanpassing)?'':'<p class="why" id="hkCAWhy">Beschrijf eerst wat jullie aanpassen.</p>'}</div>`:''}
    ${!ht.consentOK&&!open&&!bz.length&&M.length?`<div class="hk-ok"><b>Geen bezwaren.</b><p style="margin:4px 0 8px">Leg het consent vast. Zorgen worden bewaard.</p><button type="button" class="b a" data-act="hkCOK" data-id="${esc(t.tid)}">Consent vastleggen</button></div>`:''}
    ${A(c,'aanpassingen').length?`<details class="mv"><summary>Verwerkte bezwaren (${c.aanpassingen.length})</summary>${c.aanpassingen.map(a=>`<p class="small" style="margin-top:8px"><b>Ronde ${a.ronde}, ${esc(a.lid)}:</b> ${esc(a.bezwaar||'')}<br>Aanpassing: ${esc(a.aanpassing)}</p>`).join('')}</details>`:''}
    <div class="row" style="justify-content:flex-end"><button type="button" class="b d" data-act="hkCReset" data-id="${esc(t.tid)}">Consentronde opnieuw beginnen</button></div>`;
  }
  const xs=A(ht,'ideeen');
  return `<div class="grid g2b"><div>${fld('Concept',TC,t.tid,'concept','area','Wat gaan we doen, voor wie, en hoe? Gemaakt door de tuners'+(A(ht,'tuners').length?' ('+A(ht,'tuners').map(esc).join(', ')+')':'')+'.','style="min-height:140px"')}</div>
  <div class="vf-mat" style="background:var(--soft);border-radius:10px;padding:12px 14px;font-size:15px"><h3 style="font-size:15px;margin:0 0 4px">Ideeën</h3>${xs.length?`<ul style="margin:0;padding-left:18px">${xs.map(x=>`<li>${esc(x.tekst)}</li>`).join('')}</ul>`:'<p class="small mut">Geen ideeën.</p>'}</div></div>
  <h3 style="margin-top:14px">Snelle consentronde</h3>${cs}`;
}
function fProto(t){
  return `${has(t.ht.concept)?`<div class="stmt"><p class="small mut">Concept</p><p>${esc(t.ht.concept)}</p></div>`:''}
  ${fld('Wat bouwen we?',TC,t.tid,'proto.wat','area','Het kleinste dat je kunt maken om het concept te testen.')}
  <div class="grid g2b">${fld('Link of plek van het prototype',TC,t.tid,'proto.link','text','Een link, of waar het ligt.','autocomplete="off"')}${fld('Open vragen',TC,t.tid,'proto.vragen','area','Wat willen we bij het testen te weten komen?','style="min-height:60px"')}</div>`;
}
function fTesten(t){
  const C=crit(t.ht);
  return `${C.length?`<div class="stmt"><p class="small mut">Acceptatiecriteria</p>${C.map(c=>`<p>${esc(c)}</p>`).join('')}</div>`:''}
  ${fld('Wat hebben we getest, en met wie?',TC,t.tid,'test.wat','area')}
  <div class="grid g2b">${fld('Wat hebben we geleerd?',TC,t.tid,'test.geleerd','area')}${fld('Wat passen we aan?',TC,t.tid,'test.anders','area')}</div>`;
}
function pitchData(t,h){
  const ht=t.ht,u=uitd(h,ht.uitdaging)||{};
  const zorgen=A(ht.consent,'zorgen').map(z=>z.lid+': '+(z.tekst||'(geen toelichting)')).join('\n');
  const leer=[ht.test?.geleerd,has(ht.test?.anders)?'Aangepast: '+ht.test.anders:''].filter(has).join('\n');
  return {titel:ht.pitch?.titel||u.titel||t.naam,kern:ht.pitch?.kern||'',rows:[
    ['Driver',[ht.situatie||u.situatie,ht.effect?'Effect: '+ht.effect:''].filter(has).join('\n')],
    ['Waarom relevant',u.waarom||''],
    ['Wat is nodig (Hoe kunnen we …)',ht.hkw||''],
    ['Concept',ht.concept||''],
    ['Beoogde uitkomst',ht.uitkomst||''],
    ['Acceptatiecriteria',crit(ht).join('\n')],
    ['Wat we leerden',leer],
    ['Zorgen uit de consentronde',zorgen],
    ['Volgende stap',ht.pitch?.volgende||'']].filter(r=>has(r[1])),
    team:t.naam+(t.leden.length?' ('+t.leden.join(', ')+')':''),opdrachtgever:u.opdrachtgever||''};
}
function pitchText(t,h){const p=pitchData(t,h);return [p.titel,p.kern,'',...p.rows.map(([k,v])=>k+':\n'+v+'\n'),'Team: '+p.team].filter(x=>x!==undefined).join('\n').replace(/\n{3,}/g,'\n\n').trim()}
function pitchCard(t,h){
  const p=pitchData(t,h);
  return `<article class="hk-pitch" aria-label="Pitchkaart"><p class="hk-kick">Pitchkaart · ${esc(h.naam||'Hackathon')}</p><h3>${esc(p.titel)}</h3>${has(p.kern)?`<p class="hk-kern">${esc(p.kern)}</p>`:''}
  <dl>${p.rows.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}<dt>Team</dt><dd>${esc(p.team)}</dd>${p.opdrachtgever?`<dt>Opdrachtgever</dt><dd>${esc(p.opdrachtgever)}</dd>`:''}</dl></article>`;
}
function fPitchen(t,h){
  const k='pit-'+t.tid,ai=S.aiOut[k],busy=S.busy[k];
  return `<div class="grid g2b hk-noprint">${fld('Titel van de pitch',TC,t.tid,'pitch.titel','text','','autocomplete="off"')}${fld('Kern in één zin',TC,t.tid,'pitch.kern','text','Wat lossen we op, voor wie, en hoe?','autocomplete="off"')}</div>
  <div class="hk-noprint">${fld('Volgende stap',TC,t.tid,'pitch.volgende','area','Wat moet er na vandaag gebeuren, en welke kring pakt het op?','style="min-height:56px"')}</div>
  <div class="row hk-noprint" style="margin:0 0 12px"><button type="button" class="b" data-act="hkCopy" data-id="${esc(t.tid)}">Kopieer pitchkaart</button>${S3.ai?`<button type="button" class="b o" data-act="hkAiPitch" data-id="${esc(t.tid)}" ${busy?'disabled':''}>${busy?'Coach denkt na…':'Coach: maak de pitchkaart strakker'}</button>`:''}<span class="small mut">Afdrukken kan met Ctrl+P: dan komt alleen de pitchkaart op papier. Met Vergaderweergave staat hij groot op het scherm.</span></div>
  ${ai&&typeof ai==='object'?`<div class="ai hk-noprint"><p><b>Voorstel van de coach</b></p>${ai.titel?`<p><b>Titel:</b> ${esc(ai.titel)}</p>`:''}${ai.kern?`<p><b>Kern:</b> ${esc(ai.kern)}</p>`:''}${ai.volgende?`<p><b>Volgende stap:</b> ${esc(ai.volgende)}</p>`:''}${ai.tip?`<p class="small mut">${esc(ai.tip)}</p>`:''}<div class="row"><button type="button" class="b o" data-act="hkAiPitchTake" data-id="${esc(t.tid)}">Overnemen</button><button type="button" class="b o" data-act="hkAiDrop" data-id="${esc(k)}">Verwerpen</button></div></div>`:''}
  <div id="hkPitchWrap">${pitchCard(t,h)}</div>`;
}
const FBODY=[fInleven,fDefinieren,fIdeeen,fKiezen,fProto,fTesten,fPitchen];

function vTeam(hid,h){
  const ts=teams(hid);
  if(!ts.length)return `<div class="empty"><h3>Nog geen teams</h3><p>Voeg teams toe onder Opzet.</p><button class="b o" data-act="hkTab" data-v="opzet">Naar Opzet</button></div>`;
  const t=ts.find(x=>x.tid===S.hkTeam)||ts[0];
  const ht=t.ht,f=faseOf(ht);
  S.hkSee=S.hkSee||{};
  const see=Math.min(S.hkSee[t.tid]??f,f+1>LASTF?LASTF:f);
  const F=FASEN[see];
  const pick=`<div class="hk-pick hk-noprint" role="group" aria-label="Kies een team">${ts.map(x=>`<button type="button" class="hk-pill" data-act="hkTeam" data-id="${esc(x.tid)}" aria-pressed="${x.tid===t.tid}">${kdot(x.kid)}${esc(x.naam)}${x.ht.hulp?' · hulp':''}</button>`).join('')}</div>`;
  const steps=`<ol class="steps hk-steps hk-noprint" aria-label="Fasen van de hackathon" style="list-style:none;padding:0;--p:${f/LASTF}">${FASEN.map((x,i)=>{const w=i>f?(i>f+1?'Rond eerst de fase ervoor af.':why(hid,ht,i,t.leden)):'';return `<li style="display:contents"><button type="button" class="${i===see?'on':i<f?'done':''}" data-act="hkSee" data-id="${esc(t.tid)}" data-i="${i}"${i===see?' aria-current="step"':''}${w?` disabled title="${esc(w)}"`:''}><i>${i+1}</i><span>${x.t}</span></button></li>`}).join('')}</ol>`;
  const e=endOf(ht);
  const tm=`<div class="hk-timer hk-noprint"><div><span class="small mut">Fase ${f+1} van ${NF}: ${FASEN[f].t}${ht.tijdbewaker?' · tijdbewaker '+esc(ht.tijdbewaker):''}</span>${timer(e,ht.faseStart,true)}${tbar(e,ht.faseStart)}</div>
    <div class="row">${statusChip(h,ht)}<button type="button" class="b o" data-act="hkTimer" data-id="${esc(t.tid)}">${ht.faseStart?'Timer opnieuw':'Start timer'}</button><button type="button" class="b ${ht.hulp?'':'o'}" data-act="hkHulp" data-id="${esc(t.tid)}" data-v="${ht.hulp?0:1}" aria-pressed="${!!ht.hulp}">${ht.hulp?'Hulp gevraagd':'Hulp nodig'}</button></div></div>`;
  const nextW=see===f&&f<LASTF?why(hid,ht,f+1,t.leden):'';
  const nav=`<div class="row sp hk-nav hk-noprint"><button type="button" class="b o" data-act="hkSee" data-id="${esc(t.tid)}" data-i="${see-1}" id="hkPrev" ${see?'':'disabled'}>Vorige</button>
    ${see<f?`<button type="button" class="b o" data-act="hkSee" data-id="${esc(t.tid)}" data-i="${see+1}" id="hkFwd">Bekijk ${FASEN[see+1].t}</button>`
    :f<LASTF?`<div class="row"><p class="why" id="hkWhy">${esc(nextW)}</p><button type="button" class="b" id="hkNext" data-act="hkNext" data-id="${esc(t.tid)}" ${nextW?'disabled':''}>Volgende fase: ${FASEN[f+1].t}</button></div>`
    :`<button type="button" class="b a" data-act="hkTab" data-v="na">Naar Na de hackathon</button>`}</div>`;
  return `${pick}<div class="card" id="hkCard"><div class="hk-head hk-noprint"><div><p class="hk-kick">${esc(t.naam)}${t.leden.length?' · '+t.leden.map(esc).join(', '):''}</p><h2 id="hkH" tabindex="-1">${see+1}. ${F.t}</h2></div>${see<f?'<span class="chip ok">Afgerond</span>':see===f?'<span class="chip hot">Nu bezig</span>':''}</div>
  ${steps}${tm}
  <p class="hint hk-noprint">${F.h}</p><p class="hk-fac hk-noprint"><b>Facilitator vraagt:</b> ${F.f}</p><p class="hk-s3 hk-noprint"><b>S3:</b> ${F.s3}</p>
  ${FBODY[see](t,h)}${nav}</div>`;
}

/* ---------- na de hackathon ---------- */
function vNa(hid,h){
  const ts=teams(hid);
  if(!ts.length)return `<div class="empty"><h3>Nog geen teams</h3><p>Voeg teams toe onder Opzet.</p></div>`;
  const ks=otherKringen(hid);
  const open=ts.filter(t=>!t.ht.doorgezet||!S.drivers[t.ht.doorgezet.driver]);
  return `<section class="card" style="margin-bottom:18px"><h2>Na de hackathon</h2><p class="hint">Hier zit de winst van S3. Een resultaat verdwijnt niet in een la: het wordt een driver in de backlog van de kring die erover gaat. Met de pitchkaart als voorstel kan die kring direct het volledige consentbesluit doorlopen, met een evaluatiedatum.</p>
  <div class="row">${open.length>1?`<button type="button" class="b a" data-act="hkAll" data-id="${esc(hid)}">Alle ${open.length} resultaten doorzetten</button>`:''}${h.status==='afgerond'?'<span class="chip ok">Hackathon afgerond</span>':`<button type="button" class="b o" data-act="hkAfrond" data-id="${esc(hid)}">Hackathon afronden</button>`}</div></section>
  ${h.jury?.aan?juryTable(hid,h,ts):''}
  <div class="hk-res">${ts.map(t=>{const ht=t.ht,u=uitd(h,ht.uitdaging),dz=ht.doorgezet,d=dz&&S.drivers[dz.driver];
    const def=S.hkTo?.[t.tid]||h.kring||D.HOOFD;
    return `<article class="hk-rc kc${kSlot(t.kid)}"><h3>${kdot(t.kid)}${esc(t.naam)}</h3><p class="small mut">${u?esc(u.titel):'Geen uitdaging'} · fase ${faseOf(ht)+1} van ${NF}${ht.consentOK?' · consent op het concept':''}</p>
    ${has(ht.hkw)?`<p><b>Vraag:</b> ${esc(ht.hkw)}</p>`:''}${has(ht.concept)?`<p><b>Concept:</b> ${esc(ht.concept.length>220?ht.concept.slice(0,218)+'…':ht.concept)}</p>`:'<p class="why">Nog geen concept.</p>'}
    ${d?`<div class="hk-done"><span>Doorgezet op ${esc(nl(dz.datum))} naar <b>${esc(D.kName(d.kring||D.HOOFD))}</b> · nu: <span class="chip" data-s="${esc(S3.util.stageOf(d.status).k)}">${esc(S3.util.statusLabel(d))}</span></span><span class="row"><button type="button" class="b o" data-act="hkGoDrv" data-id="${esc(dz.driver)}">Bekijk in backlog</button>${d.status!=='klaar'&&d.status!=='besluit'?`<button type="button" class="b o" data-act="hkGoOverleg" data-id="${esc(dz.driver)}">Open in overleg</button>`:''}</span></div>`
    :`<div class="hk-to"><label class="f" for="hkTo-${esc(t.tid)}"><span>Doorzetten naar kring</span><select id="hkTo-${esc(t.tid)}" data-hk-to="${esc(t.tid)}">${ks.map(k=>`<option value="${esc(k.id)}"${k.id===def?' selected':''}>${esc(k.naam||'Naamloze kring')}</option>`).join('')}</select></label><button type="button" class="b a" data-act="hkDoor" data-id="${esc(t.tid)}">Doorzetten als driver</button></div>
      <p class="small mut" style="margin:6px 0 0">Wordt een driver${has(ht.concept)?' met het concept als voorstel':''}, met de criteria en een evaluatiedatum over zes weken.</p>`}</article>`}).join('')}</div>`;
}

/* ---------- jury ---------- */
function scoresOf(h,t){const J=t.ht.jury||{};const keys=[...crit(t.ht).map((c,i)=>'c'+i),...A(h.jury,'criteria').map((c,i)=>'e'+i)];const v=keys.map(k=>J[k]).filter(x=>x>=1&&x<=5);return {n:v.length,of:keys.length,avg:v.length?v.reduce((a,b)=>a+b,0)/v.length:null}}
function juryTable(hid,h,ts){
  return `<section class="card" style="margin-bottom:18px"><h2>Jury: samenvatting</h2><p class="small mut">Een score helpt het gesprek, maar beslist niets. Ook resultaten met een lage score kunnen als driver verder.</p>
  <div class="tbl"><table class="stack"><thead><tr><th>Team</th><th>Gemiddeld</th><th>Beoordeeld</th><th>Opmerking</th></tr></thead><tbody>${ts.map(t=>{const s=scoresOf(h,t);return `<tr><td>${esc(t.naam)}</td><td><span class="hk-avg">${s.avg==null?'—':s.avg.toFixed(1).replace('.',',')}</span></td><td>${s.n} van ${s.of}</td><td>${esc(t.ht.jury?.opm||'')}</td></tr>`}).join('')}</tbody></table></div></section>`;
}
function vJury(hid,h){
  const ts=teams(hid);
  const E=A(h.jury,'criteria');
  return `${juryTable(hid,h,ts)}<div class="hk-cards">${ts.map(t=>{const C=crit(t.ht),J=t.ht.jury||{};
    const row=(k,l,src)=>`<div class="hk-jr"><span>${esc(l)} <span class="small mut">(${src})</span></span><div class="hk-seg" role="group" aria-label="Score voor ${esc(short(l))}">${[1,2,3,4,5].map(n=>`<button type="button" data-act="hkScore" data-id="${esc(t.tid)}" data-k="${k}" data-v="${n}" aria-pressed="${J[k]===n}">${n}</button>`).join('')}</div></div>`;
    return `<section class="card"><h2 class="row" style="gap:0">${kdot(t.kid)}${esc(t.naam)}</h2>${has(t.ht.hkw)?`<p class="small"><b>Vraag:</b> ${esc(t.ht.hkw)}</p>`:''}
    ${C.length?C.map((c,i)=>row('c'+i,c,'eigen criterium')).join(''):'<p class="small mut">Dit team heeft nog geen acceptatiecriteria.</p>'}
    ${E.map((c,i)=>row('e'+i,c,'criterium van de dag')).join('')}
    ${fld('Opmerking van de jury',TC,t.tid,'jury.opm','area','','style="min-height:56px"')}</section>`}).join('')}</div>`;
}

/* ---------- view ---------- */
function view(){
  const hid=curH();
  if(!hid)return emptyView();
  const h=H()[hid];
  const list=hacks();
  const ts=teams(hid);
  const help=ts.filter(t=>t.ht.hulp).length;
  const tabs=[['opzet','Opzet'],['live','Live overzicht'],['team','Teams'],['na','Na de hackathon'],...(h.jury?.aan?[['jury','Jury']]:[])];
  let tab=S.hkTab;if(!tabs.some(x=>x[0]===tab))tab=h.status==='afgerond'?'na':(h.fase??-1)>=0?'live':'opzet';
  const sw=list.length>1?`<label class="f" for="hkSel" style="margin:0;min-width:200px"><span>Andere hackathon</span><select id="hkSel">${list.map(([id,x])=>`<option value="${esc(id)}"${id===hid?' selected':''}>${esc(x.naam||'Naamloze hackathon')}${x.datum?' · '+esc(nl(x.datum)):''}</option>`).join('')}</select></label>`:'';
  const body={opzet:vOpzet,live:vLive,team:vTeam,na:vNa,jury:vJury}[tab](hid,h);
  return `<div class="hk-head hk-noprint"><div><p class="hk-kick">Hackathon · ${esc(nl(h.datum))} · organisator ${esc(D.kName(h.kring||D.HOOFD))}</p><h2>${esc(h.naam||'Naamloze hackathon')}</h2></div><div class="row" style="align-items:flex-end">${sw}<button type="button" class="b o" data-act="hkNewOpen" aria-expanded="${!!S.hkNew}">Nieuwe hackathon</button></div></div>
  ${S.hkNew?`<div style="max-width:640px;margin:0 0 18px" class="hk-noprint">${newForm(true)}</div>`:''}
  <div class="hk-tabs hk-noprint" role="group" aria-label="Onderdelen van de hackathon">${tabs.map(([k,l])=>`<button type="button" data-act="hkTab" data-v="${k}" aria-pressed="${k===tab}">${l}${k==='live'&&help?`<span class="hk-n" aria-label="${help} vragen hulp">${help}</span>`:''}</button>`).join('')}</div>
  ${body}${credit}`;
}
S3.addView({key:'hackathon',label:'Hackathon',order:65,render:view});

/* ---------- live bijwerken bij typen ---------- */
function liveUpdate(t){
  const hid=curH();if(!hid)return;
  if(t.matches('[data-b^="'+HC+'|"][type=number]')){const el=$('#hkTot');if(el)el.textContent=FASEN.reduce((a,f,i)=>a+mins(H()[hid],i),0)}
  const b=$('#hkNext');
  if(b){const tid=b.dataset.id;const tt=teams(hid).find(x=>x.tid===tid);if(tt){const w=why(hid,tt.ht,faseOf(tt.ht)+1,tt.leden);b.disabled=!!w;const p=$('#hkWhy');if(p)p.textContent=w}}
  const cs=$('#hkCStart');if(cs){const ht=T()[cs.dataset.id];const ok=has(ht?.concept);cs.disabled=!ok;const p=$('#hkCWhy');if(p)p.hidden=ok}
  const ca=$('#hkCAanpas');if(ca){const ht=T()[ca.dataset.id];const ok=has(ht?.consent?.aanpassing);ca.disabled=!ok;const p=$('#hkCAWhy');if(p)p.hidden=ok}
  const m=(t.dataset.b||'').match(/\|consent\.leden\.(\d+)\.tekst$/);if(m){const el=document.querySelector('[data-hk-bz="'+m[1]+'"]');if(el)el.textContent=t.value.trim()||'(nog geen toelichting)'}
  const pw=$('#hkPitchWrap');if(pw){const tid=$('[data-act="hkCopy"]')?.dataset.id;const tt=teams(hid).find(x=>x.tid===tid);if(tt)pw.innerHTML=pitchCard(tt,H()[hid])}
}
document.addEventListener('input',e=>{
  if(S.view!=='hackathon')return;
  const t=e.target;
  const f=t.closest&&t.closest('form[data-hk]');
  if(f&&t.tagName==='INPUT'){const inp=f.querySelector('input:not([type=date])');const btn=f.querySelector('button.b');if(btn)btn.disabled=!(inp&&inp.value.trim())}
  if(t.closest&&t.closest('[data-b]'))liveUpdate(t);
});
document.addEventListener('change',e=>{
  const t=e.target;if(S.view!=='hackathon')return;
  if(t.id==='hkSel'){S.hkId=t.value;S.hkTab=null;S.hkTeam=null;S3.render(true);$('#hkSel')?.focus();return}
  if(t.id==='hkAls'){S.hkAls=t.value;return}
  if(t.id==='hkSoort'){S.hkSoort=t.value;return}
  if(t.id==='hkAllFase'){S.hkAll=+t.value;return}
  if(t.dataset&&t.dataset.hkTo){S.hkTo=S.hkTo||{};S.hkTo[t.dataset.hkTo]=t.value}
});

/* ---------- formulieren ---------- */
function refocus(sel){S3.render(true);const el=document.getElementById(sel);if(el)el.focus({preventScroll:true})}
function ensureHoofd(){if(!S.kringen[D.HOOFD])D.put('kringen',D.HOOFD,D.kringOf(D.HOOFD),true)}
function makeTeam(hid,naam,leden,extra={}){
  const h=H()[hid];if(!h)return null;
  ensureHoofd();
  const kid=uid();
  D.put('kringen',kid,{naam,soort:'werkgroep',ouder:h.kring||D.HOOFD,leden,facilitator:extra.facilitator||'',notulist:'',vertegenwoordiger:'',gemaakt:today(),hackathon:hid},true);
  const tid=tidOf(hid,kid);
  D.put(TC,tid,{hack:hid,kring:kid,naam,uitdaging:'',facilitator:'',tijdbewaker:'',fase:0,faseStart:0,faseMin:mins(h,0),hulp:false,inzichten:[],situatie:'',effect:'',hkw:'',uitkomst:'',criteria:'',doel:{},ideeen:[],tuners:[],concept:'',consent:null,consentOK:false,proto:{},test:{},pitch:{},jury:{},gemaakt:today(),...extra},true);
  h.teams=[...A(h,'teams'),kid];putH(hid);
  return {kid,tid};
}
document.addEventListener('submit',e=>{
  const f=e.target;if(!f.matches('form[data-hk]'))return;
  e.preventDefault();
  const kind=f.dataset.hk,id=f.dataset.id;
  const inp=f.querySelector('input[id^="hkIn-"]')||f.querySelector('#hkNaam');
  const v=(inp?.value||'').trim();
  if(!v){flash('Typ eerst een tekst');return}
  const iid=inp.id;
  if(kind==='new'){
    const hid=uid();
    D.put(HC,hid,{naam:v,datum:$('#hkDatum')?.value||today(),kring:$('#hkKring')?.value||S.kring,doel:'',uitdagingen:[],teams:[],minuten:FASEN.map(x=>x.min),fase:-1,faseStart:0,status:'voorbereiden',jury:{aan:false,criteria:[...JURYDEF]},gemaakt:today(),ts:Date.now()},true);
    S.hkId=hid;S.hkTab='opzet';S.hkNew=false;S3.render(true);flash('Hackathon aangemaakt. Voeg uitdagingen en teams toe.');$('#hkIn-uitd-'+hid)?.focus();return;
  }
  if(kind==='uitd'){const h=H()[id];if(!h)return;h.uitdagingen=[...A(h,'uitdagingen'),{id:uid(),titel:v,situatie:'',waarom:'',opdrachtgever:''}];putH(id);refocus(iid);return}
  if(kind==='team'){const L=($('#hkTeamLeden')?.value||'').split(',').map(s=>s.trim()).filter(Boolean);const r=makeTeam(id,v,[...new Set(L)]);if(r)flash('Team '+v+' aangemaakt als werkgroep');refocus(iid);return}
  if(kind==='lid'){const k=S.kringen[id];if(!k)return;k.leden=A(k,'leden');if(!k.leden.includes(v))k.leden.push(v);D.put('kringen',id,k,true);refocus(iid);return}
  if(kind==='jcrit'){const h=H()[id];if(!h)return;h.jury=h.jury||{};h.jury.criteria=[...A(h.jury,'criteria'),v];putH(id);refocus(iid);return}
  const ht=T()[id];if(!ht)return;
  if(kind==='inz'){const soort=$('#hkSoort')?.value||'observatie';S.hkSoort=soort;ht.inzichten=[...A(ht,'inzichten'),{id:uid(),tekst:v,soort,door:S.hkAls||''}];putT(id);refocus(iid);return}
  if(kind==='idee'){ht.ideeen=[...A(ht,'ideeen'),{id:uid(),tekst:v,door:S.hkAls||''}];putT(id);refocus(iid);return}
});

/* ---------- handelingen ---------- */
const getT=b=>{const id=b.dataset.id;const ht=T()[id];return ht?{id,ht}:null};
function toCard(){setTimeout(()=>{const c=document.getElementById('hkCard');if(c&&c.getBoundingClientRect().top<0)c.scrollIntoView({block:'start'})},0)}
S3.on('hkNewOpen',()=>{S.hkNew=!S.hkNew;if(S.hkNew)setTimeout(()=>$('#hkNaam')?.focus(),0)});
S3.on('hkTab',b=>{S.hkTab=b.dataset.v;});
S3.on('hkTeam',b=>{S.hkTeam=b.dataset.id;S.hkTab='team';});
S3.on('hkSee',b=>{const c=getT(b);if(!c)return false;const i=+b.dataset.i;const f=faseOf(c.ht);if(i===f+1)return advance(c);if(i<0||i>f)return false;S.hkSee=S.hkSee||{};S.hkSee[c.id]=i;toCard()});
S3.on('hkNext',b=>advance(getT(b)));
function advance(c){
  if(!c)return false;const hid=c.ht.hack,h=H()[hid];if(!h)return false;
  const t=teams(hid).find(x=>x.tid===c.id);const f=faseOf(c.ht);if(f>=LASTF)return false;
  const w=why(hid,c.ht,f+1,t?.leden||[]);if(w){flash(w);return false}
  c.ht.fase=f+1;c.ht.faseStart=Date.now();c.ht.faseMin=mins(h,f+1);putT(c.id);
  S.hkSee=S.hkSee||{};S.hkSee[c.id]=f+1;toCard();
  setTimeout(()=>$('#hkH')?.focus({preventScroll:true}),0);
}
S3.on('hkTimer',b=>{const c=getT(b);if(!c)return false;const h=H()[c.ht.hack];c.ht.faseStart=Date.now();c.ht.faseMin=mins(h,faseOf(c.ht));putT(c.id);flash('Timer gestart: '+c.ht.faseMin+' minuten voor '+FASEN[faseOf(c.ht)].t)});
S3.on('hkHulp',b=>{const c=getT(b);if(!c)return false;const on=b.dataset.v==='1';c.ht.hulp=on;c.ht.hulpSinds=on?Date.now():0;putT(c.id);flash(on?'De organisatie ziet dat jullie hulp vragen':'Hulpvraag afgehandeld')});
S3.on('hkStartAll',b=>{
  const hid=b.dataset.id,h=H()[hid];if(!h)return false;const i=+($('#hkAllFase')?.value??0);const now=Date.now();let ahead=0;
  for(const t of teams(hid)){if(faseOf(t.ht)>i){ahead++;continue}t.ht.fase=i;t.ht.faseStart=now;t.ht.faseMin=mins(h,i);putT(t.tid)}
  h.fase=i;h.faseStart=now;if(h.status!=='afgerond')h.status='bezig';putH(hid);S.hkAll=Math.min(i+1,LASTF);
  flash(FASEN[i].t+' gestart voor alle teams'+(ahead?`; ${ahead} ${ahead===1?'team is':'teams zijn'} al verder`:''));
});
S3.on('hkStopAll',b=>{const hid=b.dataset.id,h=H()[hid];if(!h)return false;for(const t of teams(hid)){if(t.ht.faseStart){t.ht.faseStart=0;putT(t.tid)}}h.faseStart=0;putH(hid);flash('Alle timers gestopt')});
S3.on('hkJury',b=>{const h=H()[b.dataset.id];if(!h)return false;h.jury=h.jury||{criteria:[...JURYDEF]};h.jury.aan=!h.jury.aan;if(!Array.isArray(h.jury.criteria))h.jury.criteria=[...JURYDEF];putH(b.dataset.id)});
S3.on('hkDelJC',b=>{const id=b.dataset.id,h=H()[id];if(!h)return false;const i=+b.dataset.k;const a=A(h.jury,'criteria');const [x]=a.splice(i,1);putH(id);flash('Criterium verwijderd',()=>{const hh=H()[id];if(hh){hh.jury.criteria.splice(i,0,x);putH(id)}})});
S3.on('hkDelU',b=>{const id=b.dataset.id,h=H()[id];if(!h)return false;const a=A(h,'uitdagingen');const i=a.findIndex(u=>u.id===b.dataset.k);if(i<0)return false;const [x]=a.splice(i,1);putH(id);flash('Uitdaging verwijderd: '+short(x.titel),()=>{const hh=H()[id];if(hh){hh.uitdagingen.splice(i,0,x);putH(id)}})});
S3.on('hkDelLid',b=>{const kid=b.dataset.id,k=S.kringen[kid];if(!k)return false;const i=+b.dataset.i;const [n]=k.leden.splice(i,1);D.put('kringen',kid,k,true);flash(n+' verwijderd',()=>{const kk=S.kringen[kid];if(kk){kk.leden.splice(i,0,n);D.put('kringen',kid,kk,true)}})});
const kringEmpty=kid=>!Object.values(S.drivers).some(d=>(d.kring||D.HOOFD)===kid)&&!Object.values(S.domeinen||{}).some(d=>(d.kring||D.HOOFD)===kid);
function dropTeam(hid,kid){
  // geeft een functie terug die alles herstelt
  const h=H()[hid],tid=tidOf(hid,kid);const ht=clone(T()[tid]||null);const k=S.kringen[kid]?clone(S.kringen[kid]):null;
  const idx=A(h,'teams').indexOf(kid);
  if(idx>=0)h.teams.splice(idx,1);
  if(ht)D.remove(TC,tid);
  const dropK=k&&k.hackathon===hid&&kringEmpty(kid);
  if(dropK){D.remove('kringen',kid);if(S.kring===kid)D.setKring(D.HOOFD)}
  return ()=>{if(dropK)D.put('kringen',kid,k,true);if(ht)D.put(TC,tid,ht,true);const hh=H()[hid];if(hh&&!A(hh,'teams').includes(kid)){hh.teams=A(hh,'teams');hh.teams.splice(Math.max(0,idx),0,kid);putH(hid)}};
}
S3.on('hkDelTeam',b=>{const hid=b.dataset.id,kid=b.dataset.k;if(!H()[hid])return false;const n=D.kName(kid);const undo=dropTeam(hid,kid);putH(hid);flash('Team '+n+' verwijderd',undo)});
S3.on('hkDelHack',b=>{
  const hid=b.dataset.id,h=H()[hid];if(!h)return false;const copy=clone(h);
  const undos=[...A(h,'teams')].map(kid=>dropTeam(hid,kid));
  D.remove(HC,hid);if(S.hkId===hid)S.hkId=null;S.hkTab=null;
  flash('Hackathon verwijderd. Teamkringen met drivers blijven bestaan.',()=>{D.put(HC,hid,{...copy,teams:[]},true);for(const u of undos)u();const hh=H()[hid];if(hh){hh.teams=copy.teams;putH(hid)}S.hkId=hid});
});
S3.on('hkDelX',b=>{
  const c=getT(b);if(!c)return false;const [key,xid]=b.dataset.k.split(':');const a=A(c.ht,key);const i=a.findIndex(x=>x.id===xid);if(i<0)return false;
  const [x]=a.splice(i,1);const id=c.id;putT(id);
  flash('Verwijderd: '+short(x.tekst),()=>{const hh=T()[id];if(hh){hh[key]=A(hh,key);hh[key].splice(Math.min(i,hh[key].length),0,x);putT(id)}});
});
S3.on('hkBundel',b=>{const c=getT(b);if(!c)return false;const obs=A(c.ht,'inzichten').filter(x=>(x.soort||'observatie')!=='gebruiker').map(x=>x.tekst);c.ht.situatie=obs.join('. ').replace(/\.\./g,'.');putT(c.id);flash('Observaties overgenomen. Maak er nu een korte, feitelijke situatie van.')});
S3.on('hkTuner',b=>{const c=getT(b);if(!c)return false;const n=b.dataset.v;const Tn=c.ht.tuners=A(c.ht,'tuners');const i=Tn.indexOf(n);if(i>=0)Tn.splice(i,1);else{if(Tn.length>=3){flash('Kies hoogstens drie tuners');return false}Tn.push(n)}putT(c.id)});
S3.on('hkCStart',b=>{
  const c=getT(b);if(!c)return false;if(!has(c.ht.concept)){flash('Beschrijf eerst het concept');return false}
  const k=D.kringOf(c.ht.kring);const L=k?.leden||[];if(!L.length){flash('Voeg eerst teamleden toe');return false}
  const now=Date.now();c.ht.consent={ronde:1,start:now,eind:now+3*60000,leden:L.map(l=>({lid:l,keuze:'',tekst:''})),aanpassingen:[],zorgen:[],aanpassing:''};c.ht.consentOK=false;putT(c.id);
});
S3.on('hkKeuze',b=>{const c=getT(b);if(!c||!c.ht.consent)return false;const m=A(c.ht.consent,'leden')[+b.dataset.i];if(!m)return false;m.keuze=m.keuze===b.dataset.v?'':b.dataset.v;putT(c.id)});
S3.on('hkCAanpas',b=>{
  const c=getT(b);if(!c)return false;const o=c.ht.consent;if(!o)return false;
  if(!has(o.aanpassing)){flash('Beschrijf eerst wat jullie aanpassen');return false}
  const M=A(o,'leden');const bz=M.filter(m=>m.keuze==='bezwaar');
  o.aanpassingen=A(o,'aanpassingen');for(const m of bz)o.aanpassingen.push({lid:m.lid,bezwaar:m.tekst||'',aanpassing:o.aanpassing.trim(),ronde:o.ronde||1});
  o.zorgen=A(o,'zorgen');for(const m of M)if(m.keuze==='zorg')o.zorgen.push({lid:m.lid,tekst:m.tekst||'',ronde:o.ronde||1});
  o.ronde=(o.ronde||1)+1;for(const m of M){m.keuze='';m.tekst=''}o.aanpassing='';const now=Date.now();o.start=now;o.eind=now+3*60000;putT(c.id);
  flash('Aanpassing vastgelegd. Ronde '+o.ronde+': iedereen signaleert opnieuw.');
});
S3.on('hkCOK',b=>{
  const c=getT(b);if(!c)return false;const o=c.ht.consent;if(!o)return false;const M=A(o,'leden');
  if(!M.length||M.some(m=>!m.keuze)||M.some(m=>m.keuze==='bezwaar')){flash('Nog niet iedereen heeft gesignaleerd, of er is een bezwaar');return false}
  o.zorgen=A(o,'zorgen');for(const m of M)if(m.keuze==='zorg')o.zorgen.push({lid:m.lid,tekst:m.tekst||'',ronde:o.ronde||1});
  c.ht.consentOK=true;o.eind=0;putT(c.id);flash('Consent vastgelegd. Op naar het prototype.');
});
S3.on('hkCReset',b=>{const c=getT(b);if(!c)return false;const prev=clone(c.ht.consent),pok=c.ht.consentOK,id=c.id;c.ht.consent=null;c.ht.consentOK=false;putT(id);flash('Consentronde gewist',()=>{const hh=T()[id];if(hh){hh.consent=prev;hh.consentOK=pok;putT(id)}})});
S3.on('hkScore',b=>{const c=getT(b);if(!c)return false;c.ht.jury=c.ht.jury||{};const k=b.dataset.k,n=+b.dataset.v;c.ht.jury[k]=c.ht.jury[k]===n?0:n;putT(c.id)});
S3.on('hkAfrond',b=>{const h=H()[b.dataset.id];if(!h)return false;h.status='afgerond';h.faseStart=0;putH(b.dataset.id);flash('Hackathon afgerond')});
S3.on('hkCopy',b=>{
  const c=getT(b);if(!c)return false;const h=H()[c.ht.hack];const t=teams(c.ht.hack).find(x=>x.tid===c.id);if(!t||!h)return false;
  const txt=pitchText(t,h);
  try{navigator.clipboard.writeText(txt).then(()=>flash('Pitchkaart gekopieerd'),()=>flash('Kopiëren lukte niet. Selecteer de tekst zelf.'))}catch(e){flash('Kopiëren lukte niet. Selecteer de tekst zelf.')}
  return false;
});
S3.on('hkGoDrv',b=>{const d=S.drivers[b.dataset.id];if(!d){flash('Deze driver bestaat niet meer');return false}D.setKring(d.kring||D.HOOFD);S.open=b.dataset.id;S.filter='';location.hash='backlog';setTimeout(()=>document.getElementById('it-'+b.dataset.id)?.scrollIntoView({block:'start'}),0);return false});
S3.on('hkGoOverleg',b=>{const id=b.dataset.id,d=S.drivers[id];if(!d){flash('Deze driver bestaat niet meer');return false}D.setKring(d.kring||D.HOOFD);S.sel=id;D.ensureLeden(d);D.put('drivers',id,d,true);location.hash='overleg';return false});

/* doorzetten als driver */
function door(hid,tid,to){
  const h=H()[hid],ht=T()[tid];if(!h||!ht)return null;
  const t=teams(hid).find(x=>x.tid===tid);if(!t)return null;
  const u=uitd(h,ht.uitdaging)||{};
  const did=uid();
  const concept=String(ht.concept||'').trim();
  const volg=String(ht.pitch?.volgende||'').trim();
  const leer=String(ht.test?.geleerd||'').trim();
  const zorgen=A(ht.consent,'zorgen').map(z=>z.lid+': '+(z.tekst||'zorg zonder toelichting')).join('; ');
  const situatie=String(ht.situatie||u.situatie||'').trim(),behoefte=String(ht.hkw||'').trim();
  const notitie=['Resultaat van de hackathon “'+(h.naam||'')+'”, team '+t.naam+'.',leer&&'Geleerd bij het testen: '+leer,zorgen&&'Zorgen uit de consentronde van het team: '+zorgen].filter(Boolean).join(' ');
  const d={titel:String(ht.pitch?.titel||u.titel||('Resultaat '+t.naam)).trim(),spanning:'Uit de hackathon “'+(h.naam||'')+'”: '+(behoefte||u.titel||''),melder:t.naam,
    situatie,effect:String(ht.effect||'').trim(),impact:String(u.waarom||'').trim(),behoefte,uitkomst:String(ht.uitkomst||'').trim(),voorwaarden:'',criteria:crit(ht).join('\n'),
    prio:'middel',eigenaar:A(ht,'tuners')[0]||ht.facilitator||'',status:concept?'voorstel':(situatie&&behoefte?'driver':'spanning'),gemaakt:today(),kring:to,
    herkomst:[{van:t.kid,naar:to,datum:today(),notitie,door:ht.facilitator||''}],
    overleg:{stap:0,ronde:1,v2:true,voorstel:concept?concept+(volg?'\n\nEerste stap: '+volg:'')+(leer?'\n\nGetest: '+leer:''):'',leden:[]},
    besluit:{evaluatie:plusDays(42),criteria:crit(ht).join('\n')},
    hackathon:{id:hid,team:tid}};
  D.put('drivers',did,d,true);
  const prev=ht.doorgezet||null;ht.doorgezet={driver:did,kring:to,datum:today()};putT(tid);
  return ()=>{D.remove('drivers',did);const hh=T()[tid];if(hh){hh.doorgezet=prev;putT(tid)}};
}
S3.on('hkDoor',b=>{
  const tid=b.dataset.id,ht=T()[tid];if(!ht)return false;const to=$('#hkTo-'+CSS.escape(tid))?.value||H()[ht.hack]?.kring||D.HOOFD;
  const undo=door(ht.hack,tid,to);if(!undo)return false;flash('Doorgezet als driver naar '+D.kName(to),undo);
});
S3.on('hkAll',b=>{
  const hid=b.dataset.id,h=H()[hid];if(!h)return false;const us=[];
  for(const t of teams(hid)){if(t.ht.doorgezet&&S.drivers[t.ht.doorgezet.driver])continue;const to=$('#hkTo-'+CSS.escape(t.tid))?.value||h.kring||D.HOOFD;const u=door(hid,t.tid,to);if(u)us.push(u)}
  flash(us.length+' resultaten doorgezet als driver',()=>us.forEach(u=>u()));
});

/* ---------- coach ---------- */
S3.on('hkAiDrop',b=>{delete S.aiOut[b.dataset.id]});
S3.on('hkAiHkw',b=>{aiHkw(b.dataset.id);return false});
S3.on('hkAiPitch',b=>{aiPitch(b.dataset.id);return false});
S3.on('hkAiHkwTake',b=>{const c=getT(b);if(!c)return false;const k='hkw-'+c.id,a=S.aiOut[k];if(!a)return false;const prev={hkw:c.ht.hkw,uitkomst:c.ht.uitkomst,criteria:c.ht.criteria},id=c.id;
  if(has(a.hkw))c.ht.hkw=a.hkw;if(has(a.uitkomst))c.ht.uitkomst=a.uitkomst;if(has(a.criteria))c.ht.criteria=a.criteria;delete S.aiOut[k];putT(id);
  flash('Overgenomen. Pas het gerust aan.',()=>{const hh=T()[id];if(hh){Object.assign(hh,prev);putT(id)}})});
S3.on('hkAiPitchTake',b=>{const c=getT(b);if(!c)return false;const k='pit-'+c.id,a=S.aiOut[k];if(!a)return false;const id=c.id;const prev=clone(c.ht.pitch||{});c.ht.pitch=c.ht.pitch||{};
  for(const f of ['titel','kern','volgende'])if(has(a[f]))c.ht.pitch[f]=a[f];delete S.aiOut[k];putT(id);
  flash('Overgenomen. Pas het gerust aan.',()=>{const hh=T()[id];if(hh){hh.pitch=prev;putT(id)}})});
const s=x=>typeof x==='string'?x.trim():'';
async function aiHkw(tid){
  const ht=T()[tid];if(!ht)return;const h=H()[ht.hack]||{};const u=uitd(h,ht.uitdaging)||{};const k='hkw-'+tid;
  const r=await S3.ask(k,`Je bent een coach in design thinking en Sociocratie 3.0 en helpt een team tijdens een hackathon in een Nederlandse organisatie. Maak van de inzichten hieronder één scherpe Hoe-kunnen-we-vraag. Die vraag is de requirement in S3: wat er nodig is, zonder al een oplossing te noemen. Niet te breed, niet te smal. Geef ook een beoogde uitkomst en twee tot vier toetsbare acceptatiecriteria, elk op een eigen regel. Schrijf kort, helder Nederlands zonder jargon.
Antwoord uitsluitend met JSON: {"hkw":"Hoe kunnen we ...?","uitkomst":"wat er na afloop waarneembaar anders is","criteria":"criterium 1\\ncriterium 2"}
Uitdaging: ${JSON.stringify({titel:u.titel||'',situatie:u.situatie||'',waarom:u.waarom||''})}
Inzichten van het team: ${JSON.stringify(A(ht,'inzichten').map(x=>x.tekst))}
Situatie: ${JSON.stringify(ht.situatie||'')}; effect: ${JSON.stringify(ht.effect||'')}; huidige vraag: ${JSON.stringify(ht.hkw||'')}`);
  if(r&&has(r.hkw))S.aiOut[k]={hkw:s(r.hkw),uitkomst:s(r.uitkomst),criteria:s(r.criteria)};else if(r!==null)flash('De coach gaf geen bruikbaar antwoord');
  S3.render(true);
}
async function aiPitch(tid){
  const ht=T()[tid];if(!ht)return;const h=H()[ht.hack]||{};const t=teams(ht.hack).find(x=>x.tid===tid);if(!t)return;const k='pit-'+tid;
  const r=await S3.ask(k,`Je bent een coach in design thinking en Sociocratie 3.0. Een hackathonteam in een Nederlandse organisatie pitcht zo meteen. Maak hun pitchkaart strakker: een pakkende maar eerlijke titel (max 8 woorden), de kern in één zin (wat lossen we op, voor wie, en hoe), en een concrete volgende stap waarmee een kring in de organisatie direct verder kan. Verander het concept niet en verzin geen resultaten. Kort, helder Nederlands.
Antwoord uitsluitend met JSON: {"titel":"...","kern":"...","volgende":"...","tip":"één zin tip voor de pitch zelf"}
Pitchkaart: ${JSON.stringify(pitchText(t,h))}`);
  if(r&&(has(r.titel)||has(r.kern)))S.aiOut[k]={titel:s(r.titel),kern:s(r.kern),volgende:s(r.volgende),tip:s(r.tip)};else if(r!==null)flash('De coach gaf geen bruikbaar antwoord');
  S3.render(true);
}

/* ---------- voorbeeld ---------- */
S3.on('hkSeed',()=>{
  const hid=uid(),now=Date.now(),min=60000;
  const U=[{id:uid(),titel:'Onboarding nieuwe medewerkers',situatie:'Nieuwe medewerkers krijgen hun laptop en accounts vaak pas na een paar dagen, en weten niet wie hun vaste aanspreekpunt is.',waarom:'Een rommelige start kost weken productiviteit en is een van de redenen dat mensen in hun eerste jaar vertrekken.',opdrachtgever:'HR'},
    {id:uid(),titel:'Minder vergaderdruk',situatie:'Medewerkers zitten gemiddeld veertien uur per week in overleg. Bij veel overleggen is niet duidelijk wat het doel is of wat er besloten moet worden.',waarom:'Er blijft te weinig tijd over voor geconcentreerd werk, en besluiten blijven liggen.',opdrachtgever:'Directie'},
    {id:uid(),titel:'Duurzaam reizen',situatie:'Zeven op de tien medewerkers komen alleen met de auto, ook bij afstanden onder de tien kilometer.',waarom:'De organisatie wil de uitstoot van woon-werkverkeer in 2030 halveren.',opdrachtgever:'Facilitair'}];
  D.put(HC,hid,{naam:'Hackathon Samen beter werken',datum:today(),kring:S.kring,doel:'Medewerkers zelf oplossingen laten bedenken voor drie vraagstukken die de directie al lang op tafel heeft liggen.',uitdagingen:U,teams:[],minuten:FASEN.map(x=>x.min),fase:4,faseStart:now-35*min,status:'bezig',jury:{aan:false,criteria:[...JURYDEF]},gemaakt:today(),ts:now},true);
  const a=makeTeam(hid,'Team Welkom',['Anna','Bram','Chantal','Dirk'],{uitdaging:U[0].id,facilitator:'Anna',tijdbewaker:'Bram',fase:6,faseStart:now-8*min,faseMin:30,
    inzichten:[{id:uid(),tekst:'Twee van de drie nieuwe collega’s hadden op dag 1 geen werkende laptop',soort:'observatie',door:'Bram'},{id:uid(),tekst:'“Ik wist niet aan wie ik iets mocht vragen zonder dom over te komen.”',soort:'citaat',door:'Chantal'},{id:uid(),tekst:'Sanne, 28, beleidsmedewerker, eerste baan na haar studie',soort:'gebruiker',door:'Dirk'},{id:uid(),tekst:'De IT-aanvraag wordt pas gedaan als het contract getekend terug is',soort:'observatie',door:'Anna'}],
    situatie:'Nieuwe medewerkers hebben in hun eerste week vaak geen werkende laptop en geen vast aanspreekpunt. De IT-aanvraag start pas na het tekenen van het contract.',effect:'Ze voelen zich onwelkom, durven weinig te vragen en zijn pas na weken echt aan het werk.',
    hkw:'Hoe kunnen we ervoor zorgen dat een nieuwe collega zich op de eerste dag welkom voelt en meteen aan de slag kan?',uitkomst:'Nieuwe medewerkers hebben op dag 1 een werkende laptop en weten wie hun maatje is.',criteria:'Op dag 1 werkt de laptop bij 9 van de 10 nieuwe medewerkers\nElke nieuwe medewerker heeft vóór dag 1 contact gehad met een maatje\nNa vier weken geeft de nieuwe medewerker de start minstens een 8',
    doel:{helder:true,organisatie:true,relevant:true,passend:true},
    ideeen:[{id:uid(),tekst:'Een maatje uit het eigen team, al voor de eerste dag',door:'Chantal'},{id:uid(),tekst:'IT-aanvraag direct bij het mondelinge ja',door:'Anna'},{id:uid(),tekst:'Welkomstpakket thuisgestuurd',door:'Dirk'},{id:uid(),tekst:'Eerste-week-app met een checklist',door:'Bram'},{id:uid(),tekst:'Lunch met de directeur in week 2',door:'Dirk'}],
    tuners:['Anna','Chantal'],
    concept:'Elke nieuwe medewerker krijgt een maatje uit het eigen team, dat vóór de eerste dag belt. HR vraagt laptop en accounts aan zodra de kandidaat mondeling ja zegt, niet pas na het getekende contract. Het maatje en de nieuwe collega lopen in week 1 samen een korte checklist door.',
    consent:{ronde:2,start:0,eind:0,leden:[{lid:'Anna',keuze:'consent',tekst:''},{lid:'Bram',keuze:'consent',tekst:''},{lid:'Chantal',keuze:'zorg',tekst:'Hebben maatjes hier wel tijd voor?'},{lid:'Dirk',keuze:'consent',tekst:''}],aanpassingen:[{lid:'Bram',bezwaar:'Als de IT-aanvraag al bij een mondeling ja start, betalen we licenties voor mensen die afhaken.',aanpassing:'De aanvraag start bij het mondelinge ja, maar de licenties gaan pas aan op de dag van indiensttreding.',ronde:1}],zorgen:[{lid:'Chantal',tekst:'Hebben maatjes hier wel tijd voor?',ronde:2}],aanpassing:''},consentOK:true,
    proto:{wat:'Een belscript voor het maatje, een checklist voor week 1 en een aangepast HR-formulier.',link:'Gedeelde map Hackathon / Team Welkom',vragen:'Vinden nieuwe collega’s het prettig om vooraf gebeld te worden?'},
    test:{wat:'Met drie collega’s die het afgelopen halfjaar begonnen zijn het belscript nagespeeld en de checklist doorgelopen.',geleerd:'Het telefoontje vooraf werd het meest gewaardeerd. De checklist was te lang.',anders:'Checklist teruggebracht van 15 naar 6 punten.'},
    pitch:{titel:'Welkom vanaf de eerste minuut',kern:'Een maatje dat vooraf belt en een laptop die op dag 1 werkt, zodat nieuwe collega’s meteen meedoen.',volgende:'HR en IT proberen dit drie maanden uit bij alle nieuwe medewerkers en evalueren daarna.'}});
  makeTeam(hid,'Team Focus',['Eva','Farid','Gina'],{uitdaging:U[1].id,facilitator:'Farid',tijdbewaker:'Gina',fase:4,faseStart:now-35*min,faseMin:120,
    inzichten:[{id:uid(),tekst:'In de agenda van Eva stonden vorige week 16 overleggen',soort:'observatie',door:'Eva'},{id:uid(),tekst:'“Ik ga vaak mee omdat ik bang ben iets te missen.”',soort:'citaat',door:'Farid'}],
    situatie:'Veel overleggen hebben geen doel of agenda, en mensen schuiven aan uit angst iets te missen.',effect:'Weinig tijd voor geconcentreerd werk en besluiten die blijven liggen.',
    hkw:'Hoe kunnen we overleggen zo inrichten dat alleen wie nodig is erbij zit en er iets besloten wordt?',uitkomst:'Minder uren in overleg en meer besluiten per overleg.',criteria:'Elk overleg heeft vooraf een doel en agenda\nGemiddeld twee uur per week minder in overleg per medewerker',doel:{helder:true,organisatie:true,relevant:true,passend:true},
    ideeen:[{id:uid(),tekst:'Geen agenda, geen overleg',door:'Gina'},{id:uid(),tekst:'Besluitenlijst die iedereen kan lezen',door:'Eva'},{id:uid(),tekst:'Overlegvrije ochtenden',door:'Farid'}],tuners:['Eva','Gina'],
    concept:'Een overleg zonder doel en agenda gaat niet door. Besluiten komen in een gedeelde lijst, zodat je niet hoeft aan te schuiven om op de hoogte te blijven. Dinsdag- en donderdagochtend zijn overlegvrij.',
    consent:{ronde:1,start:0,eind:0,leden:[{lid:'Eva',keuze:'consent',tekst:''},{lid:'Farid',keuze:'consent',tekst:''},{lid:'Gina',keuze:'consent',tekst:''}],aanpassingen:[],zorgen:[],aanpassing:''},consentOK:true,
    proto:{wat:'Een agendasjabloon van één pagina en een voorbeeld van de besluitenlijst.',link:'',vragen:''}});
  makeTeam(hid,'Team Onderweg',['Hanna','Ivo','Jesse'],{uitdaging:U[2].id,facilitator:'Ivo',tijdbewaker:'Jesse',fase:2,faseStart:now-58*min,faseMin:45,hulp:true,hulpSinds:now-4*min,
    inzichten:[{id:uid(),tekst:'De fietsenstalling staat vol met kapotte fietsen',soort:'observatie',door:'Hanna'},{id:uid(),tekst:'“Met de fiets kom ik bezweet aan en er is geen douche.”',soort:'citaat',door:'Jesse'}],
    situatie:'De meeste medewerkers rijden alleen met de auto, ook over korte afstanden. De stalling is vol en er zijn geen douches.',effect:'Hoge uitstoot en volle parkeerplaatsen.',
    hkw:'Hoe kunnen we het voor collega’s binnen tien kilometer aantrekkelijker maken om niet met de auto te komen?',uitkomst:'Meer collega’s komen op de fiets of met het ov.',criteria:'Het aandeel autoritten onder tien kilometer daalt in drie maanden met een kwart',doel:{helder:true,organisatie:true,relevant:true,passend:true},
    ideeen:[{id:uid(),tekst:'Douche en kluisjes bij de stalling',door:'Jesse'},{id:uid(),tekst:'Fietsplan via de werkgever',door:'Hanna'}],tuners:[]});
  S.hkId=hid;S.hkTab='live';S.hkTeam=a?a.tid:null;
  flash('Voorbeeld-hackathon geladen met drie teams');
});
}
