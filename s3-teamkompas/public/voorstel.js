/* voorstel: een voorstel vormen vóór het overleg (S3-patroon Proposal Forming). Collectie 'voorstellen', verborgen view #voorstel. */
{
const S3=window.S3;
const S=S3.state;
const {esc,uid,today,nl,fld,flash,title,plusDays,statement,clone,STAGES}=S3.util;
const COL='voorstellen';
const $=s=>document.querySelector(s);

S3.subscribe(COL);

/* ---------- stijl ---------- */
const css=`
.vf-crumb{margin:0 0 12px;font-size:15px}
.vf-kick{margin:0 0 2px;font-size:14px;color:var(--mut);font-weight:500}
.vf-head{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:flex-start;justify-content:space-between}
.vf-head h2{margin:0 0 6px;overflow-wrap:anywhere}
.vf-mode{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:6px 0 4px}
.vf-mode .f{margin:0;max-width:220px}
.vf-seg button.on{background:var(--ink);color:var(--bg)}
.steps.vf-steps{grid-template-columns:repeat(8,minmax(0,1fr))}
.steps.vf-steps::before{left:6.25%;right:6.25%}
.vf-fac{background:var(--soft);border-radius:10px;padding:10px 14px;margin:0 0 16px;font-size:15px}
.vf-fac b{font-weight:500}
.vf-als{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:flex-end;margin:0 0 14px;padding:12px 14px;border:1px solid var(--line);border-radius:10px}
.vf-als .f{margin:0;flex:0 1 260px}
.vf-als p{margin:0;flex:1 1 220px;font-size:14px;color:var(--mut)}
.vf-add{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:flex-end;margin:0 0 16px}
.vf-add .f{margin:0;flex:0 1 200px}
.vf-add .f.vf-grow{flex:1 1 260px}
.vf-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.vf-it{display:flex;gap:8px 10px;align-items:flex-start;justify-content:space-between;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:8px 8px 8px 12px}
.vf-tx{flex:1 1 auto;display:grid;gap:2px;overflow-wrap:anywhere;padding-top:2px}
.vf-tx .vf-by{font-size:13px;color:var(--mut)}
.vf-tx .f{margin:6px 0 2px}
.vf-ac{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;flex:none}
.vf-ib{font:inherit;font-size:14px;font-weight:500;min-width:44px;min-height:44px;padding:0 10px;border-radius:8px;border:1px solid var(--field);background:transparent;color:var(--ink);cursor:pointer}
.vf-ib[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.vf-ib:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.vf-ib.vf-x{font-size:20px;line-height:1}
.vf-board{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr))}
.vf-vak{background:var(--soft);border-radius:10px;padding:12px}
.vf-vak h3{display:flex;justify-content:space-between;gap:8px;font-size:16px;margin:0 0 2px}
.vf-vak>p{font-size:13px;color:var(--mut);margin:0 0 10px}
.vf-grp{margin:0 0 18px}
.vf-grp>h3{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.vf-q .seg{margin-top:2px;justify-self:start}
.vf-vak .vf-it{flex-direction:column;align-items:stretch}
.vf-vak .vf-ac{justify-content:flex-end}
.vf-q .seg button{font-size:14px;padding:6px 10px}
.vf-ideas{list-style:none;margin:8px 0 0;padding:0 0 0 12px;border-left:3px solid var(--line);display:grid;gap:6px}
.vf-ideas .vf-it{background:var(--soft);border-color:transparent}
.vf-ck{display:flex;gap:12px;align-items:flex-start;padding:10px 12px;border:1px solid var(--line);border-radius:10px;margin:0 0 8px;cursor:pointer}
.vf-ck input{flex:none;width:24px;height:24px;min-height:0;margin:1px 0 0;padding:0;accent-color:var(--accbg)}
.vf-ck:has(input:checked){border-color:var(--ok)}
fieldset.vf-fs{border:0;padding:0;margin:0 0 14px}
fieldset.vf-fs legend{font-weight:500;font-size:16px;margin:0 0 8px;padding:0}
.vf-tun{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}
.vf-tun .vf-ib{padding:0 14px;font-size:15px}
.vf-pre{white-space:pre-wrap;font:inherit;margin:0;overflow-wrap:anywhere}
.vf-mat{background:var(--soft);border-radius:10px;padding:12px 14px;font-size:15px}
.vf-mat h3{font-size:15px;margin:10px 0 4px}
.vf-mat h3:first-child{margin-top:0}
.vf-mat ul{margin:0;padding-left:18px}
.vf-nav{margin-top:18px;border-top:1px solid var(--line);padding-top:14px}
.vf-done{border:1px solid var(--ok);border-radius:10px;padding:12px 14px;margin:0 0 14px}
.vf-bl{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;background:var(--soft);border-radius:10px;padding:12px;margin:12px 0}
.vf-bl>div{flex:1 1 260px}
.vf-bl p{margin:2px 0 0}
.vf-bron{margin-top:18px}
@media(max-width:520px){.vf-it{flex-wrap:wrap}.vf-ac{width:100%}.vf-q .seg{display:flex;width:100%}.vf-q .seg button{flex:1}}
body.meet .vf-it,body.meet .vf-fac,body.meet .vf-mat,body.meet .vf-ck{font-size:19px}
body.meet .vf-als label.f>span,body.meet .vf-tx .vf-by,body.meet .vf-vak>p,body.meet .vf-als p{font-size:16px}
body.meet .vf-vak h3{font-size:20px}
body.meet .vf-ib{min-height:52px;font-size:17px}
body.meet .vf-q .seg button{font-size:17px;min-height:52px}
body.meet .steps.vf-steps button{font-size:17px}
body.meet .steps.vf-steps button i{width:40px;height:40px}
body.meet .steps.vf-steps::before{top:19px}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* ---------- inhoud (eigen woorden, naar Proposal Forming en Determine Requirements) ---------- */
const STAPPEN=[
  {t:'Doel',h:'Controleer samen dat de driver en wat er nodig is helder zijn, en dat het aan deze kring is om erop te reageren. Doe dit liefst al vóór de sessie.',f:'Is de driver helder genoeg? Is het een organisatiedriver? Is het aan ons om erop te reageren? En past wat we nodig vinden bij de driver?'},
  {t:'Verdiepen',h:'Stel om de beurt vragen om de driver en wat er nodig is beter te begrijpen. Noteer alleen de antwoorden en inzichten, niet de vragen. Zijn er verschillende standpunten? Noteer ze allemaal.',f:'Wat wil je nog weten over de driver of over wat er nodig is?'},
  {t:'Informatie',h:'Verzamel wat al bekend is, voordat je aan oplossingen denkt. Noteer eerst even voor jezelf, en deel dan om de beurt één punt. Heeft iemand anders hetzelfde punt al? Klik dan op Bingo in plaats van het te herhalen.',f:'Welke beperkingen, middelen of andere informatie moeten we meenemen? Wat weten we nog niet, maar zou helpen?'},
  {t:'Vragen',h:'Verzamel open vragen die op veel manieren te beantwoorden zijn. Beantwoord ze nog niet. Sorteer ze daarna: essentieel, wenselijk of later. Is een vraag eigenlijk een oplossing ("Kunnen we X doen?")? Maak er een open vraag van ("Welke mogelijkheden hebben we om …?") of bewaar hem voor de ideeënronde.',f:'Met wat we nu weten: welke open vragen helpen ons om mogelijkheden te zien?'},
  {t:'Ideeën',h:'Iedereen deelt ideeën, ook gedeeltelijke, kleine eerste stappen of ideeën die elkaar tegenspreken. Verhelder als het nodig is, maar bespreek of beoordeel ze nog niet.',f:'Met het doel en de vragen in gedachten: welke ideeën heb je om dit te bereiken?'},
  {t:'Tuners',h:'Kies twee of drie mensen die van alle inbreng één samenhangend voorstel maken. Zij besluiten niet: het voorstel gaat daarna door het consentbesluit. Let op ervaring, betrokkenheid, zin om het te doen en een frisse blik. Vraag of iemand bezwaar heeft tegen de gekozen tuners.',f:'Wie vind je dat erbij moet? Wie wil zelf? Wie die hier niet is, kan iets waardevols bijdragen?'},
  {t:'Schrijven',h:'De tuners schrijven het voorstel, het liefst meteen na de sessie, nu alles nog vers is. Schrijf kort en helder, zodat anderen het zonder uitleg begrijpen. Vaak is een kleine eerste stap met een vroege evaluatie genoeg.',f:''},
  {t:'Klaar',h:'Het voorstel gaat naar de driver. In het overleg presenteren de tuners het, en volgt het consentbesluit.',f:''}];
const CHECKS=[
  ['helder','De situatie en wat er nodig is zijn helder genoeg beschreven.'],
  ['org','Het is een driver voor de organisatie: erop reageren helpt de school waarde te creëren, verspilling te voorkomen of ongewenste gevolgen te vermijden.'],
  ['kring','Het is relevant voor ons, deze kring, om erop te reageren. Zo niet, zet de driver dan door vanuit de backlog.'],
  ['past','Wat er nodig is (de beoogde uitkomst en de voorwaarden) is passend: lost het de situatie op, en is het haalbaar?']];
const VAKKEN=[
  ['beperking','Beperkingen','Wat beperkt de mogelijkheden: tijd, geld, regels, rooster, andere afspraken.'],
  ['middel','Middelen','Wat kunnen we gebruiken: mensen en hun ervaring, materiaal, budget, netwerk.'],
  ['overig','Overige informatie','Verwachtingen van betrokkenen, eerdere ervaringen, wat er al loopt.'],
  ['uitzoeken','Uit te zoeken','Vragen die nu niemand kan beantwoorden. Vul het antwoord in zodra het bekend is.']];
const CATS=[['essentieel','Essentieel'],['wenselijk','Wenselijk'],['later','Later']];
const LAST=STAPPEN.length-1;

/* ---------- gegevens ---------- */
const has=s=>!!String(s??'').trim();
const L=(o,k)=>Array.isArray(o?.[k])?o[k]:[];
const sIdx=k=>STAGES.findIndex(s=>s.k===k);
const save=(id,now=true)=>S3.data.put(COL,id,S[COL][id],now);
function norm(v){for(const k of ['verdiep','info','vragen','ideeen','tuners'])if(!Array.isArray(v[k]))v[k]=[];if(!v.check||typeof v.check!=='object')v.check={};if(!v.vs||typeof v.vs!=='object')v.vs={};return v}
function forDriver(did){
  const xs=Object.entries(S[COL]||{}).filter(([,v])=>v&&v.driver===did);
  xs.sort((a,b)=>((b[1].status!=='klaar')-(a[1].status!=='klaar'))||((b[1].ts||0)-(a[1].ts||0)));
  return xs[0]||null;
}
function curV(){const id=S.vfId;const v=id&&S[COL]?.[id];if(!v||!S3.data.inKring(v))return null;return {id,v:norm(v)}}
const leden=()=>S3.data.cur().leden||[];
const minTuners=()=>Math.min(2,Math.max(1,leden().length));
function why(v,d,i){
  if(i>=1){
    if(!d)return 'De driver van dit voorstel bestaat niet meer.';
    if(!has(d.situatie)||!(has(d.behoefte)||has(d.uitkomst)))return 'Vul eerst de situatie en wat er nodig is in.';
    if(!has(d.uitkomst))return 'Beschrijf eerst de beoogde uitkomst.';
    const open=CHECKS.filter(([k])=>!v.check?.[k]).length;
    if(open)return `Nog ${open} van de 4 toetsvragen af te vinken.`;
  }
  if(i>=4){const q=L(v,'vragen');if(!q.length)return 'Verzamel eerst minstens één open vraag.';const u=q.filter(x=>!x.cat).length;if(u)return `Nog ${u} ${u===1?'vraag':'vragen'} te sorteren.`}
  if(i>=5&&!L(v,'ideeen').length)return 'Verzamel eerst minstens één idee.';
  if(i>=6){const n=L(v,'tuners').length,m=minTuners();if(n<m)return m===1?'Kies eerst een tuner.':'Kies eerst twee of drie tuners.';if(n>3)return 'Kies hoogstens drie tuners.'}
  if(i>=7){const s=v.vs||{};if(!has(s.wat))return 'Beschrijf eerst wat jullie voorstellen.';if(!has(s.wie))return 'Vul in wie waarvoor zorgt.';if(!has(s.evaluatie))return 'Kies een evaluatiedatum.'}
  return '';
}
function compose(v,d){
  const s=v.vs||{},out=[];
  const add=(k,t)=>{if(has(t))out.push(k+': '+String(t).trim())};
  add('Doel',d?(has(d.uitkomst)?d.uitkomst:d.behoefte):'');
  add('Voorstel',s.wat);add('Wie',s.wie);add('Wanneer',s.termijn);add('Middelen',s.middelen);
  if(has(s.evaluatie))out.push('Evaluatie: '+nl(s.evaluatie)+(has(s.criteria)?'. Criteria: '+String(s.criteria).trim():''));else add('Criteria',s.criteria);
  const T=L(v,'tuners');if(T.length)out.push('Gevormd door de tuners '+T.join(', ')+'.');
  return out.join('\n');
}
function stand(v){
  if(v.status==='klaar')return 'Klaar voor het overleg sinds '+nl(v.klaar);
  const i=Math.min(v.stap||0,LAST);
  return `Stap ${i+1} van ${STAPPEN.length}: ${STAPPEN[i].t}`;
}
const counts=v=>`${L(v,'info').length} punten · ${L(v,'vragen').length} vragen · ${L(v,'ideeen').length} ideeën`;

/* ---------- backlog ---------- */
S3.hook('backlogActions',d=>{
  const f=forDriver(d.id);
  if(!f){
    if(['besluit','klaar'].includes(d.status))return '';
    return `<div class="vf-bl"><div><b>Voorstel vormen</b><p class="small mut">Vorm vóór het overleg samen een voorstel: verzamel informatie, vragen en ideeën, en laat twee of drie tuners het schrijven. Samen in één sessie of verspreid over een paar dagen.</p></div><button class="b o" data-act="vfStart" data-id="${esc(d.id)}">Voorstel vormen</button></div>`;
  }
  const [id,v]=f;const T=L(v,'tuners');
  const meta=[counts(v),T.length?'tuners '+T.map(esc).join(', '):'',v.modus==='async'&&v.tot&&v.status!=='klaar'?'inbreng tot '+esc(nl(v.tot)):''].filter(Boolean).join(' · ');
  return `<div class="vf-bl"><div><b>${esc(stand(v))}</b><p class="small mut">${meta}</p></div><button class="b o" data-act="vfOpen" data-id="${esc(id)}">${v.status==='klaar'?'Voorstel vormen bekijken':'Verder met voorstel vormen'}</button></div>`;
});

/* ---------- onderdelen ---------- */
function by(x){const b=L(x,'bingo');return `<span class="vf-by">${x.door?esc(x.door):'De groep'}${b.length?' · bingo: '+b.map(esc).join(', '):''}</span>`}
function short(t){t=String(t||'');return t.length>40?t.slice(0,38)+'…':t}
function itemHtml(id,lst,x,{bingo=true,extra='',ctl=''}={}){
  const b=L(x,'bingo'),mine=!!S.vfAls&&b.includes(S.vfAls);
  return `<li class="vf-it"><div class="vf-tx"><span>${esc(x.tekst)}</span>${by(x)}${extra}</div><div class="vf-ac">${ctl}${bingo?`<button type="button" class="vf-ib" data-act="vfBingo" data-id="${esc(id)}" data-v="${lst}" data-k="${esc(x.id)}" aria-pressed="${mine}" title="Zelfde punt? Klik op Bingo in plaats van het te herhalen." aria-label="Bingo: ik heb hetzelfde punt${b.length?' ('+b.length+')':''}">Bingo${b.length?' '+b.length:''}</button>`:''}<button type="button" class="vf-ib vf-x" data-act="vfDel" data-id="${esc(id)}" data-v="${lst}" data-k="${esc(x.id)}" aria-label="Verwijderen: ${esc(short(x.tekst))}">×</button></div></li>`;
}
function inbreng(v,lst){
  const L0=leden();if(!L0.length)return '';
  const c={};for(const x of L(v,lst)){if(x.door)c[x.door]=(c[x.door]||0)+1}
  const yes=Object.entries(c).map(([n,k])=>esc(n)+' '+k).join(', ');
  const no=L0.filter(n=>!c[n]);
  return `${yes?'Inbreng: '+yes+'. ':''}${no.length?'Nog niets van '+no.map(esc).join(', ')+'.':'Iedereen heeft iets bijgedragen.'}`;
}
function alsBar(v,lst){
  const L0=leden();const me=S.vfAls||'';
  const opts=[['','De groep (in de sessie)'],...L0.map(n=>[n,n])];
  if(me&&!L0.includes(me))opts.push([me,me]);
  return `<div class="vf-als"><label class="f" for="vfAls"><span>Toevoegen als</span><select id="vfAls">${opts.map(([k,t])=>`<option value="${esc(k)}"${k===me?' selected':''}>${esc(t)}</option>`).join('')}</select></label><p>${v.modus==='async'?`Asynchroon: iedereen voegt${v.tot?' tot '+esc(nl(v.tot)):''} zelf punten toe, met naam. `:''}${inbreng(v,lst)}</p></div>`;
}
function addForm(fid,label,ph,pre=''){
  return `<form id="${fid}" class="vf-add">${pre}<label class="f vf-grow" for="vfTxt"><span>${label}</span><input id="vfTxt" autocomplete="off" placeholder="${esc(ph)}"></label><button class="b" disabled>Toevoegen</button></form>`;
}
const emptyLi=t=>`<p class="small mut">${t}</p>`;

function sDoel(id,v,d){
  const did=v.driver;
  const ok=has(d.situatie)&&(has(d.behoefte)||has(d.uitkomst));
  return `${statement(d)}
  <details class="mv"${ok?'':' open'}><summary>Driver aanscherpen</summary><div class="grid g2b" style="margin-top:10px"><div>${fld('Situatie','drivers',did,'situatie','area','Wat gebeurt er? Feitelijk, zonder oordeel.')}${fld('Effect','drivers',did,'effect','area','Wat is het gevolg voor de school, het team of de leerlingen?')}</div><div>${fld('Wat is nodig (requirement)','drivers',did,'behoefte','area','Een toestand die waardevol is om te bereiken. Nog geen oplossing.')}${fld('Waarom belangrijk','drivers',did,'impact','area','Wat levert reageren op, of wat kost het als we niets doen?')}</div></div></details>
  <h3 style="margin-top:16px">Wat is er nodig?</h3><p class="small mut">Beschrijf de gewenste toekomst, nog zonder de oplossing. Dat geeft richting en grenzen, en laat ruimte voor verschillende ideeën.</p>
  <div class="grid g2b">${fld('Beoogde uitkomst','drivers',did,'uitkomst','area','Welk concreet, waarneembaar resultaat willen we bereiken?')}${fld('Voorwaarden','drivers',did,'voorwaarden','area','Wat moet er geregeld zijn om die uitkomst te bereiken?')}</div>
  ${fld('Acceptatiecriteria','drivers',did,'criteria','area','Waaraan zien we dat het gelukt is? Concreet en toetsbaar.')}
  <fieldset class="vf-fs"><legend>Toetsvragen: vink af als de groep het eens is</legend>${CHECKS.map(([k,t])=>`<label class="vf-ck" for="vfCk-${k}"><input type="checkbox" id="vfCk-${k}" data-b="${COL}|${esc(id)}|check.${k}"${v.check[k]?' checked':''}><span>${esc(t)}</span></label>`).join('')}</fieldset>
  <p class="small mut">Hoort de driver bij een andere kring, of is het geen organisatiedriver? <a href="#backlog" data-act="vfToDriver" data-id="${esc(did)}">Terug naar de driver in de backlog</a></p>`;
}
function sVerdiep(id,v){
  const xs=L(v,'verdiep');
  return alsBar(v,'verdiep')+addForm('vfFVerdiep','Antwoord of inzicht','Bijvoorbeeld: de receptie krijgt in week 1 zo’n 30 vragen per dag')
    +(xs.length?`<ul class="vf-list">${xs.map(x=>itemHtml(id,'verdiep',x,{bingo:false})).join('')}</ul>`:emptyLi('Nog niets genoteerd. Geen vragen meer? Ga dan door naar Informatie.'));
}
function sInfo(id,v){
  const xs=L(v,'info');const sel=S.vfVak||'beperking';
  const pre=`<label class="f" for="vfVak"><span>Vak</span><select id="vfVak">${VAKKEN.map(([k,t])=>`<option value="${k}"${k===sel?' selected':''}>${t}</option>`).join('')}</select></label>`;
  return alsBar(v,'info')+addForm('vfFInfo','Punt','Bijvoorbeeld: mentoren hebben in week 1 weinig tijd',pre)
    +`<div class="vf-board">${VAKKEN.map(([k,t,h])=>{const ys=xs.map((x,i)=>({x,i})).filter(o=>o.x.vak===k);
      return `<section class="vf-vak" aria-label="${t}"><h3><span>${t}</span><span class="mut">${ys.length}</span></h3><p>${h}</p>${ys.length?`<ul class="vf-list">${ys.map(({x,i})=>itemHtml(id,'info',x,{extra:k==='uitzoeken'?fld('Antwoord',COL,id,`info.${i}.antwoord`,'text','','autocomplete="off"'):''})).join('')}</ul>`:'<p class="small mut">Nog leeg.</p>'}</section>`}).join('')}</div>`;
}
function qItem(id,x){
  const seg=`<div class="seg" role="group" aria-label="Sorteer: ${esc(short(x.tekst))}">${CATS.map(([k,t])=>`<button type="button" data-act="vfCat" data-id="${esc(id)}" data-k="${esc(x.id)}" data-v="${k}" class="${x.cat===k?'on':''}" aria-pressed="${x.cat===k}">${t}</button>`).join('')}</div>`;
  return itemHtml(id,'vragen',x,{extra:seg}).replace('<li class="vf-it">','<li class="vf-it vf-q">');
}
function sVragen(id,v){
  const xs=L(v,'vragen');
  const groups=[['','Nog te sorteren'],...CATS].map(([k,t])=>{const ys=xs.filter(x=>(x.cat||'')===k);if(!ys.length&&k==='')return '';
    return `<section class="vf-grp vf-seg"><h3>${t} <span class="chip">${ys.length}</span></h3>${ys.length?`<ul class="vf-list">${ys.map(x=>qItem(id,x)).join('')}</ul>`:'<p class="small mut">Nog geen vragen.</p>'}</section>`}).join('');
  return alsBar(v,'vragen')+addForm('vfFVraag','Open vraag','Bijvoorbeeld: hoe zorgen we dat een leerling weet bij wie hij terechtkan?')
    +(xs.length?groups:emptyLi('Nog geen vragen. Begin bijvoorbeeld met: wat is de eenvoudigste manier om te beginnen?'));
}
function sIdeeen(id,v){
  const qs=L(v,'vragen'),xs=L(v,'ideeen');
  const order=[...qs.filter(q=>q.cat==='essentieel'),...qs.filter(q=>q.cat==='wenselijk'),...qs.filter(q=>q.cat==='later')];
  const sel=S.vfQ&&qs.some(q=>q.id===S.vfQ)?S.vfQ:(order[0]?.id||'');
  const catT=k=>(CATS.find(c=>c[0]===k)||['',''])[1].toLowerCase();
  const pre=`<label class="f" for="vfVraag" style="flex-basis:260px"><span>Bij vraag</span><select id="vfVraag">${order.map(q=>`<option value="${esc(q.id)}"${q.id===sel?' selected':''}>${esc(short(q.tekst))} (${catT(q.cat)})</option>`).join('')}<option value=""${sel===''?' selected':''}>Algemeen idee</option></select></label>`;
  const block=(q,ys)=>`<li class="vf-grp" style="margin:0"><div class="vf-it" style="border-color:var(--field)"><div class="vf-tx"><b>${esc(q?q.tekst:'Algemene ideeën')}</b>${q?`<span class="vf-by">${esc(catT(q.cat))}</span>`:''}</div></div>${ys.length?`<ul class="vf-ideas">${ys.map(x=>itemHtml(id,'ideeen',x)).join('')}</ul>`:'<p class="small mut" style="margin:6px 0 0 14px">Nog geen ideeën.</p>'}</li>`;
  const known=new Set(qs.map(q=>q.id));
  const loose=xs.filter(x=>!x.vraag||!known.has(x.vraag));
  return alsBar(v,'ideeen')+addForm('vfFIdee','Idee','Bijvoorbeeld: elke brugklasser krijgt een buddy uit klas 3',pre)
    +`<ul class="vf-list">${order.filter(q=>q.cat!=='later').map(q=>block(q,xs.filter(x=>x.vraag===q.id))).join('')}${block(null,loose)}</ul>`
    +(order.some(q=>q.cat==='later')?`<details class="mv"><summary>Vragen voor later (${order.filter(q=>q.cat==='later').length})</summary><ul class="vf-list" style="margin-top:10px">${order.filter(q=>q.cat==='later').map(q=>block(q,xs.filter(x=>x.vraag===q.id))).join('')}</ul></details>`:'');
}
function sTuners(id,v){
  const T=L(v,'tuners');const all=[...leden(),...T.filter(n=>!leden().includes(n))];
  return `<p class="small mut">${T.length?`Gekozen: <b>${T.map(esc).join(', ')}</b> (${T.length} van max. 3).`:'Nog niemand gekozen.'} Klik op een naam om te kiezen of te wisselen.</p>
  ${all.length?`<div class="vf-tun" role="group" aria-label="Tuners kiezen">${all.map(n=>`<button type="button" class="vf-ib" data-act="vfTuner" data-id="${esc(id)}" data-v="${esc(n)}" aria-pressed="${T.includes(n)}">${esc(n)}</button>`).join('')}</div>`:'<p class="small mut">Deze kring heeft nog geen leden. Voeg ze toe onder <a href="#kring">Kring</a>, of voeg hieronder iemand toe.</p>'}
  ${addForm('vfFTuner','Iemand van buiten de kring','Naam')}`;
}
function material(v){
  const qs=L(v,'vragen'),xs=L(v,'ideeen'),info=L(v,'info');
  const li=a=>a.length?`<ul>${a.map(t=>`<li>${t}</li>`).join('')}</ul>`:'<p class="small mut">Niets.</p>';
  const q=c=>qs.filter(x=>x.cat===c).map(x=>{const ys=xs.filter(y=>y.vraag===x.id);return `<b>${esc(x.tekst)}</b>${ys.length?`<ul>${ys.map(y=>`<li>${esc(y.tekst)}</li>`).join('')}</ul>`:''}`});
  const known=new Set(qs.map(x=>x.id));
  return `<div class="vf-mat" aria-label="Inbreng voor de tuners"><h3>Essentiële vragen en ideeën</h3>${li(q('essentieel'))}<h3>Wenselijk</h3>${li(q('wenselijk'))}<h3>Algemene ideeën</h3>${li(xs.filter(x=>!x.vraag||!known.has(x.vraag)).map(x=>esc(x.tekst)))}
  ${VAKKEN.map(([k,t])=>{const ys=info.filter(x=>x.vak===k);return ys.length?`<h3>${t}</h3>${li(ys.map(x=>esc(x.tekst)+(has(x.antwoord)?': '+esc(x.antwoord):'')))}`:''}).join('')}
  ${L(v,'verdiep').length?`<h3>Inzichten</h3>${li(L(v,'verdiep').map(x=>esc(x.tekst)))}`:''}</div>`;
}
function sSchrijven(id,v,d){
  const k='vf-'+id,ai=S.aiOut[k],busy=S.busy[k];
  const T=L(v,'tuners');
  const coach=S3.ai?`<div class="row" style="margin:0 0 12px"><button type="button" class="b o" data-act="vfAi" data-id="${esc(id)}" ${busy?'disabled':''}>${busy?'Coach denkt na…':'Coach: maak een concept van de inbreng'}</button><span class="small mut">Een concept volgens het sjabloon. De tuners beslissen wat ze overnemen.</span></div>`
    +(ai&&typeof ai==='object'?`<div class="ai"><p><b>Concept van de coach</b>${ai.toelichting?': '+esc(ai.toelichting):''}</p><p class="vf-pre">${esc(compose({vs:ai,tuners:[]},null))}</p><div class="row"><button type="button" class="b o" data-act="vfAiTake" data-id="${esc(id)}">Overnemen in het sjabloon</button><button type="button" class="b o" data-act="vfAiDrop" data-id="${esc(id)}">Verwerpen</button></div></div>`:''):'';
  return `<div class="stmt"><p><b>Doel:</b> ${esc(d.uitkomst||d.behoefte||'…')}</p>${has(d.voorwaarden)?`<p><b>Voorwaarden:</b> ${esc(d.voorwaarden)}</p>`:''}${has(d.criteria)?`<p><b>Acceptatiecriteria:</b> ${esc(d.criteria)}</p>`:''}<p class="small mut">Tuners: ${T.length?T.map(esc).join(', '):'nog niet gekozen'}</p></div>
  <div class="grid g2b"><div>${coach}
    ${fld('Wat stellen we voor?',COL,id,'vs.wat','area','Wat gaan we doen, hoe, en waarom zo.','style="min-height:120px"')}
    ${fld('Wie zorgt waarvoor?',COL,id,'vs.wie','area','Wie voert uit, wie houdt overzicht?','style="min-height:60px"')}
    <div class="grid g2b">${fld('Wanneer',COL,id,'vs.termijn','text','Start en eventueel deadline.','autocomplete="off"')}${fld('Middelen',COL,id,'vs.middelen','text','Tijd, geld, materiaal.','autocomplete="off"')}</div>
    <div class="grid g2b">${fld('Evaluatiedatum',COL,id,'vs.evaluatie','date','Kies liever vroeg.')}<div></div></div>
    ${fld('Evaluatiecriteria',COL,id,'vs.criteria','area','Waaraan zien we bij de evaluatie dat het werkt?','style="min-height:60px"')}
  </div><div>${material(v)}</div></div>
  <h3 style="margin-top:8px">Zo komt het voorstel in het overleg</h3><div class="stmt"><p id="vfPreview" class="vf-pre">${esc(compose(v,d))}</p></div>`;
}
function sKlaar(id,v,d){
  const txt=compose(v,d);const w=why(v,d,LAST);
  const done=v.status==='klaar';
  const changed=done&&txt!==v.voorstel;
  const inOv=d.overleg?.voorstel||'';
  const edited=done&&has(inOv)&&inOv!==v.voorstel;
  return `${done?`<div class="vf-done" role="status"><p><b>Klaar voor het overleg sinds ${esc(nl(v.klaar))}.</b> Het voorstel staat bij de driver. Zet de driver op de agenda van het volgende overleg; daar presenteren de tuners het.</p>${changed?'<p>Er zijn wijzigingen sinds het klaarzetten. Zet het voorstel opnieuw klaar om ze mee te nemen.</p>':''}${edited?'<p class="small mut">Let op: in het overleg is de tekst sindsdien aangepast. Opnieuw klaarzetten vervangt die tekst (ongedaan maken kan).</p>':''}</div>`:''}
  <div class="stmt"><p class="vf-pre">${esc(txt||'Nog geen voorstel.')}</p></div>
  <p class="small mut">Ook de beoogde uitkomst, de acceptatiecriteria, de evaluatiedatum en de evaluatiecriteria gaan mee naar de driver, zodat ze bij het besluit terugkomen.</p>
  ${w?`<p class="why">${esc(w)}</p>`:''}
  <div class="row">${!done||changed||edited?`<button type="button" class="b a" id="vfKlaar" data-act="vfKlaar" data-id="${esc(id)}" ${w?'disabled':''}>${done?'Opnieuw klaarzetten':'Klaar voor het overleg'}</button>`:''}${done?`<button type="button" class="b${changed?' o':' a'}" data-act="vfAgenda" data-id="${esc(id)}">Agenderen</button>`:''}<a href="#backlog" data-act="vfToDriver" data-id="${esc(v.driver)}">Naar de driver in de backlog</a></div>`;
}

/* ---------- view ---------- */
const bron=`<p class="small mut vf-bron">Gebaseerd op het S3-patroon <a href="https://patterns.sociocracy30.org/proposal-forming.html" target="_blank" rel="noopener">Proposal Forming</a>, sociocracy30.org, CC BY-SA 4.0</p>`;
function listView(){
  const xs=Object.entries(S[COL]||{}).filter(([,v])=>v&&S3.data.inKring(v)).sort((a,b)=>(b[1].ts||0)-(a[1].ts||0));
  const intro=`<p class="vf-crumb"><a href="#backlog">Backlog</a></p><h2>Voorstel vormen</h2><p class="hint">In S3 vorm je een voorstel vóór het overleg: samen het doel scherp krijgen, informatie, vragen en ideeën verzamelen, en dan twee of drie tuners laten schrijven. In het overleg wordt het voorstel alleen nog gepresenteerd en getoetst.</p>`;
  if(!xs.length)return `${intro}<div class="empty"><h3>Nog geen voorstellen in de maak</h3><p>Open een driver in de backlog en kies “Voorstel vormen”.</p><a href="#backlog">Naar de backlog</a></div>${bron}`;
  return `${intro}<div class="list">${xs.map(([id,v])=>{const d=S.drivers[v.driver];return `<article class="item"><button class="head" data-act="vfOpen" data-id="${esc(id)}"><span class="t">${esc(d?title(d):'Verwijderde driver')}</span><span class="chip${v.status==='klaar'?' ok':''}">${esc(stand(v))}</span><span class="m">${counts(v)}</span></button></article>`}).join('')}</div>${bron}`;
}
function view(){
  const c=curV();if(!c)return listView();
  const {id,v}=c;const d=S.drivers[v.driver];
  if(!d)return `<p class="vf-crumb"><a href="#backlog">Backlog</a></p><div class="empty"><h3>De driver van dit voorstel is verwijderd</h3><p>Het vormproces is nog bewaard.</p><button class="b d" data-act="vfDelDoc" data-id="${esc(id)}">Vormproces verwijderen</button></div>${bron}`;
  const stap=Math.min(Math.max(v.stap||0,0),LAST);const S0=STAPPEN[stap];
  const steps=`<ol class="steps vf-steps" aria-label="Stappen van voorstel vormen" style="list-style:none;padding:0">${STAPPEN.map((s,i)=>{const w=i>stap?why(v,d,i):'';return `<li style="display:contents"><button type="button" class="${i===stap?'on':i<stap?'done':''}" data-act="vfStap" data-id="${esc(id)}" data-i="${i}"${i===stap?' aria-current="step"':''}${w?` disabled title="${esc(w)}"`:''}><i>${i+1}</i><span>${s.t}</span></button></li>`}).join('')}</ol>`;
  const body=[sDoel,sVerdiep,sInfo,sVragen,sIdeeen,sTuners,sSchrijven,sKlaar][stap](id,v,d);
  const nb=stap<LAST?why(v,d,stap+1):'';
  const mode=`<div class="vf-mode"><span class="small">Werkwijze</span><div class="seg vf-seg" role="group" aria-label="Werkwijze">${[['sessie','In één sessie'],['async','Over een paar dagen']].map(([k,t])=>`<button type="button" data-act="vfModus" data-id="${esc(id)}" data-v="${k}" class="${(v.modus||'sessie')===k?'on':''}" aria-pressed="${(v.modus||'sessie')===k}">${t}</button>`).join('')}</div>${v.modus==='async'?fld('Inbreng tot',COL,id,'tot','date'):''}</div>`;
  return `<p class="vf-crumb"><a href="#backlog" data-act="vfToDriver" data-id="${esc(v.driver)}">Backlog</a> / Voorstel vormen</p>
  <div class="card" id="vfCard"><div class="vf-head"><div><p class="vf-kick">Voorstel vormen voor</p><h2>${esc(title(d))}</h2></div><span class="chip${v.status==='klaar'?' ok':''}">${esc(v.status==='klaar'?'Klaar voor het overleg':'In de maak')}</span></div>
  ${mode}${steps}
  <h3 id="vfH" tabindex="-1">Stap ${stap+1}: ${S0.t}</h3><p class="hint">${S0.h}</p>${S0.f?`<p class="vf-fac"><b>Facilitator vraagt:</b> ${S0.f}</p>`:''}
  ${body}
  <div class="row sp vf-nav"><button type="button" class="b o" id="vfPrev" data-act="vfStap" data-id="${esc(id)}" data-i="${stap-1}" ${stap?'':'disabled'}>Vorige stap</button>${stap<LAST?`<div class="row"><p class="why" id="vfWhy">${esc(nb)}</p><button type="button" class="b" id="vfNext" data-act="vfStap" data-id="${esc(id)}" data-i="${stap+1}" ${nb?'disabled':''}>Volgende: ${STAPPEN[stap+1].t}</button></div>`:''}</div></div>
  <div class="row" style="justify-content:flex-end;margin-top:12px"><button type="button" class="b d" data-act="vfDelDoc" data-id="${esc(id)}">Vormproces verwijderen</button></div>
  ${bron}${S3.util.ledenList()}`;
}
S3.addView({key:'voorstel',label:'Voorstel vormen',hidden:true,tab:'backlog',order:12,render:view});

/* ---------- live bijwerken bij typen ---------- */
function live(){
  if(S.view!=='voorstel')return;
  const c=curV();if(!c)return;const d=S.drivers[c.v.driver];const stap=c.v.stap||0;
  const nb=document.getElementById('vfNext');if(nb){const w=why(c.v,d,stap+1);nb.disabled=!!w;const p=document.getElementById('vfWhy');if(p)p.textContent=w}
  document.querySelectorAll('.vf-steps button[data-i]').forEach(b=>{const i=+b.dataset.i;if(i>stap){const w=why(c.v,d,i);b.disabled=!!w;if(w)b.title=w;else b.removeAttribute('title')}});
  const pv=document.getElementById('vfPreview');if(pv)pv.textContent=compose(c.v,d);
}
document.addEventListener('input',e=>{
  if(S.view!=='voorstel')return;
  const t=e.target;
  if(t.id==='vfTxt'){const b=t.form&&t.form.querySelector('button.b');if(b)b.disabled=!t.value.trim()}
  if(t.closest&&t.closest('[data-b]'))live();
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='vfAls'){S.vfAls=t.value;S3.render(true);document.getElementById('vfAls')?.focus()}
  else if(t.id==='vfVak')S.vfVak=t.value;
  else if(t.id==='vfVraag')S.vfQ=t.value;
});

/* ---------- handelingen ---------- */
const getV=b=>{const id=b.dataset.id;const v=S[COL]?.[id];return v?{id,v:norm(v)}:null};
function toCard(){setTimeout(()=>{const c=document.getElementById('vfCard');if(c&&c.getBoundingClientRect().top<0)c.scrollIntoView({block:'start'})},0)}
S3.on('vfStart',b=>{
  const did=b.dataset.id;const d=S.drivers[did];if(!d)return false;
  const ex=forDriver(did);
  let id;
  if(ex)id=ex[0];
  else{id=uid();S3.data.put(COL,id,{driver:did,kring:d.kring||S3.data.HOOFD,stap:0,status:'bezig',modus:'sessie',tot:'',check:{},verdiep:[],info:[],vragen:[],ideeen:[],tuners:[],vs:{},voorstel:'',gemaakt:today(),ts:Date.now()},true)}
  S.vfId=id;
  if(!S.vfAls&&S.me&&leden().includes(S.me))S.vfAls=S.me;
  location.hash='voorstel';return false;
});
S3.on('vfOpen',b=>{
  S.vfId=b.dataset.id;
  if(!S.vfAls&&S.me&&leden().includes(S.me))S.vfAls=S.me;
  if(location.hash!=='#voorstel'){location.hash='voorstel';return false}
  restoreTo('#vfH');
});
S3.on('vfToDriver',(b,e)=>{e.preventDefault();const did=b.dataset.id;if(S.drivers[did]){S.open=did;S.filter=''}location.hash='backlog';
  setTimeout(()=>document.getElementById('it-'+did)?.scrollIntoView({block:'start'}),0);return false});
function restoreTo(sel){setTimeout(()=>{const el=$(sel);if(el)el.focus({preventScroll:true})},0)}
S3.on('vfStap',b=>{
  const c=getV(b);if(!c)return false;const i=+b.dataset.i;if(i<0||i>LAST)return false;
  const cs=c.v.stap||0;
  if(i>cs){const w=why(c.v,S.drivers[c.v.driver],i);if(w){flash(w);return false}}
  c.v.stap=i;
  if(i===6&&!has(c.v.vs.evaluatie))c.v.vs.evaluatie=plusDays(42);
  save(c.id);toCard();
});
S3.on('vfModus',b=>{const c=getV(b);if(!c)return false;c.v.modus=b.dataset.v;if(c.v.modus==='async'&&!c.v.tot)c.v.tot=plusDays(5);save(c.id)});
S3.on('vfCat',b=>{const c=getV(b);if(!c)return false;const x=L(c.v,'vragen').find(x=>x.id===b.dataset.k);if(!x)return false;x.cat=x.cat===b.dataset.v?'':b.dataset.v;save(c.id)});
S3.on('vfBingo',b=>{
  const c=getV(b);if(!c)return false;const me=S.vfAls;
  if(!me){flash('Kies eerst bij “Toevoegen als” wie je bent.');document.getElementById('vfAls')?.focus();return false}
  const x=L(c.v,b.dataset.v).find(x=>x.id===b.dataset.k);if(!x)return false;
  if(x.door===me){flash('Dit is je eigen punt.');return false}
  x.bingo=L(x,'bingo');const i=x.bingo.indexOf(me);if(i>=0)x.bingo.splice(i,1);else x.bingo.push(me);save(c.id);
});
S3.on('vfDel',b=>{
  const c=getV(b);if(!c)return false;const lst=b.dataset.v,a=L(c.v,lst);const i=a.findIndex(x=>x.id===b.dataset.k);if(i<0)return false;
  const [x]=a.splice(i,1);const id=c.id;save(id);
  S3.render(true);document.getElementById('vfTxt')?.focus({preventScroll:true});
  flash('Verwijderd: '+short(x.tekst),()=>{const vv=S[COL]?.[id];if(!vv)return;const aa=L(norm(vv),lst);aa.splice(Math.min(i,aa.length),0,x);save(id)});
  return false;
});
S3.on('vfTuner',b=>{
  const c=getV(b);if(!c)return false;const n=b.dataset.v;const T=c.v.tuners;const i=T.indexOf(n);
  if(i>=0)T.splice(i,1);else{if(T.length>=3){flash('Kies hoogstens drie tuners. Klik eerst op een gekozen naam om te wisselen.');return false}T.push(n)}
  save(c.id);
});
S3.on('vfDelDoc',b=>{
  const id=b.dataset.id;const v=S[COL]?.[id];if(!v)return false;const copy=clone(v);
  S3.data.remove(COL,id);if(S.vfId===id)S.vfId=null;
  flash('Vormproces verwijderd',()=>{S3.data.put(COL,id,copy,true);S.vfId=id});
});
S3.on('vfKlaar',b=>{
  const c=getV(b);if(!c)return false;const d=S.drivers[c.v.driver];
  if(!d){flash('De driver van dit voorstel bestaat niet meer.');return false}
  const w=why(c.v,d,LAST);if(w){flash(w);return false}
  const did=c.v.driver,id=c.id,pd=clone(d),pv=clone(c.v);
  const txt=compose(c.v,d),s=c.v.vs;
  S3.data.ensureLeden(d);
  d.overleg.voorstel=txt;
  if(sIdx(d.status||'spanning')<sIdx('voorstel'))d.status='voorstel';
  d.voorstelId=id;
  if(!has(d.eigenaar)&&c.v.tuners.length)d.eigenaar=c.v.tuners[0];
  if(!d.besluit?.datum){d.besluit=d.besluit||{};d.besluit.evaluatie=s.evaluatie;if(has(s.criteria))d.besluit.criteria=s.criteria;else if(has(d.criteria)&&!has(d.besluit.criteria))d.besluit.criteria=d.criteria}
  S3.data.put('drivers',did,d,true);
  c.v.status='klaar';c.v.klaar=today();c.v.voorstel=txt;save(id);
  flash('Het voorstel staat klaar voor het overleg',()=>{S3.data.put('drivers',did,pd,true);S3.data.put(COL,id,pv,true)});
  restoreTo('[data-act="vfAgenda"]');
});
S3.on('vfAgenda',()=>{location.hash='agenda';flash('Zet de driver op de agenda van een gepland overleg');return false});
S3.on('vfAi',b=>{aiDraft(b.dataset.id);return false});
S3.on('vfAiDrop',b=>{delete S.aiOut['vf-'+b.dataset.id]});
S3.on('vfAiTake',b=>{
  const c=getV(b);if(!c)return false;const k='vf-'+c.id;const ai=S.aiOut[k];if(!ai)return false;
  const prev=clone(c.v.vs),id=c.id;
  for(const f of ['wat','wie','termijn','middelen','evaluatie','criteria'])if(has(ai[f]))c.v.vs[f]=ai[f];
  delete S.aiOut[k];save(id);
  flash('Concept overgenomen. Pas het gerust aan.',()=>{const vv=S[COL]?.[id];if(vv){vv.vs=prev;save(id)}});
});

/* submits: punten toevoegen */
function addItem(lst,extra){
  const c=curV();if(!c)return;const inp=$('#vfTxt');const t=(inp?.value||'').trim();
  if(!t){flash('Typ eerst een tekst');return}
  c.v[lst]=[...L(c.v,lst),{id:uid(),tekst:t,door:S.vfAls||'',...extra}];save(c.id);
  S3.render(true);document.getElementById('vfTxt')?.focus({preventScroll:true});
}
S3.onSubmit('vfFVerdiep',()=>addItem('verdiep',{}));
S3.onSubmit('vfFInfo',()=>{const vak=$('#vfVak')?.value||'beperking';S.vfVak=vak;addItem('info',{vak,bingo:[],antwoord:''})});
S3.onSubmit('vfFVraag',()=>addItem('vragen',{cat:'',bingo:[]}));
S3.onSubmit('vfFIdee',()=>{const q=$('#vfVraag')?.value||'';S.vfQ=q;addItem('ideeen',{vraag:q,bingo:[]})});
S3.onSubmit('vfFTuner',()=>{
  const c=curV();if(!c)return;const n=($('#vfTxt')?.value||'').trim();if(!n)return;
  if(c.v.tuners.includes(n)){flash(n+' is al gekozen');return}
  if(c.v.tuners.length>=3){flash('Kies hoogstens drie tuners');return}
  c.v.tuners.push(n);save(c.id);S3.render(true);document.getElementById('vfTxt')?.focus({preventScroll:true});
});

/* ---------- coach ---------- */
async function aiDraft(id){
  const v=S[COL]?.[id];if(!v)return;norm(v);const d=S.drivers[v.driver]||{};const k='vf-'+id;
  const qs=L(v,'vragen'),known=new Set(qs.map(q=>q.id));
  const q=c=>qs.filter(x=>x.cat===c).map(x=>({vraag:x.tekst,ideeen:L(v,'ideeen').filter(y=>y.vraag===x.id).map(y=>y.tekst)}));
  const info=vak=>L(v,'info').filter(x=>x.vak===vak).map(x=>x.tekst+(has(x.antwoord)?' (antwoord: '+x.antwoord+')':''));
  const data={driver:{titel:d.titel||'',situatie:d.situatie||d.spanning||'',effect:d.effect||'',behoefte:d.behoefte||''},beoogdeUitkomst:d.uitkomst||'',voorwaarden:d.voorwaarden||'',acceptatiecriteria:d.criteria||'',
    beperkingen:info('beperking'),middelen:info('middel'),overigeInformatie:info('overig'),uitTeZoeken:info('uitzoeken'),inzichten:L(v,'verdiep').map(x=>x.tekst),
    essentieel:q('essentieel'),wenselijk:q('wenselijk'),algemeneIdeeen:L(v,'ideeen').filter(x=>!x.vraag||!known.has(x.vraag)).map(x=>x.tekst),tuners:L(v,'tuners'),leden:leden()};
  const r=await S3.ask(k,`Je bent een ervaren coach in Sociocratie 3.0 en helpt de tuners van een Nederlands schoolteam. Maak van de inbreng hieronder één samenhangend conceptvoorstel, zoals bij het S3-patroon Proposal Forming. Het voorstel reageert op de driver en vervult de beoogde uitkomst. Gebruik vooral ideeën die de essentiële vragen beantwoorden, combineer waar het kan, en houd rekening met de beperkingen en middelen. Houd het klein en concreet: goed genoeg voor nu, veilig genoeg om te proberen, liefst een eerste stap met een vroege evaluatie. Verzin geen namen die niet in de leden of tuners staan. Schrijf helder, kort Nederlands, zonder jargon.
Antwoord uitsluitend met JSON: {"wat":"wat en hoe, met de reden in één zin (max 80 woorden)","wie":"wie waarvoor zorgt","termijn":"wanneer het start en eventueel tot wanneer","middelen":"tijd, geld of materiaal","evaluatieWeken":6,"criteria":"waaraan zien we bij de evaluatie dat het werkt","toelichting":"één zin: welke ideeën je hebt gecombineerd"}
Inbreng: ${JSON.stringify(data)}`);
  if(r&&typeof r==='object'){
    const p=x=>typeof x==='string'?x.trim():'';const w=parseInt(r.evaluatieWeken,10);
    const o={wat:p(r.wat),wie:p(r.wie),termijn:p(r.termijn),middelen:p(r.middelen),criteria:p(r.criteria),evaluatie:w>0&&w<105?plusDays(w*7):'',toelichting:p(r.toelichting)};
    if(o.wat)S.aiOut[k]=o;else flash('De coach gaf geen bruikbaar concept');
  }
  S3.render(true);
}
}
