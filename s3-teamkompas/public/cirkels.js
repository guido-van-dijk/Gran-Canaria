/* cirkels: de organisatie in beeld op het tabblad Organisatie, in vier weergaven: cirkels, structuur, mensen en stand van zaken.
   In de weergave Cirkels is elke kring een cirkel binnen zijn bovenliggende kring,
   met de leden rondom de naam. De vertegenwoordiger staat op de rand en hoort bij beide kringen. Puur SVG, geen bibliotheek. */
{
const S3=window.S3;
if(S3){
const {esc,kSlot,overdue,stageBar,flash}=S3.util,D=S3.data,S=S3.state;
const soortNaam=window.S3TAAL.soortNaam;
const WEERGAVEN=[['cirkels','Cirkels'],['structuur','Structuur'],['mensen','Mensen'],['stand','Stand van zaken']];
const LS='s3-teamkompas-orgweergave';
const U={sel:null,v:'cirkels'};
if(!window.S3DEMO)try{const v=localStorage.getItem(LS);if(WEERGAVEN.some(w=>w[0]===v))U.v=v}catch(e){}
const MAXL=16;

const css=`
.ck{display:grid;gap:20px;align-items:start}
@media(min-width:960px){.ck{grid-template-columns:minmax(0,1fr) minmax(0,340px)}}
.ck-beeld{padding:clamp(10px,2vw,24px)}
.ck-beeld svg{display:block;width:100%;height:auto;max-height:78vh;margin:0 auto;font-family:inherit}
.ck-k{cursor:pointer;outline:none}
.ck-k>.rand{fill:color-mix(in srgb,var(--kc) 13%,var(--card));stroke:var(--kc);stroke-width:2.5;transition:stroke-width .15s}
.ck-k:hover>.rand{stroke-width:5}
.ck-k[aria-pressed=true]>.rand{stroke-width:7}
.ck-k:focus-visible>.rand{stroke:var(--acc);stroke-width:7;stroke-dasharray:14 6}
.ck-mini.u-crit{--kc:var(--crit)}.ck-mini.u-warn{--kc:var(--warn)}.ck-mini.u-good{--kc:var(--good)}
.ck-k.ck-mini .st{font-weight:600}.ck-k.ck-mini.u-crit .st{fill:var(--critfg)}.ck-k.ck-mini.u-warn .st{fill:var(--warnfg)}.ck-k.ck-mini.u-good .st{fill:var(--goodfg)}
.ck-k text{fill:var(--ink);text-anchor:middle;pointer-events:none}
.ck-k .nm{font-weight:700;letter-spacing:-.01em}
.ck-k .sub{fill:var(--mut)}
.ck-k .laat{fill:var(--critfg);font-weight:700}
.ck-p circle{fill:var(--card);stroke:var(--kc);stroke-width:1.5}
.ck-p.fac circle{fill:var(--ink);stroke:var(--ink)}
.ck-p.fac text{fill:var(--card)}
.ck-p.vt circle{fill:var(--acc);stroke:var(--card);stroke-width:3}
.ck-p.vt text{fill:#0d0e10}
.ck-k .ck-p text{font-weight:600;text-anchor:middle}
.ck-leg{list-style:none;margin:14px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px 20px;font-size:14px;color:var(--mut)}
.ck-leg li{display:flex;align-items:center;gap:8px}
.ck-leg i{width:16px;height:16px;border-radius:50%;border:1.5px solid var(--field);background:var(--card);flex:none}
.ck-leg .f{background:var(--ink);border-color:var(--ink)}.ck-leg .v{background:var(--acc);border-color:var(--acc)}
.ck-paneel{border-top:4px solid var(--kc,var(--line))}
.ck-leden{list-style:none;margin:8px 0 16px;padding:0;display:grid;gap:2px}
.ck-leden li{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;min-height:30px}
.ck-paneel .nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0 16px;font-size:14px;color:var(--mut)}
.ck-paneel .nums div{background:var(--soft);border-radius:8px;padding:8px;text-align:center}
.ck-paneel .nums b{display:block;font-size:24px;line-height:1.1;color:var(--ink)}
.ck-paneel .nums b.hot{color:var(--critfg)}
.ck-kies{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 16px}
.ck-kies button{font:inherit;font-weight:500;min-height:44px;padding:6px 16px;border:1px solid var(--field);border-radius:999px;background:var(--card);color:var(--ink);cursor:pointer}
.ck-kies button[aria-pressed=true]{background:var(--ink);border-color:var(--ink);color:var(--card)}
.ck-kies button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.ck-rol{overflow-x:auto}.ck-beeld .ck-rol svg{width:auto;max-width:none;max-height:none;margin:0}
@media(min-width:960px){.ck-beeld .ck-rol svg{max-width:100%;margin:0 auto}}
.ck-lijn{fill:none;stroke:var(--field);stroke-width:2}
.ck-k.vak>text{text-anchor:start}
.ck-mens{list-style:none;margin:0;padding:0;display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))}
.ck-mens>li{display:flex;gap:14px;align-items:flex-start;background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:14px 16px}
.ck-av{width:44px;height:44px;border-radius:50%;background:var(--soft);border:1.5px solid var(--field);display:grid;place-items:center;font-weight:700;flex:none}
.ck-av.v{background:var(--acc);border-color:var(--acc);color:#0d0e10}
.ck-mens ul{list-style:none;margin:4px 0 0;padding:0;font-size:15px}
.ck-mens ul button{all:unset;cursor:pointer;min-height:32px;display:inline-flex;align-items:center;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}
.ck-mens ul button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
@media(prefers-reduced-motion:reduce){.ck-k>.rand{transition:none}}
`;
const st=document.createElement('style');st.textContent=css;document.head.append(st);

const initialen=n=>{const w=String(n).trim().split(/\s+/);return (w.length>1?w[0][0]+w.at(-1)[0]:w[0].slice(0,2)).replace(/^./,c=>c.toUpperCase())};
const cijfers=id=>{const ds=D.listDrivers(id);return {open:ds.filter(d=>d.status!=='klaar'&&d.status!=='besluit').length,bes:ds.filter(d=>d.status==='besluit').length,laat:ds.filter(overdue).length,ds}};

/* ---------- indeling: cirkels tegen elkaar leggen en omsluiten ---------- */
function pak(cs,gat){
  const uit=[];
  for(const c of cs){
    if(!uit.length){c.x=0;c.y=0;uit.push(c);continue}
    const plek=[];
    if(uit.length===1){const a=uit[0],d=a.r+c.r+gat;plek.push([a.x+d*Math.cos(.5),a.y+d*Math.sin(.5)])}
    for(let i=0;i<uit.length;i++)for(let j=i+1;j<uit.length;j++){
      const a=uit[i],b=uit[j],ra=a.r+c.r+gat,rb=b.r+c.r+gat,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      if(d>ra+rb||!d)continue;
      const t=(ra*ra-rb*rb+d*d)/(2*d),h=Math.sqrt(Math.max(0,ra*ra-t*t));
      for(const s of [1,-1])plek.push([a.x+(t*dx+s*h*-dy)/d,a.y+(t*dy+s*h*dx)/d]);
    }
    let best=null;
    for(const [x,y] of plek){
      if(uit.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+c.r+gat-.01))continue;
      const R=omsluit([...uit,{x,y,r:c.r}]).r;if(!best||R<best.R-.01)best={x,y,R};
    }
    c.x=best.x;c.y=best.y;uit.push(c);
  }
  return omsluit(cs);
}
// kleinste omsluitende cirkel, benaderd door steeds een kleinere stap naar de verste cirkel te zetten
function omsluit(cs){
  let x=0,y=0;for(const c of cs){x+=c.x/cs.length;y+=c.y/cs.length}
  const ver=()=>cs.reduce((m,c)=>{const d=Math.hypot(c.x-x,c.y-y)+c.r;return d>m.d?{d,c}:m},{d:-1});
  for(let i=1;i<=400;i++){const {c}=ver();x+=(c.x-x)/(i+1);y+=(c.y-y)/(i+1)}
  return {x,y,r:ver().d};
}

function bouw(smal,kaal){
  const P=kaal?0:smal?12:18,F=kaal?(smal?24:19):smal?27:17;
  const ks=D.kringen(),gezien=new Set();
  const maak=(k,ouder)=>{
    gezien.add(k.id);
    const kids=ks.filter(x=>x.ouder===k.id&&!gezien.has(x.id)).map(x=>maak(x,k));
    const vert=kids.map(n=>n.k.vertegenwoordiger).filter(Boolean);
    const leden=(k.leden||[]).filter(l=>l&&!vert.includes(l)&&!(ouder&&l===k.vertegenwoordiger));
    const tonen=leden.length>MAXL?leden.slice(0,MAXL-1):leden;
    const langst=Math.max(...regels(k.naam||'Naamloze kring').map(w=>w.length));
    const ring=kaal?Math.max(62,langst*.6*F/2+10):Math.max(smal?92:80,(tonen.length+1)*(P*2+6)/(2*Math.PI),langst*.6*F*.8/2+P+6);
    const kern={r:ring+P+6,ring,kern:true};
    const n={k,ouder,kids,kern,tonen,rest:leden.length-tonen.length,P,F,smal};
    const e=pak([kern,...kids.sort((a,b)=>b.r-a.r)],kaal?10:P*2-4);
    n.r=e.r+(kids.length?kaal?8:16:kaal?0:6);n.ex=e.x;n.ey=e.y;
    return n;
  };
  const roots=ks.filter(k=>!k.ouder||!ks.some(x=>x.id===k.ouder)).map(k=>maak(k,null));
  for(const k of ks)if(!gezien.has(k.id))roots.push(maak(k,null));
  const e=pak(roots.sort((a,b)=>b.r-a.r),24);
  const zet=(n,cx,cy,okern)=>{
    n.cx=cx;n.cy=cy;n.okern=okern;
    n.kx=cx+n.kern.x-n.ex;n.ky=cy+n.kern.y-n.ey;
    for(const c of n.kids)zet(c,cx+c.x-n.ex,cy+c.y-n.ey,{x:n.kx,y:n.ky});
  };
  for(const n of roots)zet(n,n.x-e.x,n.y-e.y,null);
  return roots;
}

/* ---------- tekenen ---------- */
function regels(naam){
  const uit=[];for(const w of String(naam).split(/\s+/)){const l=uit.at(-1);if(l&&(l+' '+w).length<=12)uit[uit.length-1]=l+' '+w;else uit.push(w)}
  if(uit.length>3){uit.length=3;uit[2]+='…'}
  return uit;
}
const g=n=>n.toFixed(1);
function persoon(x,y,r,naam,cls,rol,tekst){
  return `<g class="ck-p ${cls}"><title>${esc(naam+(rol?', '+rol:''))}</title><circle cx="${g(x)}" cy="${g(y)}" r="${r}"/><text x="${g(x)}" y="${g(y+r*.28)}" font-size="${g(r*.8)}">${esc(tekst||initialen(naam))}</text></g>`;
}
function teken(n){
  const {k,kx,ky,P,F,smal}=n,c=cijfers(k.id),naam=k.naam||'Naamloze kring',rs=regels(naam);
  const f=Math.max(9,Math.min(F,2*(n.kern.ring-P-6)/(Math.max(...rs.map(r=>r.length))*.6)));
  const top=ky-((rs.length-1)*f*1.1)/2-(c.laat?f*.55:f*.2);
  let y=top;
  let t=rs.map((r,i)=>{y=top+i*f*1.1;return `<text class="nm" x="${g(kx)}" y="${g(y)}" font-size="${g(f)}">${esc(r)}</text>`}).join('');
  y+=F*1.15;t+=`<text class="sub" x="${g(kx)}" y="${g(y)}" font-size="${g(F*.8)}">${c.open} open</text>`;
  if(c.laat)t+=`<text class="laat" x="${g(kx)}" y="${g(y+F)}" font-size="${g(F*.8)}">${c.laat} te laat</text>`;
  const pl=[...n.tonen.map(l=>[l])];if(n.rest)pl.push([`Nog ${n.rest} leden`,'+'+n.rest]);
  // begin een halve stap naast de vertegenwoordiger, zodat stippen elkaar niet raken
  const hoek=n.okern&&k.vertegenwoordiger?Math.atan2(n.okern.y-n.cy,n.okern.x-n.cx):null;
  const start=hoek==null?-Math.PI/2:hoek+Math.PI/pl.length;
  const leden=pl.map(([l,kort],i)=>{const a=start+i*2*Math.PI/pl.length,fac=l===k.facilitator;return persoon(kx+n.kern.ring*Math.cos(a),ky+n.kern.ring*Math.sin(a),P,l,fac?'fac':'',fac?'facilitator':'',smal?' ':kort)}).join('');
  let vt='';
  if(hoek!=null){const a=hoek;vt=persoon(n.cx+n.r*Math.cos(a),n.cy+n.r*Math.sin(a),P+1,k.vertegenwoordiger,'vt',`vertegenwoordiger van ${naam} in ${n.ouder.naam||'de bovenliggende kring'}`,smal?' ':'')}
  const label=`${naam}${n.ouder?', binnen '+(n.ouder.naam||'de bovenliggende kring'):''}, ${(k.leden||[]).length} leden, ${c.open} open drivers${c.laat?`, ${c.laat} evaluatie${c.laat===1?'':'s'} te laat`:''}`;
  return `<g class="ck-k kc${kSlot(k.id)}" role="button" tabindex="0" data-act="ckKies" data-id="${esc(k.id)}" aria-pressed="${k.id===U.sel}" aria-label="${esc(label)}"><circle class="rand" cx="${g(n.cx)}" cy="${g(n.cy)}" r="${g(n.r)}"/>${t}${leden}${vt}</g>`+n.kids.map(teken).join('');
}
function beeld(){
  const roots=bouw(innerWidth<700);
  const x0=Math.min(...roots.map(n=>n.cx-n.r))-8,x1=Math.max(...roots.map(n=>n.cx+n.r))+8,y0=Math.min(...roots.map(n=>n.cy-n.r))-8,y1=Math.max(...roots.map(n=>n.cy+n.r))+8;
  return `<svg id="ckSvg" viewBox="${g(x0)} ${g(y0)} ${g(x1-x0)} ${g(y1-y0)}" role="group" aria-label="De organisatie in cirkels">${roots.map(teken).join('')}</svg>`;
}

// voor het overzicht: alleen de kringen, gekleurd op status. statusVan(k) geeft {u:'crit'|'warn'|'good',t:korte tekst,label}
function mini(statusVan){
  const roots=bouw(innerWidth<700,true);
  const t=n=>{const {k,kx,ky,F}=n,s=statusVan(k),naam=k.naam||'Naamloze kring',rs=regels(naam),top=ky-(rs.length-1)*F*.55-F*.15;
    return `<g class="ck-k ck-mini u-${s.u}" role="button" tabindex="0" data-act="dbKring" data-id="${esc(k.id)}" aria-label="${esc(`${naam}: ${s.label}, ${s.t}`)}"><circle class="rand" cx="${g(n.cx)}" cy="${g(n.cy)}" r="${g(n.r)}"/>${rs.map((r,i)=>`<text class="nm" x="${g(kx)}" y="${g(top+i*F*1.1)}" font-size="${F}">${esc(r)}</text>`).join('')}<text class="st" x="${g(kx)}" y="${g(top+rs.length*F*1.1+F*.1)}" font-size="${g(F*.82)}">${s.u==='good'?'✓ ':s.u==='crit'?'! ':''}${esc(s.t)}</text></g>`+n.kids.map(t).join('')};
  const x0=Math.min(...roots.map(n=>n.cx-n.r))-6,x1=Math.max(...roots.map(n=>n.cx+n.r))+6,y0=Math.min(...roots.map(n=>n.cy-n.r))-6,y1=Math.max(...roots.map(n=>n.cy+n.r))+6;
  return `<svg viewBox="${g(x0)} ${g(y0)} ${g(x1-x0)} ${g(y1-y0)}" role="group" aria-label="De kringen met hun status">${roots.map(t).join('')}</svg>`;
}

function paneel(){
  const k=D.kringOf(U.sel),id=U.sel,c=cijfers(id),ouder=k.ouder&&D.kringOf(k.ouder);
  const rol=l=>[l===k.facilitator&&'facilitator',l===k.notulist&&'notulist',ouder&&l===k.vertegenwoordiger&&'vertegenwoordiger'].filter(Boolean);
  const leden=[...new Set([...(k.leden||[]),...(ouder&&k.vertegenwoordiger?[k.vertegenwoordiger]:[])])];
  return `<section class="card ck-paneel kc${kSlot(id)}" aria-live="polite"><span class="eyebrow">${esc(soortNaam(k.soort)||'Team')}${ouder?' binnen '+esc(ouder.naam||'naamloze kring'):''}</span><h2>${esc(k.naam||'Naamloze kring')}</h2>
    ${stageBar(c.ds,true)}<div class="nums"><div><b>${c.open}</b>open</div><div><b>${c.bes}</b>besluiten</div><div><b class="${c.laat?'hot':''}">${c.laat}</b>te laat</div></div>
    <h3>Leden</h3>${leden.length?`<ul class="ck-leden">${leden.map(l=>`<li>${esc(l)}${rol(l).map(r=>` <span class="chip">${r}</span>`).join('')}</li>`).join('')}</ul>`:'<p class="mut">Nog geen leden.</p>'}
    ${ouder?`<p class="small mut">${k.vertegenwoordiger?`${esc(k.vertegenwoordiger)} neemt ook deel aan het overleg van ${esc(ouder.naam||'de bovenliggende kring')}.`:'Deze kring heeft nog geen vertegenwoordiger. Kies er een bij Kring.'}</p>`:''}
    <div class="row"><button class="b" data-act="goKring" data-id="${esc(id)}">Open kring</button><button class="b o" data-act="ckBewerk" data-id="${esc(id)}">Aanpassen</button></div></section>`;
}

/* structuur: van links naar rechts, elke kring een vak, de vertegenwoordiger op de lijn */
function structuur(){
  const W=200,H=64,DX=270,DY=84,ks=D.kringen(),gezien=new Set();let rij=0,diep=0;
  const maak=(k,ouder,d)=>{gezien.add(k.id);diep=Math.max(diep,d);const kids=ks.filter(x=>x.ouder===k.id&&!gezien.has(x.id)).map(x=>maak(x,k,d+1));
    return {k,ouder,kids,x:d*DX,y:kids.length?(kids[0].y+kids.at(-1).y)/2:rij++*DY}};
  const roots=ks.filter(k=>!k.ouder||!ks.some(x=>x.id===k.ouder)).map(k=>maak(k,null,0));
  for(const k of ks)if(!gezien.has(k.id))roots.push(maak(k,null,0));
  const lijnen=n=>n.kids.map(c=>`<path class="ck-lijn" d="M${n.x+W} ${n.y+H/2}H${n.x+W+18}V${c.y+H/2}H${c.x}"/>`+lijnen(c)).join('');
  const vak=n=>{const {k,x,y}=n,c=cijfers(k.id),naam=k.naam||'Naamloze kring',kort=naam.length>19?naam.slice(0,18)+'…':naam;
    const vt=n.ouder&&k.vertegenwoordiger?persoon(x-26,y+H/2,17,k.vertegenwoordiger,'vt',`vertegenwoordiger van ${naam} in ${n.ouder.naam||'de bovenliggende kring'}`):'';
    return `<g class="ck-k vak kc${kSlot(k.id)}" role="button" tabindex="0" data-act="ckKies" data-id="${esc(k.id)}" aria-pressed="${k.id===U.sel}" aria-label="${esc(naam+(n.ouder?', binnen '+(n.ouder.naam||'de bovenliggende kring'):''))}"><title>${esc(naam)}</title><rect class="rand" x="${x}" y="${y}" width="${W}" height="${H}" rx="12"/><text class="nm" x="${x+16}" y="${y+27}" font-size="16">${esc(kort)}</text><text class="sub" x="${x+16}" y="${y+48}" font-size="13">${(k.leden||[]).length} leden · ${c.open} open${c.laat?` · ${c.laat} te laat`:''}</text>${vt}</g>`+n.kids.map(vak).join('')};
  const w=diep*DX+W+12,h=Math.max(1,rij)*DY-DY+H+12;
  return `<div class="ck-rol"><svg id="ckSvg" width="${w}" height="${h}" viewBox="-6 -6 ${w} ${h}" role="group" aria-label="De structuur van de organisatie">${roots.map(lijnen).join('')}${roots.map(vak).join('')}</svg></div>`;
}

/* mensen: iedereen met de kringen en rollen, wie in de meeste kringen zit eerst */
function mensen(){
  const p=new Map(),zet=(naam,kring,rol)=>{naam=String(naam||'').trim();if(!naam)return;if(!p.has(naam))p.set(naam,new Map());const m=p.get(naam);if(!m.has(kring))m.set(kring,new Set());if(rol)m.get(kring).add(rol)};
  const verbindt=new Set();
  for(const k of D.kringen()){
    for(const l of k.leden||[])zet(l,k.id);
    zet(k.facilitator,k.id,'facilitator');zet(k.notulist,k.id,'notulist');
    if(k.vertegenwoordiger&&k.ouder&&D.kringOf(k.ouder)){zet(k.vertegenwoordiger,k.id,'vertegenwoordiger');zet(k.vertegenwoordiger,k.ouder,'namens '+(k.naam||'naamloze kring'));verbindt.add(k.vertegenwoordiger.trim())}
  }
  for(const r of Object.values(S.rollen||{})){const kr=r.kring||D.HOOFD;if(r.houder&&D.kringOf(kr)){const n=String(r.naam||'rol').trim();zet(r.houder,kr,n.charAt(0).toLowerCase()+n.slice(1))}}
  const rijen=[...p].sort((a,b)=>b[1].size-a[1].size||a[0].localeCompare(b[0]));
  if(!rijen.length)return '<div class="empty"><h3>Nog geen mensen</h3><p>Voeg leden toe bij Kring, dan zie je hier wie waar meedoet.</p></div>';
  return `<ul class="ck-mens">${rijen.map(([naam,m])=>`<li><span class="ck-av${verbindt.has(naam)?' v':''}" aria-hidden="true">${esc(initialen(naam))}</span><div><b>${esc(naam)}</b><ul>${[...m].map(([id,rollen])=>`<li><button data-act="goKring" data-id="${esc(id)}"><span class="kdot kc${kSlot(id)}" aria-hidden="true"></span>${esc(D.kName(id))}</button>${rollen.size?` <span class="small mut">${esc([...rollen].join(', '))}</span>`:''}</li>`).join('')}</ul></div></li>`).join('')}</ul>`;
}

function stand(){
  return `<div class="org">${D.kringen().map(k=>{const c=cijfers(k.id),inn=c.ds.filter(d=>(d.herkomst||[]).length&&d.status!=='klaar').length;return `<div class="kcard kc${kSlot(k.id)}"><div class="row sp"><b>${esc(k.naam||'Naamloze kring')}</b><span class="chip">${esc(soortNaam(k.soort)||'Team')}</span></div>
    <span class="small mut">${(k.leden||[]).length} leden${k.facilitator?' · facilitator '+esc(k.facilitator):''}</span>
    ${stageBar(c.ds,true)}<div class="nums"><div><b>${c.open}</b>open</div><div><b>${c.bes}</b>besluiten</div><div><b class="${c.laat?'hot':''}">${c.laat}</b>te laat</div></div>
    ${inn?`<span class="small"><span class="chip hot">${inn} doorgezet</span></span>`:''}
    <button class="b o" data-act="goKring" data-id="${esc(k.id)}">Open kring</button></div>`}).join('')}</div>`;
}

const UITLEG={cirkels:'Een kring binnen een andere kring hoort daarbij. Klik op een cirkel voor meer.',structuur:'Van de bovenste kring naar de kringen eronder. Klik op een kring voor meer.',mensen:'Wie doet waar mee? Oranje is iemand die twee kringen verbindt.',stand:'Per kring: wat er open staat, wat besloten is en wat te laat is.'};
function view(){
  if(!U.sel||!D.kringOf(U.sel))U.sel=S.kring;
  const tek=U.v==='cirkels'||U.v==='structuur';
  const leg=`<ul class="ck-leg">${U.v==='cirkels'?'<li><i></i>Lid</li><li><i class="f"></i>Facilitator</li>':''}<li><i class="v"></i>Vertegenwoordiger: hoort bij beide kringen</li></ul>`;
  return `<div class="row sp" style="margin-bottom:14px"><div><h2 style="margin-bottom:4px">De organisatie in beeld</h2><p class="mut" style="margin:0">${UITLEG[U.v]}</p></div>${tek?'<button class="b o" data-act="ckPng">Bewaar als afbeelding</button>':''}</div>
  <div class="ck-kies" role="group" aria-label="Weergave">${WEERGAVEN.map(([v,t])=>`<button data-act="ckWeergave" data-v="${v}" aria-pressed="${v===U.v}">${t}</button>`).join('')}</div>
  ${tek?`<div class="ck"><div class="card ck-beeld">${U.v==='cirkels'?beeld():structuur()}${leg}</div>${paneel()}</div>`:U.v==='mensen'?mensen():stand()}`;
}

/* ---------- acties ---------- */
S3.on('ckWeergave',b=>{U.v=b.dataset.v;if(!window.S3DEMO)try{localStorage.setItem(LS,U.v)}catch(e){}});
S3.on('ckKies',b=>{U.sel=b.dataset.id});
S3.on('ckBewerk',b=>{D.setKring(b.dataset.id);location.hash='kring'});
S3.on('ckPng',()=>{bewaar().catch(e=>{console.error(e);flash('De afbeelding kon niet worden gemaakt')})});
document.addEventListener('keydown',e=>{const k=e.target.closest?.('.ck-k');if(k&&(e.key==='Enter'||e.key===' ')){e.preventDefault();k.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
let smal=innerWidth<700;
addEventListener('resize',()=>{const n=innerWidth<700;if(n!==smal){smal=n;if(S.view==='organisatie'||S.view==='overzicht')S3.render()}});

async function png(){
  const bron=document.getElementById('ckSvg'),svg=bron.cloneNode(true);
  // kleuren uit de stijlen vast in de tekening zetten: een losse afbeelding kent de stylesheet niet
  const van=bron.querySelectorAll('circle,text,rect,path'),naar=svg.querySelectorAll('circle,text,rect,path');
  const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});cv.width=cv.height=1;
  const rgb=k=>{cx.clearRect(0,0,1,1);cx.fillStyle=k;cx.fillRect(0,0,1,1);const [r,gr,b]=cx.getImageData(0,0,1,1).data;return `rgb(${r},${gr},${b})`};
  van.forEach((el,i)=>{const s=getComputedStyle(el),o=naar[i];o.setAttribute('fill',s.fill==='none'?'none':rgb(s.fill));
    if(el.tagName!=='text'){o.setAttribute('stroke',rgb(s.stroke));o.setAttribute('stroke-width',el.classList.contains('rand')?'2.5':s.strokeWidth)}
    else{o.setAttribute('text-anchor',s.textAnchor);o.setAttribute('font-weight',s.fontWeight)}});
  const vb=bron.viewBox.baseVal,sc=2000/Math.max(vb.width,vb.height),w=Math.round(vb.width*sc),h=Math.round(vb.height*sc);
  svg.setAttribute('xmlns','http://www.w3.org/2000/svg');svg.setAttribute('width',w);svg.setAttribute('height',h);svg.setAttribute('font-family','system-ui,-apple-system,"Segoe UI",sans-serif');
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));await img.decode();
  const uit=document.createElement('canvas');uit.width=w;uit.height=h;const c=uit.getContext('2d');
  c.fillStyle=getComputedStyle(bron.closest('.card')).backgroundColor;c.fillRect(0,0,w,h);c.drawImage(img,0,0,w,h);
  return new Promise((ok,nee)=>uit.toBlob(b=>b?ok(b):nee(new Error('geen afbeelding')),'image/png'));
}
async function bewaar(){
  const data=await png();const dl=await window.claude?.use?.('downloads');
  if(!dl?.save){flash('Bewaren kan hier niet');return}
  await dl.save({filename:`organisatie-${U.v}.png`,data});flash('Afbeelding bewaard');
}
S3.cirkels={view,png,mini};
}
}
