/* S3 Teamkompas: module Verslag en export (tab #verslag). Zie API.md. */
{
if(window.S3){
const S3=window.S3,S=S3.state,D=S3.data;
const {esc,nl,today,parse,ymd,plusMonths,plusDays,STAGES,flash,title,stageOf,statusLabel,overdue,clone}=S3.util;

const COLS=['drivers','domeinen','kringen','overleggen','lgroepen','lpunten','rollen','selecties','reviews','voorstellen','instellingen','hackathons','hteams'];
const OPEN=['spanning','driver','voorstel','consent'];
const MIN_LT=3; // minimaal aantal besluiten voor een betrouwbare doorlooptijd
const SOON=30;  // evaluaties binnen zoveel dagen tonen in het leidingoverzicht
const PER=[['maand','Laatste maand'],['kwartaal','Laatste kwartaal'],['jaar','Dit jaar'],['alles','Alles']];
const BER=[['kring','Huidige kring'],['alle','Alle kringen']];
const T=window.S3TAAL.T,perNaam=p=>p[0]==='jaar'?T('jaar'):p[1];
const X={bereik:'kring',periode:'jaar',dl:undefined,copy:null,copyFocus:false,focusAfter:null,restore:null,sum:null};

/* ---------- stijl ---------- */
const css=document.createElement('style');
css.textContent=`
.ex-sel{display:flex;flex-wrap:wrap;gap:14px 24px;margin-bottom:18px}
.ex-sel .ex-l{display:block;font-size:14px;font-weight:500;margin-bottom:4px}
.ex-seg{display:flex;flex-wrap:wrap;gap:6px;border:0;border-radius:0;overflow:visible}
.ex-seg button{min-height:44px;padding:8px 14px;border:1px solid var(--field)!important;border-radius:8px}
.ex-seg button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)!important}
.ex-kpi{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr))}
.ex-kpi>div{background:var(--soft);border-radius:10px;padding:12px 14px;font-size:14px;color:var(--mut)}
.ex-kpi b{display:block;font-size:clamp(32px,6vw,44px);line-height:1.05;font-weight:500;color:var(--ink);font-variant-numeric:tabular-nums}
.ex-kpi b.hot{color:var(--accink)}
.ex-kpi small{display:block;font-size:13px;margin-top:4px;line-height:1.35}
.ex-bars{display:grid;gap:8px;margin:0;padding:0;list-style:none}
.ex-bar{display:grid;grid-template-columns:minmax(0,11em) minmax(0,1fr) 2.6em;gap:10px;align-items:center;font-size:15px}
.ex-bar>span:first-child{overflow-wrap:anywhere;line-height:1.25}
.ex-tr{height:14px;background:var(--soft);border:1px solid var(--field);border-radius:4px;overflow:hidden}
.ex-tr i{display:block;height:100%;background:var(--accink)}
.ex-bar b{text-align:right;font-weight:500;font-variant-numeric:tabular-nums}
.ex-btns{display:flex;flex-wrap:wrap;gap:8px}
.ex-copy textarea{min-height:220px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:16px}
.ex-file{margin:6px 0 10px}
.ex-rep h3{font-size:19px;margin:24px 0 8px;padding-top:16px;border-top:1px solid var(--line)}
.ex-rep h4{font-size:16px;margin:16px 0 6px}
.ex-rep h5{font-size:16px;margin:0 0 4px}
.ex-rep h6{font-size:15px;margin:10px 0 4px}
.ex-rep ul{margin:0 0 10px;padding-left:20px}
.ex-rep ul ul{margin:2px 0 4px}
.ex-rep li{margin:2px 0}
.ex-rep .ex-it{border-left:3px solid var(--line);padding:2px 0 2px 12px;margin:0 0 14px;overflow-wrap:anywhere}
.ex-rep .ex-it p{margin:0 0 4px}
.ex-rep .ex-lead{border:1px solid var(--field);border-radius:10px;padding:4px 14px 6px;margin-top:16px;background:var(--soft)}
.ex-rep .ex-lead>h3:first-child{border-top:0;padding-top:6px;margin-top:6px}
.ex-rep .ex-lead table{margin-bottom:12px}
.ex-sum{white-space:pre-line}
@media(max-width:600px){.ex-rep h3{font-size:18px}.ex-rep .ex-lead{padding:4px 10px 6px}.ex-rep table.stack{font-size:15px}.ex-rep .stack tr{border-bottom:1px solid var(--line)}.ex-rep .stack td::before{font-size:13px}}
@media(max-width:420px){.ex-bar{grid-template-columns:minmax(0,1fr) 2.6em}.ex-bar>.ex-tr{grid-column:1/-1;grid-row:2}
  .ex-kpi{grid-template-columns:repeat(2,minmax(0,1fr))}.ex-kpi>div{padding:10px 12px}.ex-kpi>div:last-child{grid-column:1/-1}.ex-kpi b{font-size:32px}}
body.meet .ex-kpi>div{font-size:17px}body.meet .ex-rep{font-size:19px}
`;
document.head.appendChild(css);

/* ---------- downloads eenmalig bepalen ---------- */
(async()=>{let d=null;try{d=await window.claude?.use?.('downloads')}catch(e){d=null}X.dl=d&&typeof d.save==='function'?d:null;S3.render()})();

/* ---------- hulpjes ---------- */
const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const brk=s=>esc(s).replace(/\r?\n/g,'<br>');
const one=s=>String(s??'').replace(/\s*\r?\n\s*/g,' ').trim();
const mdx=s=>one(s).replace(/([\\`*_[\]<>#|])/g,'\\$1');
const slug=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'kring';
const fmt=n=>n==null?'—':Number(n).toLocaleString('nl-NL',{maximumFractionDigits:1});
const plural=(n,een,meer)=>n+' '+(n===1?een:meer);
const word=(n,een,meer)=>n===1?een:meer;
function periodStart(p){
  if(p==='maand')return plusMonths(-1);
  if(p==='kwartaal')return plusMonths(-3);
  if(p==='jaar'){const t=parse(today());const y=t.getMonth()>=T('jaarStart')?t.getFullYear():t.getFullYear()-1;return ymd(new Date(y,T('jaarStart'),1))}
  return '';
}
const inP=(s,start)=>typeof s==='string'&&!!parse(s)&&s>=start;
const days=(a,b)=>{const x=parse(a),y=parse(b);return x&&y?Math.max(0,Math.round((y-x)/864e5)):null};
const selKey=()=>X.bereik+'|'+X.periode+'|'+S.kring;
const kOf=d=>(d&&d.kring)||D.HOOFD||'hoofd';
const isClosed=d=>d.status==='klaar'&&!!d.gesloten;
/* Stand van een besluit, met het verschil tussen afgerond en gesloten */
function stand(d){
  if(d.status==='klaar')return d.gesloten?'Gesloten zonder besluit':'Afgerond (geëvalueerd en beëindigd)';
  if(d.status!=='besluit')return 'In herziening ('+statusLabel(d).toLowerCase()+')';
  return overdue(d)?'Loopt, evaluatie is aan de beurt':'Loopt';
}
const zorgTxt=z=>`${one(z.lid||'Onbekend')}${z.ronde>1?' (ronde '+z.ronde+')':''}: ${one(z.tekst)||'(geen toelichting)'}`;

/* ---------- gegevensmodel ---------- */
function model(){
  D.cur();
  const start=periodStart(X.periode);
  const alle=X.bereik==='alle';
  let ids=alle?D.kringen().map(k=>k.id):[S.kring];
  if(alle){const extra=new Set();for(const c of ['drivers','domeinen'])for(const o of Object.values(S[c]||{})){const k=kOf(o);if(!ids.includes(k))extra.add(k)}ids=[...ids,...extra]}
  const all=D.listDrivers(alle?null:S.kring);
  const doms=Object.entries(S.domeinen||{}).map(([id,d])=>({id,...d}));
  const st=d=>stageOf(d.status).k;
  const ks=ids.map(id=>{
    const ds=all.filter(d=>D.inKring(d,id));
    const bes=ds.filter(d=>inP(d.besluit?.datum,start)).sort((a,b)=>b.besluit.datum.localeCompare(a.besluit.datum));
    const dm=doms.filter(d=>D.inKring(d,id)).sort((a,b)=>String(a.naam||'').localeCompare(String(b.naam||'')));
    const open=STAGES.filter(s=>OPEN.includes(s.k)).map(s=>({t:s.t,items:ds.filter(d=>st(d)===s.k)})).filter(g=>g.items.length);
    const dicht=ds.filter(d=>isClosed(d)&&!d.besluit?.datum);
    return {id,naam:D.kName(id),n:ds.length,bes,dm,open,dicht};
  });
  const besAll=all.filter(d=>inP(d.besluit?.datum,start));
  const lt=besAll.map(d=>days(d.gemaakt,d.besluit.datum)).filter(v=>v!=null).sort((a,b)=>a-b);
  const med=lt.length?(lt.length%2?lt[(lt.length-1)/2]:(lt[lt.length/2-1]+lt[lt.length/2])/2):null;
  const perLabel=perNaam(PER.find(p=>p[0]===X.periode));
  const fasen=[];
  for(const s of STAGES){
    if(s.k==='klaar'){fasen.push({t:s.t,n:all.filter(d=>d.status==='klaar'&&!d.gesloten).length},{t:'Gesloten zonder besluit',n:all.filter(isClosed).length})}
    else fasen.push({t:s.t,n:all.filter(d=>st(d)===s.k).length});
  }
  /* overzicht voor de leiding (alleen bij alle kringen) */
  let lead=null;
  if(alle){
    const soon=plusDays(SOON),td=today();
    const ev=all.filter(d=>d.status==='besluit'&&d.besluit?.evaluatie&&d.besluit.evaluatie<=soon).sort((a,b)=>String(a.besluit.evaluatie).localeCompare(String(b.besluit.evaluatie)));
    const evK=ids.map(id=>({id,naam:D.kName(id),items:ev.filter(d=>D.inKring(d,id))})).filter(g=>g.items.length);
    const mv=all.filter(d=>Array.isArray(d.herkomst)&&d.herkomst.some(h=>isObj(h)&&inP(h.datum,start))).map(d=>({d,h:d.herkomst.filter(isObj).slice(-1)[0]})).sort((a,b)=>String(b.h.datum||'').localeCompare(String(a.h.datum||'')));
    lead={ev,evK,over:ev.filter(d=>d.besluit.evaluatie<=td).length,mv,soon};
  }
  return {
    alle,start,ks,lead,
    scope:alle?'alle kringen':D.kName(S.kring),
    periode:start?`${perLabel.toLowerCase()} (vanaf ${nl(start)})`:'alle gegevens',
    datum:today(),
    k:{spanningen:all.filter(d=>inP(d.gemaakt,start)).length,besluiten:besAll.length,
      evaluaties:all.reduce((n,d)=>n+(Array.isArray(d.evaluaties)?d.evaluaties.filter(e=>inP(e?.datum,start)).length:0),0),
      over:all.filter(overdue).length,med,nLt:lt.length},
    fasen,
    kringN:ks.map(k=>({t:k.naam,n:k.n})),
    leeg:!all.length&&!ks.some(k=>k.dm.length),
    sum:X.sum&&X.sum.key===selKey()?X.sum.text:''
  };
}
function ltNote(m){
  if(!m.k.nLt)return 'Nog geen besluiten in deze periode: te weinig besluiten voor een betrouwbare doorlooptijd.';
  if(m.k.nLt<MIN_LT)return `Gebaseerd op ${plural(m.k.nLt,'besluit','besluiten')}: te weinig besluiten voor een betrouwbare doorlooptijd.`;
  return `Van melding tot besluit, mediaan over ${m.k.nLt} besluiten.`;
}
const medTxt=m=>m.k.med==null?'niet te bepalen':fmt(m.k.med)+' '+word(m.k.med,'dag','dagen');

/* ---------- verslag als blokken: één bron voor scherm, HTML, Markdown en platte tekst ----------
   blok: {h:niveau(0..3),t} | {p:tekst,cls?} | {ul:[tekst|{t,sub:[tekst]}]} | {tbl:{cols:[..],rows:[[..]]}} | {it:[blokken]} | {box:[blokken]} */
function besluitBlocks(d){
  const b=d.besluit||{};
  const ev=(Array.isArray(d.evaluaties)?d.evaluaties:[]).filter(isObj);
  const zs=(Array.isArray(b.zorgen)?b.zorgen:[]).filter(isObj);
  const ul=[`Besloten op: ${nl(b.datum)}`,`Evaluatiedatum: ${nl(b.evaluatie)}`,`Stand: ${stand(d)}`,`Verantwoordelijke: ${one(b.wie)||'niet ingevuld'}`];
  if(b.criteria)ul.push(`Criteria: ${b.criteria}`);
  ul.push(zs.length?{t:`Zorgen bij het besluit (${zs.length}), aandachtspunt voor de evaluatie:`,sub:zs.map(zorgTxt)}:'Zorgen bij het besluit: geen');
  if(ev.length)ul.push({t:`Evaluaties (${ev.length}):`,sub:ev.map(e=>`${nl(e.datum)} ${one(e.uitkomst)}${e.notitie?': '+one(e.notitie):''}`)});
  return {it:[{h:2,t:title(d)},...(b.tekst?[{p:b.tekst}]:[]),{ul}]};
}
function domeinBlocks(d){
  const ul=[`Belegd bij: ${one(d.belegdBij)||'niet belegd'}`];
  if(d.verantwoordelijkheden)ul.push(`Verantwoordelijkheden: ${d.verantwoordelijkheden}`);
  if(d.randvoorwaarden)ul.push(`Randvoorwaarden: ${d.randvoorwaarden}`);
  ul.push(`Evaluatiedatum: ${nl(d.evaluatie)}`);
  return {it:[{h:2,t:d.naam||'Naamloos domein'},...(d.doel?[{p:d.doel}]:[]),{ul}]};
}
function leadBlocks(m){
  const L=m.lead,B=[];
  B.push({h:0,t:'Overzicht voor '+T('leider')});
  B.push({p:`Wat over alle kringen heen aandacht vraagt. Evaluaties: stand van vandaag, tot en met ${nl(L.soon)}. Doorgezette drivers: ${m.start?'doorgezet in deze periode':'alle'}, met hun huidige status.`});
  B.push({h:1,t:`Evaluaties te doen (${L.ev.length})`});
  if(!L.ev.length)B.push({p:`Geen besluiten over hun evaluatiedatum of te evalueren binnen ${SOON} dagen.`});
  else{
    B.push({p:`${plural(L.over,'besluit is','besluiten zijn')} over de evaluatiedatum, ${plural(L.ev.length-L.over,'besluit moet','besluiten moeten')} binnen ${SOON} dagen worden geëvalueerd.`});
    for(const g of L.evK){B.push({h:2,t:`${g.naam} (${plural(g.items.length,'besluit','besluiten')})`});
      B.push({tbl:{cols:['Besluit','Evaluatiedatum','Verantwoordelijke','Stand'],rows:g.items.map(d=>{const b=d.besluit,o=b.evaluatie<=today();const zs=(b.zorgen||[]).length;return [title(d)+(zs?` (${plural(zs,'zorg','zorgen')})`:''),nl(b.evaluatie),one(b.wie)||'niet ingevuld',o?'Over de evaluatiedatum':'Binnen '+SOON+' dagen']})}});}
  }
  B.push({h:1,t:`Doorgezette drivers (${L.mv.length})`});
  if(!L.mv.length)B.push({p:m.start?'Geen drivers doorgezet in deze periode.':'Er zijn geen drivers doorgezet.'});
  else B.push({tbl:{cols:['Driver','Van','Naar','Doorgezet op','Huidige status'],rows:L.mv.map(({d,h})=>[title(d),D.kName(h.van||D.HOOFD),D.kName(kOf(d)),nl(h.datum),statusLabel(d)+(d.status==='besluit'&&d.besluit?.evaluatie?', evaluatie '+nl(d.besluit.evaluatie):'')])}});
  return {box:B};
}
function reportBlocks(m){
  const B=[];
  if(m.lead)B.push(leadBlocks(m));
  if(m.sum)B.push({h:0,t:'Samenvatting'},{p:m.sum,cls:'ex-sum'});
  B.push({h:0,t:'Kerncijfers'},{ul:[`Gemelde spanningen: ${m.k.spanningen}`,`Genomen besluiten: ${m.k.besluiten}`,`Uitgevoerde evaluaties: ${m.k.evaluaties}`,`Besluiten over hun evaluatiedatum (stand vandaag): ${m.k.over}`,`Mediane doorlooptijd van spanning tot besluit: ${medTxt(m)}. ${ltNote(m)}`]},
    {p:`Items per fase (huidige stand): ${m.fasen.map(f=>`${f.t} ${f.n}`).join(', ')}.`});
  for(const k of m.ks){
    B.push({h:0,t:k.naam},{h:1,t:`Genomen besluiten (${k.bes.length})`});
    if(k.bes.length)for(const d of k.bes)B.push(besluitBlocks(d));else B.push({p:'Geen besluiten in deze periode.'});
    B.push({h:1,t:`Domeinen (${k.dm.length})`});
    if(k.dm.length)for(const d of k.dm)B.push(domeinBlocks(d));else B.push({p:'Geen domeinen vastgelegd.'});
    B.push({h:1,t:'Openstaande drivers (huidige stand)'});
    if(!k.open.length)B.push({p:'Geen openstaande drivers.'});
    for(const g of k.open)B.push({h:3,t:`${g.t} (${g.items.length})`},{ul:g.items.map(d=>`${title(d)}${d.eigenaar?', trekker '+one(d.eigenaar):''}${d.gemaakt?', gemeld '+nl(d.gemaakt):''}`)});
    if(k.dicht.length)B.push({h:1,t:`Gesloten zonder besluit (${k.dicht.length})`},{p:'Drivers die de kring heeft gesloten zonder een besluit te nemen (huidige stand).'},{ul:k.dicht.map(d=>`${title(d)}${d.gemaakt?', gemeld '+nl(d.gemaakt):''}`)});
  }
  return B;
}

/* --- renderers --- */
const IS={tbl:'border-collapse:collapse;width:100%;margin:0 0 8pt',th:'text-align:left;border:1px solid #999;padding:3pt 6pt;background:#eee',td:'text-align:left;vertical-align:top;border:1px solid #999;padding:3pt 6pt',it:'margin:0 0 10pt;padding-left:8pt;border-left:2px solid #999',box:'border:1px solid #999;padding:2pt 10pt;margin:0 0 12pt'};
/* o.base: kopniveau van niveau 0; o.screen: scherm (extra lege cel voor .stack); o.inline: inline stijlen voor het klembord */
function toHtml(blocks,o){
  const st=k=>o.inline?` style="${IS[k]}"`:'';
  const li=x=>typeof x==='string'?`<li>${brk(x)}</li>`:`<li>${brk(x.t)}<ul>${x.sub.map(s=>`<li>${brk(s)}</li>`).join('')}</ul></li>`;
  return blocks.map(b=>{
    if(b.h!=null){const n='h'+Math.min(6,o.base+b.h);return `<${n}>${esc(b.t)}</${n}>`}
    if(b.p!=null)return `<p${b.cls?` class="${b.cls}"`:''}>${b.cls==='ex-sum'?esc(b.p):brk(b.p)}</p>`;
    if(b.ul)return `<ul>${b.ul.map(li).join('')}</ul>`;
    if(b.tbl){const e=o.screen?'<th></th>':'',ed=o.screen?'<td></td>':'';
      return `${o.screen?'<div class="tbl">':''}<table class="stack"${st('tbl')}><thead><tr>${b.tbl.cols.map(c=>`<th scope="col"${st('th')}>${esc(c)}</th>`).join('')}${e}</tr></thead><tbody>${b.tbl.rows.map(r=>`<tr>${r.map((c,i)=>`<td data-l="${esc(b.tbl.cols[i])}"${st('td')}>${esc(c)}</td>`).join('')}${ed}</tr>`).join('')}</tbody></table>${o.screen?'</div>':''}`}
    if(b.it)return `<div class="ex-it"${st('it')}>${toHtml(b.it,o)}</div>`;
    if(b.box)return `<section class="ex-lead"${st('box')}>${toHtml(b.box,o)}</section>`;
    return '';
  }).join('\n');
}
function mdLines(blocks,L){
  for(const b of blocks){
    if(b.h!=null)L.push('#'.repeat(Math.min(6,b.h+2))+' '+mdx(b.t),'');
    else if(b.p!=null)L.push(mdx(b.p),'');
    else if(b.ul){for(const x of b.ul){if(typeof x==='string')L.push('- '+mdx(x));else{L.push('- '+mdx(x.t));for(const s of x.sub)L.push('  - '+mdx(s))}}L.push('')}
    else if(b.tbl){L.push('| '+b.tbl.cols.map(mdx).join(' | ')+' |','|'+b.tbl.cols.map(()=>' --- |').join(''));for(const r of b.tbl.rows)L.push('| '+r.map(mdx).join(' | ')+' |');L.push('')}
    else if(b.it||b.box)mdLines(b.it||b.box,L);
  }
  return L;
}
/* platte tekst: geen Markdown-tekens, wel leesbaar in een mail */
function plainLines(blocks,L){
  for(const b of blocks){
    if(b.h!=null){const t=one(b.t);
      if(b.h===0)L.push('',t.toUpperCase(),'='.repeat(Math.min(60,t.length)),'');
      else if(b.h===1)L.push('',t,'-'.repeat(Math.min(60,t.length)));
      else L.push('',t);}
    else if(b.p!=null)L.push(String(b.p).trim(),'');
    else if(b.ul){for(const x of b.ul){if(typeof x==='string')L.push('- '+one(x));else{L.push('- '+one(x.t));for(const s of x.sub)L.push('    - '+one(s))}}L.push('')}
    else if(b.tbl){for(const r of b.tbl.rows)L.push('- '+[one(r[0]),...r.slice(1).map((c,i)=>b.tbl.cols[i+1].toLowerCase()+': '+one(c))].join(' · '));L.push('')}
    else if(b.it||b.box)plainLines(b.it||b.box,L);
  }
  return L;
}
function docTitle(m){return `Verslag ${m.scope}`}
const metaLine=m=>`Periode: ${m.periode}. Opgesteld op ${nl(m.datum)} met S3 Teamkompas.`;
const DOC_CSS='body{font-family:Calibri,Arial,Helvetica,sans-serif;font-size:11pt;line-height:1.45;color:#000;background:#fff;max-width:720px;margin:24px auto;padding:0 16px}h1{font-size:20pt;margin:0 0 4pt}h2{font-size:15pt;margin:18pt 0 6pt;border-bottom:1px solid #999;padding-bottom:2pt}h3{font-size:12pt;margin:12pt 0 4pt}h4{font-size:11pt;margin:8pt 0 2pt}h5{font-size:11pt;margin:6pt 0 2pt;font-style:italic}p{margin:0 0 6pt}ul{margin:0 0 8pt}.ex-it{margin:0 0 10pt;padding-left:8pt;border-left:2px solid #999}.ex-lead{border:1px solid #999;padding:2pt 10pt;margin:0 0 12pt}table{border-collapse:collapse;width:100%;margin:0 0 8pt}th,td{text-align:left;vertical-align:top;border:1px solid #999;padding:3pt 6pt}th{background:#eee}.meta{color:#333}.ex-sum{white-space:pre-line}';
function toHtmlDoc(m){
  return `<!DOCTYPE html>
<html lang="nl"><head><meta charset="utf-8"><title>${esc(docTitle(m))}</title>
<style>${DOC_CSS}</style>
</head><body>
<h1>${esc(docTitle(m))}</h1>
<p class="meta">${esc(metaLine(m))}</p>
${toHtml(reportBlocks(m),{base:2})}
</body></html>`;
}
/* fragment met inline stijlen, voor plakken in e-mail of Word */
function toRich(m){
  return `<div style="font-family:Calibri,Arial,Helvetica,sans-serif;font-size:11pt;line-height:1.45;color:#000"><h1 style="font-size:20pt;margin:0 0 4pt">${esc(docTitle(m))}</h1><p style="color:#333">${esc(metaLine(m))}</p>${toHtml(reportBlocks(m),{base:2,inline:true})}</div>`;
}
function toMd(m){
  const L=[`# ${mdx(docTitle(m))}`,'',mdx(metaLine(m)),''];
  mdLines(reportBlocks(m),L);
  return L.join('\n').replace(/\n{3,}/g,'\n\n').trim()+'\n';
}
function toPlain(m){
  const t=docTitle(m);
  const L=[t.toUpperCase(),'='.repeat(t.length),metaLine(m),''];
  plainLines(reportBlocks(m),L);
  return L.join('\n').replace(/\n{3,}/g,'\n\n').trim()+'\n';
}
const fname=(m,ext)=>`s3-verslag-${m.alle?'alle-kringen':slug(m.scope)}-${m.datum}.${ext}`;

/* ---------- back-up ---------- */
const STR={
  drivers:['titel','spanning','melder','situatie','effect','behoefte','impact','prio','eigenaar','status','gemaakt','kring','evalNotitie'],
  domeinen:['naam','doel','verantwoordelijkheden','randvoorwaarden','delegator','belegdBij','evaluatie','kring'],
  kringen:['naam','soort','ouder','facilitator','notulist','vertegenwoordiger','gemaakt']};
const BAD_ID=['__proto__','constructor','prototype'];
const ID_RE=/^[A-Za-z0-9_-]{1,128}$/;
function okDoc(col,d){
  if(!isObj(d))return false;
  for(const f of STR[col]||[])if(d[f]!=null&&typeof d[f]!=='string')return false;
  if(col==='drivers'){
    for(const f of ['herkomst','evaluaties'])if(d[f]!=null&&(!Array.isArray(d[f])||d[f].some(x=>!isObj(x))))return false;
    for(const f of ['overleg','besluit'])if(d[f]!=null&&!isObj(d[f]))return false;
    if(d.besluit)for(const f of ['tekst','datum','evaluatie','wie','criteria'])if(d.besluit[f]!=null&&typeof d.besluit[f]!=='string')return false;
    if(d.besluit?.zorgen!=null&&(!Array.isArray(d.besluit.zorgen)||d.besluit.zorgen.some(x=>!isObj(x))))return false;
    if(d.gesloten!=null&&typeof d.gesloten!=='boolean')return false;
    if(d.overleg?.leden!=null&&(!Array.isArray(d.overleg.leden)||d.overleg.leden.some(x=>!isObj(x))))return false;
  }
  if(col==='kringen'&&d.leden!=null&&(!Array.isArray(d.leden)||d.leden.some(x=>typeof x!=='string')))return false;
  return true;
}
function backupJson(){
  const c={};
  for(const k of COLS)if(isObj(S[k]))c[k]=clone(S[k]);
  return JSON.stringify({app:'s3-teamkompas',soort:'back-up',versie:1,gemaakt:today(),collecties:c},null,2);
}
function checkBackup(txt,name){
  let o;try{o=JSON.parse(txt)}catch(e){return {name,error:'Dit bestand is geen geldige JSON.'}}
  if(!isObj(o))return {name,error:'Dit bestand bevat geen back-up van S3 Teamkompas.'};
  const wrapped=isObj(o.collecties);
  const src=wrapped?o.collecties:o;
  const data={},counts={},skipped=[];let bad=0,total=0;
  for(const [col,v] of Object.entries(src)){
    if(!wrapped&&['app','soort','versie','gemaakt'].includes(col))continue;
    if(!COLS.includes(col)){skipped.push(col);continue}
    if(!isObj(v)){bad++;continue}
    for(const [id,doc] of Object.entries(v)){
      if(BAD_ID.includes(id)||!ID_RE.test(id)||!okDoc(col,doc)){bad++;continue}
      (data[col]=data[col]||{})[id]=doc;counts[col]=(counts[col]||0)+1;total++;
    }
  }
  if(!total)return {name,error:'Geen bruikbare gegevens gevonden. Kies een back-up die met deze app is gemaakt.'+(skipped.length?' Onbekende onderdelen: '+skipped.join(', ')+'.':'')};
  const over=Object.entries(data).reduce((n,[c,docs])=>n+Object.keys(docs).filter(id=>S[c]&&S[c][id]).length,0);
  return {name,data,counts,skipped,bad,total,over};
}
document.addEventListener('change',async e=>{
  const t=e.target;if(!t||t.id!=='exFile')return;
  const f=t.files&&t.files[0];if(!f)return;
  if(f.size>10*1024*1024){X.restore={name:f.name,error:'Dit bestand is te groot voor een back-up (meer dan 10 MB).'};S3.render(true);return}
  let txt='';try{txt=await f.text()}catch(err){X.restore={name:f.name,error:'Het bestand kon niet worden gelezen.'};S3.render(true);return}
  X.restore=checkBackup(txt,f.name);S3.render(true);
});

/* ---------- coach ---------- */
async function aiSum(){
  const m=model(),key=selKey();
  const titels=m.ks.flatMap(k=>k.bes.map(d=>(m.alle?k.naam+': ':'')+title(d))).slice(0,40);
  const v=await S3.ask('exSum',`Je schrijft ${T('in')} een korte bestuurlijke samenvatting van het werk van een of meer kringen die met Sociocratie 3.0 werken, bedoeld voor ${T('lezers')}. Gebruik alleen de gegevens hieronder, verzin niets, noem geen namen van personen. Helder, zakelijk Nederlands, maximaal 120 woorden, geen opsommingstekens. Wees eerlijk als er weinig gegevens zijn.
Antwoord uitsluitend met JSON: {"samenvatting":"..."}
Bereik: ${JSON.stringify(m.scope)}. Periode: ${JSON.stringify(m.periode)}.
Gemelde spanningen: ${m.k.spanningen}. Genomen besluiten: ${m.k.besluiten}. Uitgevoerde evaluaties: ${m.k.evaluaties}. Besluiten over hun evaluatiedatum: ${m.k.over}. Mediane doorlooptijd spanning tot besluit: ${m.k.med==null?'onbekend':m.k.med+' dagen'} (op basis van ${m.k.nLt} besluiten).
Items per fase nu: ${m.fasen.map(f=>f.t+' '+f.n).join(', ')}.
Besluittitels: ${JSON.stringify(titels)}`);
  if(v&&typeof v.samenvatting==='string'&&v.samenvatting.trim()){
    const w=v.samenvatting.trim().split(/\s+/);
    X.sum={key,text:w.length>120?w.slice(0,120).join(' ')+'…':w.join(' ')};
  }
  S3.render(true);
}

/* ---------- kopiëren ---------- */
/* Terugval: toon de tekst in een readonly veld om zelf te kopiëren */
function showCopy(text,kind,src){X.copy={text,kind,src};X.copyFocus=true;S3.render(true);
  /* de kern zet na het renderen de focus terug op de knop; daarna naar het tekstveld */
  const t=document.getElementById('exCopyTxt');if(t){t.focus();t.select()}}
function writeText(text,ok,fail){
  try{
    const p=navigator.clipboard&&navigator.clipboard.writeText(text);
    if(!p||typeof p.then!=='function')throw new Error('geen klembord');
    p.then(ok,fail);
  }catch(e){fail()}
}
S3.on('exCopyRich',()=>{
  const m=model(),html=toRich(m),plain=toPlain(m);const had=!!X.copy;X.copy=null;if(had)S3.render(true);
  const fail=()=>showCopy(plain,'tekst','exCopyRich');
  const viaText=()=>writeText(plain,()=>flash('Verslag gekopieerd als tekst zonder opmaak'),fail);
  try{
    if(typeof ClipboardItem!=='function'||!navigator.clipboard||typeof navigator.clipboard.write!=='function')throw new Error('geen opgemaakt klembord');
    const p=navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([plain],{type:'text/plain'})})]);
    if(!p||typeof p.then!=='function')throw new Error('geen klembord');
    p.then(()=>flash('Verslag gekopieerd. Plak het in je e-mail of Word-document.'),viaText);
  }catch(e){viaText()}
  return false;
});
S3.on('exCopyMd',()=>{
  const t=toMd(model());const had=!!X.copy;X.copy=null;if(had)S3.render(true);
  writeText(t,()=>flash('Verslag gekopieerd als Markdown'),()=>showCopy(t,'Markdown','exCopyMd'));
  return false;
});
S3.on('exCopyClose',()=>{X.focusAfter=X.copy&&X.copy.src;X.copy=null});
async function save(filename,data){
  if(!X.dl)return;
  try{await X.dl.save({filename,data});flash('Bestand aangeboden: '+filename)}
  catch(e){flash('Downloaden is niet gelukt of geweigerd')}
}

/* ---------- acties ---------- */
S3.on('exBereik',b=>{X.bereik=b.dataset.v==='alle'?'alle':'kring'});
S3.on('exPeriode',b=>{if(PER.some(p=>p[0]===b.dataset.v))X.periode=b.dataset.v});
S3.on('exMd',()=>{const m=model();save(fname(m,'md'),toMd(m));return false});
S3.on('exHtml',()=>{const m=model();save(fname(m,'html'),toHtmlDoc(m));return false});
S3.on('exBackup',()=>{save(`s3-backup-${today()}.json`,backupJson());return false});
S3.on('exRestoreCancel',()=>{X.restore=null;X.focusAfter='exFile'});
S3.on('exRestore',()=>{
  const r=X.restore;if(!r||!r.data)return;
  // Zelf gehost met accounts: de server zet in één keer terug (alleen voor beheerders) en stuurt het naar iedereen door.
  if(window.S3AUTH&&window.S3USER){
    X.restore={...r,busy:true};
    window.S3AUTH.api('restore','POST',{collecties:r.data}).then(j=>{X.restore=null;X.focusAfter='exFile';flash(plural(j.documenten,'document','documenten')+' teruggezet')})
      .catch(e=>{X.restore={...r,busy:false};flash('Terugzetten is mislukt: '+e.message)}).finally(()=>S3.render(true));
    return;
  }
  let n=0;
  try{for(const col of COLS){const docs=r.data[col];if(!docs)continue;for(const [id,doc] of Object.entries(docs)){D.put(col,id,clone(doc),true);n++}}}
  catch(e){console.error(e);flash('Terugzetten is deels mislukt');X.restore=null;return}
  X.restore=null;X.focusAfter='exFile';flash(plural(n,'document','documenten')+' teruggezet');
});
S3.on('exAi',()=>{aiSum();return false});

/* ---------- weergave ---------- */
const seg=(act,opts,val,label)=>`<div><span class="ex-l" id="${act}-l">${label}</span><div class="seg ex-seg" role="group" aria-labelledby="${act}-l">${opts.map(([v,t])=>`<button type="button" data-act="${act}" data-v="${v}" class="${v===val?'on':''}" aria-pressed="${v===val}">${t}</button>`).join('')}</div></div>`;
function bars(list,label){
  const max=Math.max(1,...list.map(x=>x.n));
  return `<ul class="ex-bars" aria-label="${esc(label)}">${list.map(x=>`<li class="ex-bar"><span>${esc(x.t)}</span><span class="ex-tr" aria-hidden="true"><i style="width:${(x.n/max*100).toFixed(1)}%"></i></span><b>${x.n}</b></li>`).join('')}</ul>`;
}
function restoreHtml(){
  const r=X.restore;
  if(!r)return '';
  if(r.error)return `<div class="ai" role="alert"><p><b>${esc(r.name||'Bestand')}:</b> ${esc(r.error)}</p><button type="button" class="b o" data-act="exRestoreCancel">Sluiten</button></div>`;
  const names={drivers:['driver','drivers'],domeinen:['domein','domeinen'],kringen:['kring','kringen'],overleggen:['overleg','overleggen'],lgroepen:['leerlinggroep','leerlinggroepen'],lpunten:['leerlingpunt','leerlingpunten'],rollen:['rol','rollen'],selecties:['selectie','selecties'],reviews:['rolreview','rolreviews'],voorstellen:['voorstelproces','voorstelprocessen'],instellingen:['instelling','instellingen'],hackathons:['hackathon','hackathons'],hteams:['hackathonteam','hackathonteams']};
  return `<div class="ai"><p><b>Back-up ${esc(r.name)}</b> bevat:</p><ul>${Object.entries(r.counts).map(([c,n])=>`<li>${esc(plural(n,...(names[c]||[c,c])))}</li>`).join('')}</ul>
    ${r.over?`<p>${plural(r.over,'document bestaat','documenten bestaan')} al en ${r.over===1?'wordt':'worden'} overschreven.</p>`:''}
    ${r.bad?`<p>${plural(r.bad,'onderdeel is','onderdelen zijn')} ongeldig en ${r.bad===1?'wordt':'worden'} overgeslagen.</p>`:''}
    ${r.skipped.length?`<p>Onbekende onderdelen worden genegeerd: ${esc(r.skipped.join(', '))}.</p>`:''}
    <p class="small mut">Er wordt niets verwijderd. Gegevens die niet in de back-up staan blijven gewoon bestaan.</p>
    <div class="ex-btns"><button type="button" class="b a" data-act="exRestore"${r.busy?' disabled':''}>${r.busy?'Bezig met terugzetten…':'Terugzetten'}</button><button type="button" class="b o" data-act="exRestoreCancel">Annuleren</button></div></div>`;
}
function view(){
  const m=model();
  const k=m.k;
  const busy=S.busy&&S.busy.exSum;
  const sel=`<div class="ex-sel">${seg('exBereik',BER,X.bereik,'Bereik')}${seg('exPeriode',PER,X.periode,'Periode')}</div>`;
  const kpi=`<div class="ex-kpi">
    <div><b>${k.spanningen}</b>${word(k.spanningen,'gemelde spanning','gemelde spanningen')}</div>
    <div><b>${k.besluiten}</b>${word(k.besluiten,'genomen besluit','genomen besluiten')}</div>
    <div><b>${k.evaluaties}</b>${word(k.evaluaties,'uitgevoerde evaluatie','uitgevoerde evaluaties')}</div>
    <div><b class="${k.over?'hot':''}">${k.over}</b>${word(k.over,'besluit','besluiten')} over evaluatiedatum<small>stand van vandaag</small></div>
    <div><b>${k.med==null?'—':fmt(k.med)}</b>${k.med==null?'':word(k.med,'dag ','dagen ')}mediane doorlooptijd<small>${esc(ltNote(m))}</small></div></div>`;
  const charts=`<div class="grid${m.alle?' g2b':''}" style="margin-top:20px"><div><h3>Items per fase</h3><p class="small mut">Huidige stand in dit bereik, ongeacht periode.</p>${bars(m.fasen,'Items per fase')}</div>
    ${m.alle?`<div><h3>Items per kring</h3><p class="small mut">Alle drivers per kring, huidige stand.</p>${bars(m.kringN,'Items per kring')}</div>`:''}</div>`;
  const cp=X.copy;
  const ex=`<div class="card"><h2>Delen en bewaren</h2>
    <p class="small mut">"Kopieer voor e-mail of Word" neemt koppen, lijsten en tabellen mee. Kies Markdown voor een wiki of tekstbestand.</p>
    <div class="ex-btns"><button type="button" class="b" id="exCopyRich" data-act="exCopyRich">Kopieer voor e-mail of Word</button><button type="button" class="b o" id="exCopyMd" data-act="exCopyMd">Kopieer als Markdown</button>${X.dl?`<button type="button" class="b o" id="exMd" data-act="exMd">Download als Markdown (.md)</button><button type="button" class="b o" id="exHtml" data-act="exHtml">Download als Word-compatibel HTML (.html)</button>`:''}</div>
    ${cp?`<div class="ex-copy" style="margin-top:12px"><label class="f" for="exCopyTxt"><span>Kopiëren lukte niet automatisch</span><em>Selecteer de ${cp.kind==='Markdown'?'Markdown-tekst':'tekst'} hieronder (Ctrl+A of Cmd+A) en kopieer hem zelf (Ctrl+C of Cmd+C).</em><textarea id="exCopyTxt" readonly>${esc(cp.text)}</textarea></label><button type="button" class="b o" id="exCopyClose" data-act="exCopyClose">Sluiten</button></div>`:''}
    ${S3.rol()==='beheerder'?'<p class="small mut" style="margin:16px 0 0">Back-up maken en terugzetten doe je onder <a href="#beheer-gegevens">Beheer, Gegevens</a>.</p>':''}</div>`;
  const coach=S3.ai?`<div class="row" style="margin-bottom:12px"><button type="button" class="b o" id="exAi" data-act="exAi" ${busy?'disabled':''}>${busy?'Coach denkt na…':'AI-coach: schrijf een samenvatting'}</button><span class="small mut">Op basis van de cijfers en besluittitels hierboven. Controleer de tekst altijd.</span></div>`:'';
  const rep=`<div class="card ex-rep"><div class="row sp"><h2 style="margin:0">${esc(docTitle(m))}</h2><span class="small mut">Periode: ${esc(m.periode)} · opgesteld ${esc(nl(m.datum))}</span></div>
    <div style="margin-top:14px">${coach}</div>${toHtml(reportBlocks(m),{base:3,screen:true})}</div>`;
  const empty=m.leeg?`<div class="empty" style="margin-top:16px"><h3>Nog niets te rapporteren</h3><p>${m.alle?'Er zijn nog geen drivers of domeinen.':'Deze kring heeft nog geen drivers of domeinen.'} Meld een spanning in de <a href="#backlog">backlog</a>.</p></div>`:'';
  return `<h2>Verslag en export</h2><p class="hint">Een overzicht voor ${esc(T('lezers'))}: kerncijfers, genomen besluiten met zorgen, domeinen en wat nog openstaat.${m.alle?' Bovenaan staat wat over alle kringen heen aandacht vraagt.':''}</p>
  <div class="grid"><div class="card">${sel}${kpi}${empty||charts}</div>${ex}${m.leeg?'':rep}</div>`;
}
function after(main){
  if(X.copyFocus){X.copyFocus=false;const t=main.querySelector('#exCopyTxt');if(t){t.focus();t.select()}}
  else if(X.focusAfter){const el=main.querySelector('#'+CSS.escape(X.focusAfter));X.focusAfter=null;if(el)el.focus({preventScroll:true})}
}

/* back-up: getoond onder Beheer, Gegevens */
function backupHtml(){
  return `<h3>Back-up maken</h3><p class="small mut">Eén JSON-bestand met alle gegevens van alle kringen. Accounts en wachtwoorden zitten er niet in.</p>
    ${X.dl?`<div class="ex-btns" style="margin-bottom:18px"><button type="button" class="b" id="exBackup" data-act="exBackup">Back-up downloaden</button></div>`:'<p class="small">Downloaden is hier niet beschikbaar.</p>'}
    <h3>Back-up terugzetten</h3><p class="small mut">Terugzetten overschrijft items met dezelfde id en verwijdert niets. Je ziet eerst wat erin staat.</p>
    <label class="f ex-file" for="exFile"><span>Kies een back-upbestand</span><input type="file" id="exFile" accept=".json,application/json"></label>
    ${restoreHtml()}`;
}
S3.backup={html:backupHtml,after,COLS};
S3.addView({key:'verslag',label:'Verslag',order:75,render:view,after});
}
}
