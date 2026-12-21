// Tests voor accounts, rollen en beveiliging van server.js. Draai met: npm test
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');

const SERVER = path.join(__dirname, '..', 'server.js');
const procs = [];
const freePort = () => new Promise(ok => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
async function start(env = {}, dir) {
  const port = await freePort();
  const DATA_DIR = dir || fs.mkdtempSync(path.join(os.tmpdir(), 's3t-'));
  const child = spawn(process.execPath, [SERVER], { env: { PATH: process.env.PATH, PORT: String(port), DATA_DIR, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { out += d; });
  procs.push(child);
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i++) { try { await fetch(base + '/api/ping'); break; } catch (e) { await new Promise(r => setTimeout(r, 50)); } }
  return { base, DATA_DIR, child, out: () => out, stop: () => new Promise(r => { child.once('exit', r); child.kill('SIGTERM'); }) };
}
after(() => { for (const p of procs) if (p.exitCode === null) p.kill('SIGTERM'); });

// Kleine client met een eigen cookie, zoals een browser.
function client(base) {
  let cookie = '';
  const c = async (method, p, body, headers = {}) => {
    const h = { 'X-Requested-With': 's3', ...headers };
    if (body !== undefined && !h['Content-Type']) h['Content-Type'] = 'application/json';
    if (cookie) h.Cookie = cookie;
    const r = await fetch(base + p, { method, headers: h, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body), redirect: 'manual' });
    const sc = r.headers.get('set-cookie');
    if (sc) { const v = sc.split(';')[0]; cookie = /=$/.test(v) ? '' : v; c.lastSetCookie = sc; }
    let j = null; const t = await r.text(); try { j = JSON.parse(t); } catch (e) { j = t; }
    return { status: r.status, body: j, headers: r.headers };
  };
  c.cookie = () => cookie; c.setCookie = v => { cookie = v; };
  return c;
}
const PW = 'correct horse battery';

let S, admin, lid, lezer, ids = {};
before(async () => {
  S = await start({ APP_PASSWORD: 'oud-wachtwoord', ANTHROPIC_API_KEY: 'sk-test-geheim-123', AI_MODEL: 'claude-test' });
  admin = client(S.base); lid = client(S.base); lezer = client(S.base);
});

test('eerste start: setup alleen zolang er geen accounts zijn', async () => {
  assert.deepEqual((await admin('GET', '/api/setup')).body, { nodig: true });
  assert.deepEqual((await admin('GET', '/api/session')).body, { user: null, setup: true });
  const anon = await admin('GET', '/api/col/drivers');
  assert.equal(anon.status, 401); assert.equal(anon.body.setup, true);
  assert.equal((await admin('POST', '/api/setup', { naam: 'Anna', email: 'anna@x.nl', wachtwoord: 'kort' })).status, 400);
  // zonder CSRF-header en zonder JSON: geweigerd
  const r0 = await fetch(S.base + '/api/setup', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ naam: 'X', email: 'x@x.nl', wachtwoord: PW }) });
  assert.equal(r0.status, 403);
  const r = await admin('POST', '/api/setup', { naam: 'Anna', email: 'Anna@X.nl', wachtwoord: PW });
  assert.equal(r.status, 200); assert.equal(r.body.user.rol, 'beheerder'); assert.equal(r.body.user.email, 'anna@x.nl');
  const sc = admin.lastSetCookie;
  assert.match(sc, /HttpOnly/); assert.match(sc, /SameSite=Lax/); assert.match(sc, /Path=\//); assert.match(sc, /Max-Age=1209600/); assert.doesNotMatch(sc, /Secure/);
  const again = await client(S.base)('POST', '/api/setup', { naam: 'Eve', email: 'eve@x.nl', wachtwoord: PW });
  assert.equal(again.status, 403);
  assert.deepEqual((await admin('GET', '/api/setup')).body, { nodig: false });
  assert.match(S.out(), /APP_PASSWORD wordt niet meer gebruikt/);
});

test('beheerder maakt een lid en een lezer met eenmalig wachtwoord', async () => {
  const a = await admin('POST', '/api/users', { naam: 'Lars', email: 'lars@x.nl', rol: 'lid' });
  assert.equal(a.status, 200); assert.match(a.body.wachtwoord, /^[\w]{4}-[\w]{4}-[\w]{4}-[\w]{4}$/);
  assert.equal(a.body.user.hash, undefined); assert.equal(a.body.user.salt, undefined);
  ids.lid = a.body.user.id; ids.lidPw = a.body.wachtwoord;
  const b = await admin('POST', '/api/users', { naam: 'Lies', email: 'lies@x.nl', rol: 'lezer' });
  ids.lezer = b.body.user.id; ids.lezerPw = b.body.wachtwoord;
  assert.equal((await admin('POST', '/api/users', { naam: 'Dubbel', email: 'LARS@x.nl', rol: 'lid' })).status, 409);
  assert.equal((await admin('POST', '/api/users', { naam: 'X', email: 'geen-mail', rol: 'lid' })).status, 400);
  assert.equal((await admin('POST', '/api/users', { naam: 'X', email: 'x2@x.nl', rol: 'koning' })).status, 400);
});

test('eenmalig wachtwoord: eerst zelf een nieuw wachtwoord kiezen', async () => {
  const r = await lid('POST', '/api/login', { email: 'lars@x.nl', wachtwoord: ids.lidPw });
  assert.equal(r.status, 200); assert.equal(r.body.user.wachtwoordWijzigen, true);
  const blocked = await lid('GET', '/api/col/drivers');
  assert.equal(blocked.status, 403); assert.equal(blocked.body.code, 'wachtwoord');
  assert.equal((await lid('PATCH', '/api/me', { huidig: 'fout', wachtwoord: PW + ' lid' })).status, 400);
  assert.equal((await lid('PATCH', '/api/me', { huidig: ids.lidPw, wachtwoord: 'te kort' })).status, 400);
  const ok = await lid('PATCH', '/api/me', { huidig: ids.lidPw, wachtwoord: PW + ' lid' });
  assert.equal(ok.status, 200); assert.equal(ok.body.user.wachtwoordWijzigen, false);
  assert.equal((await lid('GET', '/api/col/drivers')).status, 200);
  await lezer('POST', '/api/login', { email: 'lies@x.nl', wachtwoord: ids.lezerPw });
  assert.equal((await lezer('PATCH', '/api/me', { huidig: ids.lezerPw, wachtwoord: PW + ' lezer' })).status, 200);
});

test('rechten per rol op elk endpoint', async () => {
  const anon = client(S.base);
  const cases = [
    // [methode, pad, body, anon, lezer, lid, beheerder]
    ['GET', '/api/ping', undefined, 200, 200, 200, 200],
    ['GET', '/api/me', undefined, 401, 200, 200, 200],
    ['GET', '/api/session', undefined, 200, 200, 200, 200],
    ['GET', '/api/col/drivers', undefined, 401, 200, 200, 200],
    ['PUT', '/api/doc/drivers/d1', { titel: 'x' }, 401, 403, 200, 200],
    ['DELETE', '/api/doc/drivers/d1', undefined, 401, 403, 200, 200],
    ['PUT', '/api/doc/instellingen/org', { soort: 'zorg' }, 401, 403, 403, 200],
    ['DELETE', '/api/doc/instellingen/tmp', undefined, 401, 403, 403, 200],
    ['GET', '/api/users', undefined, 401, 403, 403, 200],
    ['POST', '/api/users', { naam: 'Z', email: 'z@x.nl', rol: 'lezer' }, 401, 403, 403, 200],
    ['GET', '/api/backup', undefined, 401, 403, 403, 200],
    ['POST', '/api/restore', { collecties: { drivers: { r1: { titel: 'terug' } } } }, 401, 403, 403, 200],
    ['GET', '/api/admin/status', undefined, 401, 403, 403, 200],
    ['POST', '/api/ai', { prompt: 1 }, 401, 403, 400, 400],
    ['POST', '/api/wipe', { bevestig: 'nee' }, 401, 403, 403, 400],
  ];
  for (const [m, p, body, ...want] of cases) {
    const got = [];
    for (const who of [anon, lezer, lid, admin]) got.push((await who(m, p, body)).status);
    assert.deepEqual(got, want, `${m} ${p}`);
  }
  // users.json staat nooit in de app-gegevens
  const u = await admin('GET', '/api/col/users');
  assert.deepEqual(u.body, {});
  const bk = await admin('GET', '/api/backup');
  const txt = JSON.stringify(bk.body);
  assert.ok(!/hash|salt|anna@x\.nl|lars@x\.nl/.test(txt), 'backup bevat geen accountgegevens');
  assert.equal(bk.body.drivers.r1.titel, 'terug');
  // coachstatus zonder sleutel
  const st = await admin('GET', '/api/admin/status');
  assert.equal(st.body.coach.aanbieder, 'anthropic'); assert.equal(st.body.coach.model, 'claude-test');
  assert.ok(!JSON.stringify(st.body).includes('sk-test'), 'geen sleutel in de status');
});

test('CSRF: wijzigingen zonder eigen header of JSON, of van een andere site, worden geweigerd', async () => {
  const ck = admin.cookie();
  const raw = (headers, method = 'PUT') => fetch(S.base + '/api/doc/drivers/c1', { method, headers: { Cookie: ck, ...headers }, body: method === 'DELETE' ? undefined : JSON.stringify({ a: 1 }) }).then(r => r.status);
  assert.equal(await raw({ 'Content-Type': 'text/plain' }), 403);
  assert.equal(await raw({ 'Content-Type': 'application/x-www-form-urlencoded' }), 403);
  assert.equal(await raw({}, 'DELETE'), 403);
  assert.equal(await raw({ 'X-Requested-With': 's3', Origin: 'https://evil.example' }), 403);
  assert.equal(await raw({ 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'cross-site' }), 403);
  assert.equal(await raw({ 'Content-Type': 'application/json' }), 200);
  assert.equal(await raw({ 'X-Requested-With': 's3' }, 'DELETE'), 200);
  const host = new URL(S.base).host;
  assert.equal(await raw({ 'X-Requested-With': 's3', Origin: 'http://' + host }), 200);
});

test('verkeerd wachtwoord geeft een algemene melding; na 5 pogingen tijdelijk geblokkeerd', async () => {
  const c = client(S.base);
  const w = await c('POST', '/api/login', { email: 'lars@x.nl', wachtwoord: 'fout fout fout' });
  const n = await c('POST', '/api/login', { email: 'bestaatniet@x.nl', wachtwoord: 'fout fout fout' });
  assert.equal(w.status, 401); assert.equal(n.status, 401); assert.equal(w.body.error, n.body.error);
  for (let i = 0; i < 4; i++) await c('POST', '/api/login', { email: 'lars@x.nl', wachtwoord: 'fout' + i });
  const locked = await c('POST', '/api/login', { email: 'lars@x.nl', wachtwoord: PW + ' lid' });
  assert.equal(locked.status, 429);
  // een ander account vanaf hetzelfde adres werkt nog
  assert.equal((await client(S.base)('POST', '/api/login', { email: 'lies@x.nl', wachtwoord: PW + ' lezer' })).status, 200);
  // de bestaande sessie van Lars werkt gewoon door
  assert.equal((await lid('GET', '/api/me')).status, 200);
  const log = fs.readFileSync(path.join(S.DATA_DIR, 'audit.log'), 'utf8');
  assert.match(log, /inloggen-mislukt/); assert.match(log, /inloggen-geblokkeerd/); assert.doesNotMatch(log, /fout fout|correct horse/);
});

test('laatste beheerder: niet zichzelf verwijderen, uitzetten of degraderen', async () => {
  const me = (await admin('GET', '/api/me')).body.user;
  assert.equal((await admin('DELETE', '/api/users/' + me.id)).status, 400);
  assert.equal((await admin('PATCH', '/api/users/' + me.id, { rol: 'lid' })).status, 400);
  assert.equal((await admin('PATCH', '/api/users/' + me.id, { actief: false })).status, 400);
  // met twee beheerders mag de een de ander uitzetten; daarna is er weer één
  const b = await admin('POST', '/api/users', { naam: 'Bob', email: 'bob@x.nl', rol: 'beheerder' });
  const bob = client(S.base);
  await bob('POST', '/api/login', { email: 'bob@x.nl', wachtwoord: b.body.wachtwoord });
  await bob('PATCH', '/api/me', { huidig: b.body.wachtwoord, wachtwoord: PW + ' bob' });
  assert.equal((await admin('PATCH', '/api/users/' + b.body.user.id, { actief: false })).status, 200);
  // Bob is uit; Anna is nu de enige actieve beheerder en blijft dat
  assert.equal((await bob('GET', '/api/me')).status, 401);
  assert.equal(activeAdmins((await admin('GET', '/api/users')).body.users), 1);
  // inactieve beheerder verwijderen mag
  assert.equal((await admin('DELETE', '/api/users/' + b.body.user.id)).status, 200);
  function activeAdmins(list) { return list.filter(u => u.rol === 'beheerder' && u.actief).length; }
});

test('uitgezet account: sessie vervalt en de live verbinding sluit', async () => {
  const c = client(S.base);
  const n = await admin('POST', '/api/users', { naam: 'Sven', email: 'sven@x.nl', rol: 'lid' });
  await c('POST', '/api/login', { email: 'sven@x.nl', wachtwoord: n.body.wachtwoord });
  await c('PATCH', '/api/me', { huidig: n.body.wachtwoord, wachtwoord: PW + ' sven' });
  const ac = new AbortController();
  const r = await fetch(S.base + '/api/events', { headers: { Cookie: c.cookie() }, signal: ac.signal });
  assert.equal(r.status, 200);
  const reader = r.body.getReader();
  await reader.read(); // retry-regel
  // wijziging komt live binnen
  await admin('PUT', '/api/doc/drivers/live1', { titel: 'live' });
  const msg = new TextDecoder().decode((await reader.read()).value);
  assert.match(msg, /live1/);
  await admin('PATCH', '/api/users/' + n.body.user.id, { actief: false });
  const end = await Promise.race([reader.read(), new Promise(ok => setTimeout(() => ok('timeout'), 3000))]);
  assert.notEqual(end, 'timeout'); assert.equal(end.done, true);
  assert.equal((await c('GET', '/api/col/drivers')).status, 401);
  assert.equal((await c('POST', '/api/login', { email: 'sven@x.nl', wachtwoord: PW + ' sven' })).status, 401);
  // zonder sessie geen live verbinding
  assert.equal((await fetch(S.base + '/api/events')).status, 401);
});

test('nieuw wachtwoord door beheerder logt de persoon overal uit', async () => {
  const before = lezer.cookie();
  const r = await admin('PATCH', '/api/users/' + ids.lezer, { resetWachtwoord: true });
  assert.equal(r.status, 200); assert.ok(r.body.wachtwoord);
  assert.equal((await lezer('GET', '/api/me')).status, 401);
  lezer.setCookie(before);
  assert.equal((await lezer('GET', '/api/col/drivers')).status, 401);
  const l = await lezer('POST', '/api/login', { email: 'lies@x.nl', wachtwoord: r.body.wachtwoord });
  assert.equal(l.body.user.wachtwoordWijzigen, true);
  await lezer('PATCH', '/api/me', { huidig: r.body.wachtwoord, wachtwoord: PW + ' lezer2' });
});

test('uitloggen beëindigt de sessie en wist de cookie', async () => {
  const c = client(S.base);
  await c('POST', '/api/login', { email: 'lies@x.nl', wachtwoord: PW + ' lezer2' });
  const ck = c.cookie();
  const r = await c('POST', '/api/logout', {});
  assert.equal(r.status, 200); assert.match(c.lastSetCookie, /Max-Age=0/);
  c.setCookie(ck);
  assert.equal((await c('GET', '/api/me')).status, 401);
});

test('herstel via de opdrachtregel en sessies blijven na herstart', async () => {
  const out = execFileSync(process.execPath, [SERVER, '--reset-password', 'LARS@x.nl'], { env: { PATH: process.env.PATH, DATA_DIR: S.DATA_DIR } }).toString();
  const pw = out.match(/: (\S+)\n/)[1];
  assert.equal((await lid('GET', '/api/me')).status, 401, 'oude sessie vervalt');
  // de eerdere blokkade (5 mislukte pogingen) vervalt door het herstel
  const r2 = await client(S.base)('POST', '/api/login', { email: 'lars@x.nl', wachtwoord: pw });
  assert.equal(r2.status, 200); assert.equal(r2.body.user.wachtwoordWijzigen, true);
  assert.equal(execFileSyncStatus(['--reset-password', 'niemand@x.nl']), 1);
  // herstart: de sessie van de beheerder werkt nog
  await S.stop(); S = await start({}, S.DATA_DIR);
  const a2 = client(S.base); a2.setCookie(admin.cookie());
  assert.equal((await a2('GET', '/api/me')).status, 200);
  const sess = fs.readFileSync(path.join(S.DATA_DIR, 'sessions.json'), 'utf8');
  assert.ok(!sess.includes(admin.cookie().split('=')[1]), 'token zelf staat niet op schijf');
  const mode = fs.statSync(path.join(S.DATA_DIR, 'users.json')).mode & 0o777;
  assert.equal(mode, 0o600);
  function execFileSyncStatus(args) { try { execFileSync(process.execPath, [SERVER, ...args], { env: { PATH: process.env.PATH, DATA_DIR: S.DATA_DIR }, stdio: 'ignore' }); return 0; } catch (e) { return e.status; } }
});

test('terugzetten en alles wissen (beheerder)', async () => {
  const a = client(S.base); a.setCookie(admin.cookie());
  const r = await a('POST', '/api/restore', { collecties: { kringen: { k9: { naam: 'Terug' } }, '../x': { a: {} }, drivers: { '__proto__': { a: 1 }, ok2: 'geen object' } } });
  assert.equal(r.status, 200); assert.equal(r.body.documenten, 1);
  assert.equal((await a('GET', '/api/col/kringen')).body.k9.naam, 'Terug');
  const w = await a('POST', '/api/wipe', { bevestig: 'alles wissen' });
  assert.equal(w.status, 200); assert.ok(w.body.documenten >= 1);
  assert.deepEqual((await a('GET', '/api/col/kringen')).body, {});
  assert.ok(fs.existsSync(path.join(S.DATA_DIR, w.body.kopie)));
  // accounts blijven bestaan
  assert.ok((await a('GET', '/api/users')).body.users.length >= 3);
});

test('statische bestanden: geen pad buiten public', async () => {
  for (const p of ['/..%2fserver.js', '/%2e%2e/server.js', '/..%2f..%2fetc%2fpasswd', '/%2e%2e%2fdata%2fusers.json', '/x%00.js']) {
    const r = await fetch(S.base + p);
    const t = await r.text();
    assert.ok([400, 403, 404].includes(r.status), p + ' -> ' + r.status);
    assert.ok(!t.includes('scrypt') && !t.includes('root:'), p);
  }
  assert.equal((await fetch(S.base + '/%E0%A4%A')).status, 400);
  const idx = await fetch(S.base + '/');
  assert.equal(idx.status, 200);
  assert.equal((await fetch(S.base + '/users.json')).status, 404);
});

test('bootstrap met ADMIN_EMAIL en ADMIN_PASSWORD, en Secure-cookie achter HTTPS', async () => {
  const s = await start({ ADMIN_EMAIL: 'Root@Example.org', ADMIN_PASSWORD: 'heel-lang-wachtwoord', TRUST_PROXY: '1' });
  const c = client(s.base);
  assert.deepEqual((await c('GET', '/api/setup')).body, { nodig: false });
  const r = await c('POST', '/api/login', { email: 'root@example.org', wachtwoord: 'heel-lang-wachtwoord' }, { 'X-Forwarded-Proto': 'https' });
  assert.equal(r.status, 200); assert.equal(r.body.user.rol, 'beheerder');
  assert.match(c.lastSetCookie, /; Secure/);
  const r2 = await client(s.base)('POST', '/api/login', { email: 'root@example.org', wachtwoord: 'heel-lang-wachtwoord' });
  assert.doesNotMatch(r2.headers.get('set-cookie'), /Secure/);
  await s.stop();
  const s2 = await start({ COOKIE_SECURE: '1', ADMIN_EMAIL: 'a@b.nl', ADMIN_PASSWORD: 'kort' });
  assert.match(s2.out(), /ongeldig/);
  assert.deepEqual((await client(s2.base)('GET', '/api/setup')).body, { nodig: true });
  const c2 = client(s2.base);
  await c2('POST', '/api/setup', { naam: 'A', email: 'a@b.nl', wachtwoord: 'heel-lang-wachtwoord' });
  assert.match(c2.lastSetCookie, /; Secure/);
  await s2.stop();
});

test('landingspagina: met LANDING=1 staat de site op / en de app op /app/', async () => {
  const L = await start({ LANDING: '1' });
  const get = p => fetch(L.base + p, { redirect: 'manual' });
  assert.match(await (await get('/')).text(), /minder praten, meer besluiten/);
  const r = await get('/app'); assert.equal(r.status, 301); assert.equal(r.headers.get('location'), '/app/');
  assert.match(await (await get('/app/')).text(), /<script src="core.js">/);
  assert.equal((await get('/app/style.css')).status, 200);
  const viaApp = await get('/app/api/ping'); assert.equal(viaApp.status, 200);
  assert.deepEqual(await viaApp.json(), await (await get('/api/ping')).json());
  assert.equal((await get('/site/img/lex-wit.svg')).status, 200);
  assert.equal((await get('/site/..%2fserver.js')).status, 403);
  assert.equal((await get('/site/..%2f..%2fpackage.json')).status, 403);
  // zonder LANDING blijft de app op /
  assert.match(await (await fetch(S.base + '/')).text(), /<script src="core.js">/);
  await L.stop();
});

test('contactformulier: openbaar versturen, alleen beheerders lezen', async () => {
  const s = await start({ ADMIN_EMAIL: 'root@example.org', ADMIN_PASSWORD: 'heel-lang-wachtwoord', LANDING: '1' });
  const anon = client(s.base), adm = client(s.base);
  const ok = { onderwerp: 'Een hackathon organiseren', naam: 'Sam', email: 'Sam@Voorbeeld.nl', organisatie: 'Stichting X', vraag: 'Kunnen we in mei een hackathon draaien?' };
  // validatie per veld
  assert.equal((await anon('POST', '/api/contact', { ...ok, onderwerp: 'Spam' })).body.veld, 'onderwerp');
  assert.equal((await anon('POST', '/api/contact', { ...ok, naam: ' ' })).body.veld, 'naam');
  assert.equal((await anon('POST', '/api/contact', { ...ok, email: 'geen-mail' })).body.veld, 'email');
  assert.equal((await anon('POST', '/api/contact', { ...ok, vraag: 'kort' })).body.veld, 'vraag');
  // zonder eigen header en zonder JSON: geweigerd
  const raw = await fetch(s.base + '/api/contact', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(ok) });
  assert.equal(raw.status, 403);
  // honeypot: lijkt gelukt, wordt niet bewaard
  assert.equal((await anon('POST', '/api/contact', { ...ok, website: 'http://spam' })).status, 200);
  const r = await anon('POST', '/api/contact', ok);
  assert.equal(r.status, 200); assert.equal(r.body.ok, true);
  // niet ingelogd: geen toegang tot de berichten
  assert.equal((await anon('GET', '/api/berichten')).status, 401);
  await adm('POST', '/api/login', { email: 'root@example.org', wachtwoord: 'heel-lang-wachtwoord' });
  let l = await adm('GET', '/api/berichten');
  assert.equal(l.status, 200); assert.equal(l.body.berichten.length, 1); assert.equal(l.body.webhook, false);
  const m = l.body.berichten[0];
  assert.equal(m.email, 'sam@voorbeeld.nl'); assert.equal(m.gelezen, false); assert.equal(m.organisatie, 'Stichting X');
  assert.equal((await adm('GET', '/api/admin/status')).body.ongelezen, 1);
  // een lid mag niet lezen
  const u = await adm('POST', '/api/users', { naam: 'Lid', email: 'lid@example.org', rol: 'lid' });
  const lid = client(s.base);
  await lid('POST', '/api/login', { email: 'lid@example.org', wachtwoord: u.body.wachtwoord });
  assert.equal((await lid('GET', '/api/berichten')).status, 403);
  assert.equal((await lid('DELETE', '/api/berichten/' + m.id)).status, 403);
  // gelezen markeren en verwijderen
  assert.equal((await adm('PATCH', '/api/berichten/' + m.id, { gelezen: true })).body.bericht.gelezen, true);
  assert.equal((await adm('GET', '/api/admin/status')).body.ongelezen, 0);
  assert.equal((await adm('PATCH', '/api/berichten/bestaat-niet', { gelezen: true })).status, 404);
  // bewaard op schijf
  assert.equal(JSON.parse(fs.readFileSync(path.join(s.DATA_DIR, 'berichten.json'), 'utf8')).berichten.length, 1);
  // per afzender maximaal 5 per uur
  for (let i = 0; i < 4; i++) assert.equal((await anon('POST', '/api/contact', ok)).status, 200);
  const te = await anon('POST', '/api/contact', ok);
  assert.equal(te.status, 429);
  assert.equal((await adm('DELETE', '/api/berichten/' + m.id)).status, 200);
  l = await adm('GET', '/api/berichten');
  assert.equal(l.body.berichten.length, 4); assert.ok(!l.body.berichten.some(x => x.id === m.id));
  await s.stop();
});

test('logboek: regels ouder dan AUDIT_DAYS worden bij de start verwijderd', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 's3t-'));
  const oud = new Date(Date.now() - 400 * 864e5).toISOString(), nieuw = new Date(Date.now() - 10 * 864e5).toISOString();
  fs.writeFileSync(path.join(dir, 'audit.log'), [
    JSON.stringify({ tijd: oud, actie: 'inloggen', ip: '1.2.3.4' }),
    JSON.stringify({ tijd: nieuw, actie: 'inloggen', ip: '1.2.3.5' }),
    'geen json',
  ].join('\n') + '\n');
  const s = await start({}, dir);
  const regels = fs.readFileSync(path.join(dir, 'audit.log'), 'utf8').trim().split('\n');
  assert.equal(regels.length, 2);
  assert.ok(regels.some(r => r.includes(nieuw))); assert.ok(!regels.some(r => r.includes(oud)));
  assert.equal(fs.statSync(path.join(dir, 'audit.log')).mode & 0o777, 0o600);
  assert.match(s.out(), /1 regels ouder dan 365 dagen verwijderd/);
  await s.stop();
  const s2 = await start({ AUDIT_DAYS: '5' }, dir);
  assert.equal(fs.readFileSync(path.join(dir, 'audit.log'), 'utf8').trim().split('\n').length, 1);
  await s2.stop();
});
