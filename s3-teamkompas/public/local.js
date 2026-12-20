/* Aansluiting buiten claude.ai: biedt dezelfde window.claude-functies als het platform.
   Met de meegeleverde server (Docker) worden gegevens gedeeld met collega's en log je in met een eigen account;
   zonder server valt de app terug op opslag in deze browser. Downloads werken altijd.
   Stelt bij accounts window.S3USER ({naam,email,rol}) en window.S3AUTH (api, uitloggen, account) beschikbaar. */
(function(){
  const demo=window.S3DEMO;
  if(window.claude&&!demo)return;
  window.S3LOCAL=true;
  const H={'X-Requested-With':'s3'};
  const api=p=>fetch('api/'+p,{credentials:'same-origin',cache:'no-store'});
  // Alle wijzigende verzoeken krijgen de eigen header mee (CSRF-bescherming op de server).
  async function call(p,method,body){
    const r=await fetch('api/'+p,{method:method||'GET',credentials:'same-origin',cache:'no-store',headers:body===undefined?H:{...H,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
    let j=null;try{j=await r.json()}catch(e){}
    if(r.status===401&&p!=='login'&&p!=='setup'&&p!=='me')expired();
    if(!r.ok){const e=new Error(j?.error||('Server antwoordt '+r.status));e.status=r.status;e.code=j?.code;throw e}
    return j;
  }
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const toast=m=>{if(window.S3?.util?.flash)window.S3.util.flash(m);else console.warn(m)};
  const ROL={beheerder:'beheerder',lid:'lid',lezer:'lezer'};

  /* ---------- inlogscherm, eerste beheerder, nieuw wachtwoord ---------- */
  let gate=null;
  function screen(kind,msg){
    return new Promise(done=>{
      document.body.classList.add('auth');
      gate?.remove();
      gate=document.createElement('div');gate.className='auth-gate';gate.setAttribute('role','main');
      const logo=document.querySelector('header h1 svg')?.outerHTML||'';
      const F=(id,label,type,extra,help)=>`<label class="f" for="${id}"><span>${label}</span>${help?`<em id="${id}-h">${help}</em>`:''}<input id="${id}" type="${type}" ${extra||''}${help?` aria-describedby="${id}-h"`:''} required></label>`;
      const pwHelp='Minstens 10 tekens. Een zin van een paar woorden is sterk en makkelijk te onthouden.';
      const body=kind==='setup'?`<h2 id="auth-t">Welkom bij S3 Teamkompas</h2><p>Er zijn nog geen accounts. Maak eerst het account van de beheerder. Daarna voeg je collega's toe onder Beheer.</p>
          ${F('au-naam','Je naam','text','autocomplete="name" maxlength="80"')}${F('au-mail','E-mailadres','email','autocomplete="username" maxlength="200"')}${F('au-pw','Wachtwoord','password','autocomplete="new-password" minlength="10" maxlength="200"',pwHelp)}${F('au-pw2','Wachtwoord nog een keer','password','autocomplete="new-password" minlength="10" maxlength="200"')}
          <button class="b a">Beheerder maken en starten</button>`
        :kind==='wachtwoord'?`<h2 id="auth-t">Kies een eigen wachtwoord</h2><p>Je bent ingelogd met een eenmalig wachtwoord. Kies nu een wachtwoord dat alleen jij kent.</p>
          ${F('au-old','Eenmalig wachtwoord','password','autocomplete="current-password" maxlength="200"')}${F('au-pw','Nieuw wachtwoord','password','autocomplete="new-password" minlength="10" maxlength="200"',pwHelp)}${F('au-pw2','Nieuw wachtwoord nog een keer','password','autocomplete="new-password" minlength="10" maxlength="200"')}
          <div class="row"><button class="b a">Opslaan en verder</button><button type="button" class="b o" data-auth="uit">Uitloggen</button></div>`
        :`<h2 id="auth-t">Inloggen</h2><p>Log in met het account dat je van de beheerder hebt gekregen.</p>
          ${F('au-mail','E-mailadres','email','autocomplete="username" maxlength="200"')}${F('au-pw','Wachtwoord','password','autocomplete="current-password" maxlength="200"')}
          <button class="b a">Inloggen</button><p class="small mut" style="margin-top:14px">Wachtwoord vergeten? Vraag de beheerder om een nieuw eenmalig wachtwoord.</p>`;
      gate.innerHTML=`<div class="auth-box"><p class="auth-logo">${logo}<span>S3 Teamkompas</span></p><form class="card" novalidate aria-labelledby="auth-t">${body}<div class="auth-err" role="alert" id="au-err">${msg?esc(msg):''}</div></form>
        <p class="small mut auth-demo">Eerst rondkijken? <a href="?demo#overzicht">Open de demo</a>, zonder inloggen en zonder iets te bewaren.</p></div>`;
      document.body.append(gate);
      const f=gate.querySelector('form'),errEl=gate.querySelector('#au-err'),v=id=>gate.querySelector('#'+id)?.value||'';
      const fail=(t,id)=>{errEl.textContent='';setTimeout(()=>{errEl.textContent=t},30);const el=id&&gate.querySelector('#'+id);if(el){el.setAttribute('aria-invalid','true');el.focus()}};
      gate.querySelector('input')?.focus();
      gate.querySelector('[data-auth=uit]')?.addEventListener('click',async()=>{try{await call('logout','POST',{})}catch(e){}location.reload()});
      f.addEventListener('input',e=>e.target.removeAttribute('aria-invalid'));
      f.addEventListener('submit',async e=>{
        e.preventDefault();
        const btn=f.querySelector('button.a');
        for(const i of f.querySelectorAll('input'))if(!i.value.trim())return fail('Vul alle velden in.',i.id);
        if(kind!=='login'){if(v('au-pw').length<10)return fail('Kies een wachtwoord van minstens 10 tekens.','au-pw');if(v('au-pw')!==v('au-pw2'))return fail('De twee wachtwoorden zijn niet gelijk.','au-pw2')}
        btn.disabled=true;
        try{
          let j;
          if(kind==='setup')j=await call('setup','POST',{naam:v('au-naam'),email:v('au-mail'),wachtwoord:v('au-pw')});
          else if(kind==='wachtwoord')j=await call('me','PATCH',{huidig:v('au-old'),wachtwoord:v('au-pw')});
          else j=await call('login','POST',{email:v('au-mail'),wachtwoord:v('au-pw')});
          if(j?.user?.wachtwoordWijzigen){btn.disabled=false;done(screen('wachtwoord'));return}
          gate.remove();gate=null;document.body.classList.remove('auth');done(j.user);
        }catch(x){btn.disabled=false;fail(x.message||'Dat lukte niet. Probeer het opnieuw.',kind==='login'?'au-pw':null)}
      });
    });
  }
  // Sessie verlopen of account uitgezet: opnieuw inloggen en daarna de pagina vers laden.
  let expiring=false;
  function expired(){
    if(expiring||demo||!window.S3USER)return;expiring=true;
    screen('login','Je bent uitgelogd. Log opnieuw in om verder te gaan.').then(()=>location.reload());
  }
  function setUser(u){
    window.S3USER=u?{naam:u.naam,email:u.email,rol:ROL[u.rol]||'lezer'}:null;
    document.dispatchEvent(new CustomEvent('s3user'));
  }
  // Geeft {db, ai} terug zodra de gebruiker is ingelogd, of null zonder server.
  async function connect(){
    let ping=null;try{const r=await api('ping');ping=r.ok?await r.json():null}catch(e){}
    if(!ping)return null;
    if(!ping.accounts)return ping;
    let u=null;
    try{const r=await api('session');if(!r.ok)return null;const j=await r.json();u=j.user||await screen(j.setup?'setup':'login')}catch(e){return null}
    if(u?.wachtwoordWijzigen)u=await screen('wachtwoord');
    setUser(u);
    return ping;
  }
  let info=null;
  // Demo: nooit inloggen en nooit gegevens naar de server. De coach doet alleen mee als je al bent ingelogd (lid of beheerder).
  async function probeDemo(){
    let ai=false;
    try{const p=await api('ping');if(p.ok&&(await p.json()).ai){const u=(await (await api('session')).json()).user;ai=!!u&&!u.wachtwoordWijzigen&&u.rol!=='lezer'}}catch(e){}
    return {db:true,ai};
  }
  const ready=()=>info||(info=demo?probeDemo():connect());

  window.S3AUTH=demo?null:{
    api:call,
    async uitloggen(){try{await call('logout','POST',{})}catch(e){}location.hash='';location.reload()},
    async account(changes){const j=await call('me','PATCH',changes);setUser(j.user);return j.user}
  };

  function makeDb(){
    const cols={},colL={},docL={};
    const snapOf=c=>({docs:Object.entries(cols[c]||{}).map(([id,v])=>({id,data:()=>v}))});
    const emit=c=>{for(const [cb] of colL[c]||[])try{cb(snapOf(c))}catch(e){console.error(e)}
      for(const k in docL){if(k.split('/')[0]!==c)continue;const id=k.split('/')[1];const v=(cols[c]||{})[id];for(const [cb] of docL[k])try{cb({exists:v!==undefined,data:()=>v})}catch(e){console.error(e)}}};
    const loading={};
    const load=(c,errCb)=>demo?Promise.resolve().then(()=>{cols[c]=cols[c]||demo.cols[c]||{};emit(c)}):loading[c]||(loading[c]=api('col/'+encodeURIComponent(c)).then(r=>{if(r.status===401)expired();if(!r.ok)throw new Error('server antwoordt '+r.status);return r.json()}).then(o=>{cols[c]=o;emit(c)}).catch(e=>{delete loading[c];errCb&&errCb(e)}));
    // Na een geweigerde wijziging de echte stand opnieuw ophalen, zodat het scherm klopt met de server.
    const reload=c=>{delete loading[c];return load(c)};
    let es=null,opened=false;
    function live(){if(es||demo)return;es=new EventSource('api/events');
      es.onopen=()=>{if(opened){for(const c in loading)delete loading[c];for(const c in cols)load(c)}opened=true};
      es.onerror=()=>{if(es.readyState===2){es=null;api('session').then(r=>r.json()).then(j=>{if(!j.user||j.user.wachtwoordWijzigen)expired();else setTimeout(live,3000)}).catch(()=>setTimeout(live,5000))}};
      es.onmessage=ev=>{try{const m=JSON.parse(ev.data);cols[m.col]=cols[m.col]||{};if(m.data===null)delete cols[m.col][m.id];else cols[m.col][m.id]=m.data;emit(m.col)}catch(e){}}}
    const send=(key,method,body)=>{if(demo)return Promise.resolve();const c=key.split('/')[0];
      return call('doc/'+key.split('/').map(encodeURIComponent).join('/'),method,body).catch(e=>{
        if(e.status===403){reload(c);throw new Error(e.code==='wachtwoord'?e.message:'je hebt geen rechten om dit te wijzigen')}
        if(e.status===401)throw new Error('je bent uitgelogd');throw e})};
    return {
      collection(c){return {onSnapshot(cb,err){live();(colL[c]=colL[c]||[]).push([cb,err]);if(cols[c])cb(snapOf(c));else load(c,err)}}},
      doc(key){const [c,id]=key.split('/');return {
        set(v){cols[c]=cols[c]||{};cols[c][id]=JSON.parse(JSON.stringify(v));return send(key,'PUT',v)},
        delete(){if(cols[c])delete cols[c][id];return send(key,'DELETE')},
        onSnapshot(cb,err){live();(docL[key]=docL[key]||[]).push([cb,err]);if(cols[c]){const v=cols[c][id];cb({exists:v!==undefined,data:()=>v})}else load(c,err)}}},
      reload
    };
  }
  const downloads={save({filename,data}){const blob=data instanceof Blob?data:new Blob([typeof data==='string'?data:JSON.stringify(data,null,2)],{type:/\.json$/.test(filename)?'application/json':/\.html?$/.test(filename)?'text/html':'text/markdown'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);return Promise.resolve()}};
  const coach={async json(prompt){
    let r;try{r=await fetch('api/ai',{method:'POST',credentials:'same-origin',headers:{...H,'Content-Type':'application/json'},body:JSON.stringify({prompt})})}catch(e){throw new Error('coach')}
    if(r.status===429){const e=new Error('druk');e.code='rate_limited';throw e}
    if(r.status===401)expired();
    if(!r.ok){const e=new Error('coach');if(r.status===404||r.status===501||r.status===403)e.code='not_granted';throw e}
    const {text}=await r.json();const m=String(text||'').match(/\{[\s\S]*\}/);return m?JSON.parse(m[0]):null}};
  window.claude={async use(name){
    if(name==='downloads')return downloads;
    const i=await ready();
    if(name==='db')return i&&i.db?makeDb():null;
    if(name==='sample')return i&&i.ai&&window.S3USER?.rol!=='lezer'?coach:null;
    return null}};
})();
