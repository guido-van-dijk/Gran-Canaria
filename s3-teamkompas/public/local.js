/* Aansluiting buiten claude.ai: biedt dezelfde window.claude-functies als het platform.
   Met de meegeleverde server (Docker) worden gegevens gedeeld met collega's;
   zonder server valt de app terug op opslag in deze browser. Downloads werken altijd. */
(function(){
  const demo=window.S3DEMO;
  if(window.claude&&!demo)return;
  window.S3LOCAL=true;
  const api=p=>fetch('api/'+p,{credentials:'same-origin',cache:'no-store'});
  let ping=null;
  const info=()=>ping||(ping=api('ping').then(r=>r.ok?r.json():null).catch(()=>null));

  function makeDb(){
    const cols={},colL={},docL={};
    const snapOf=c=>({docs:Object.entries(cols[c]||{}).map(([id,v])=>({id,data:()=>v}))});
    const emit=c=>{for(const [cb] of colL[c]||[])try{cb(snapOf(c))}catch(e){console.error(e)}
      for(const k in docL){if(k.split('/')[0]!==c)continue;const id=k.split('/')[1];const v=(cols[c]||{})[id];for(const [cb] of docL[k])try{cb({exists:v!==undefined,data:()=>v})}catch(e){console.error(e)}}};
    const loading={};
    const load=(c,errCb)=>demo?Promise.resolve().then(()=>{cols[c]=cols[c]||demo.cols[c]||{};emit(c)}):loading[c]||(loading[c]=api('col/'+encodeURIComponent(c)).then(r=>{if(!r.ok)throw new Error('server antwoordt '+r.status);return r.json()}).then(o=>{cols[c]=o;emit(c)}).catch(e=>{delete loading[c];errCb&&errCb(e)}));
    let es=null,opened=false;
    function live(){if(es||demo)return;es=new EventSource('api/events');
      es.onopen=()=>{if(opened){for(const c in loading)delete loading[c];for(const c in cols)load(c)}opened=true};
      es.onmessage=ev=>{try{const m=JSON.parse(ev.data);cols[m.col]=cols[m.col]||{};if(m.data===null)delete cols[m.col][m.id];else cols[m.col][m.id]=m.data;emit(m.col)}catch(e){}}}
    const send=(key,method,body)=>demo?Promise.resolve():fetch('api/doc/'+key.split('/').map(encodeURIComponent).join('/'),{method,credentials:'same-origin',headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)}).then(r=>{if(!r.ok)throw new Error('server antwoordt '+r.status)});
    return {
      collection(c){return {onSnapshot(cb,err){live();(colL[c]=colL[c]||[]).push([cb,err]);if(cols[c])cb(snapOf(c));else load(c,err)}}},
      doc(key){const [c,id]=key.split('/');return {
        set(v){cols[c]=cols[c]||{};cols[c][id]=JSON.parse(JSON.stringify(v));return send(key,'PUT',v)},
        delete(){if(cols[c])delete cols[c][id];return send(key,'DELETE')},
        onSnapshot(cb,err){live();(docL[key]=docL[key]||[]).push([cb,err]);if(cols[c]){const v=cols[c][id];cb({exists:v!==undefined,data:()=>v})}else load(c,err)}}}
    };
  }
  const downloads={save({filename,data}){const blob=data instanceof Blob?data:new Blob([typeof data==='string'?data:JSON.stringify(data,null,2)],{type:/\.json$/.test(filename)?'application/json':/\.html?$/.test(filename)?'text/html':'text/markdown'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);return Promise.resolve()}};
  const coach={async json(prompt){const r=await fetch('api/ai',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt})});
    if(r.status===429){const e=new Error('druk');e.code='rate_limited';throw e}
    if(!r.ok){const e=new Error('coach');if(r.status===404||r.status===501)e.code='not_granted';throw e}
    const {text}=await r.json();const m=String(text||'').match(/\{[\s\S]*\}/);return m?JSON.parse(m[0]):null}};
  window.claude={async use(name){
    if(name==='downloads')return downloads;
    if(name==='db'&&demo)return makeDb();
    const i=await info();
    if(name==='db')return i&&i.db?makeDb():null;
    if(name==='sample')return i&&i.ai?coach:null;
    return null}};
})();
