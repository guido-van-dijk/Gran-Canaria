// S3 Teamkompas: kleine server zonder dependencies.
// Levert de app, bewaart de gegevens in één JSON-bestand, stuurt wijzigingen live door (Server-Sent Events)
// en regelt accounts met een rol per persoon (beheerder, lid, lezer).
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 8080);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const PUBLIC = path.join(__dirname, 'public');
const SITE = path.join(__dirname, 'site');
// LANDING=1: de landingspagina op /, de app op /app/. Zonder LANDING staat de app op / (en ook op /app/).
const LANDING = process.env.LANDING === '1';
const AI_KEY = process.env.ANTHROPIC_API_KEY || '';
const AI_MODEL = process.env.AI_MODEL || 'claude-sonnet-5-5';
const COOKIE_SECURE = process.env.COOKIE_SECURE === '1';
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
// Azure gaat voor zodra endpoint, sleutel en deployment alle drie zijn ingevuld.
const AZ_ENDPOINT = (process.env.AZURE_OPENAI_ENDPOINT || '').trim().replace(/\/+$/, '').replace(/\/openai(\/v1)?$/, '');
const AZ_KEY = (process.env.AZURE_OPENAI_API_KEY || '').trim();
const AZ_DEPLOYMENT = (process.env.AZURE_OPENAI_DEPLOYMENT || '').trim();
const AZ_COUNT = [AZ_ENDPOINT, AZ_KEY, AZ_DEPLOYMENT].filter(Boolean).length;
// Half ingevuld: coach uit, zodat vragen niet ongemerkt naar een andere aanbieder gaan.
const PROVIDER = AZ_COUNT === 3 ? 'azure' : AZ_COUNT === 0 && AI_KEY ? 'anthropic' : '';
const FILE = path.join(DATA_DIR, 'teamkompas.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SESS_FILE = path.join(DATA_DIR, 'sessions.json');
const AUDIT_FILE = path.join(DATA_DIR, 'audit.log');
const MSG_FILE = path.join(DATA_DIR, 'berichten.json');
// Optioneel: stuur elk contactbericht ook als JSON door naar een https-adres (bijvoorbeeld Power Automate of n8n, dat er een e-mail van maakt).
const CONTACT_WEBHOOK = /^https:\/\//.test(process.env.CONTACT_WEBHOOK || '') ? process.env.CONTACT_WEBHOOK : '';
const NAME_RE = /^[A-Za-z0-9_-]{1,80}$/;
const NAME = { test: v => NAME_RE.test(v) && v !== '__proto__' && v !== 'constructor' && v !== 'prototype' };
const MAX_BODY = 1024 * 1024;
const MAX_RESTORE = 10 * 1024 * 1024;
const COOKIE = 's3sessie';
const SESSION_MS = 14 * 24 * 3600 * 1000;
const SLIDE_MS = 3600 * 1000;               // verleng hooguit eens per uur (minder schrijven)
const LOCK_AFTER = 5, LOCK_MS = 15 * 60 * 1000, IP_LOCK_AFTER = 30;
const MIN_PW = 10;
const ROLES = ['beheerder', 'lid', 'lezer'];
const ADMIN_ONLY_COLS = new Set(['instellingen']);

fs.mkdirSync(DATA_DIR, { recursive: true });

/* ---------- accounts: opslag ---------- */
function writeAtomic(file, text) {
  const tmp = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, text, { mode: 0o600 });
  fs.renameSync(tmp, file);
}
let users = [], usersMtime = 0;
function readUsers() {
  try {
    const o = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    users = Array.isArray(o.users) ? o.users : [];
    usersMtime = fs.statSync(USERS_FILE).mtimeMs;
  } catch (e) {
    if (e.code !== 'ENOENT') { console.error('Kan', USERS_FILE, 'niet lezen:', e.message); process.exit(1); }
    users = []; usersMtime = 0;
  }
}
function saveUsers() {
  writeAtomic(USERS_FILE, JSON.stringify({ versie: 1, users }, null, 1));
  try { usersMtime = fs.statSync(USERS_FILE).mtimeMs; } catch (e) { /* niets */ }
}
// Het bestand kan buiten de server om veranderen (node server.js --reset-password): lees dan opnieuw.
function syncUsers() {
  let m = 0; try { m = fs.statSync(USERS_FILE).mtimeMs; } catch (e) { m = 0; }
  if (m === usersMtime) return;
  readUsers();
  fails.clear(); // bijvoorbeeld na --reset-password: geblokkeerde pogingen tellen niet meer
  // Uitgezet of wachtwoord hersteld buiten de server om: sluit live verbindingen die niet meer geldig zijn.
  for (const [res, c] of clients) { const u = byId(c.uid); if (!u || u.actief === false || c.made < (u.sessiesNa || 0)) { clients.delete(res); try { res.end(); } catch (e) { /* al dicht */ } } }
}
const hashPw = (pw, salt) => new Promise((ok, fail) => crypto.scrypt(pw, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => e ? fail(e) : ok(k)));
async function makeHash(pw) { const salt = crypto.randomBytes(16); return { salt: salt.toString('hex'), hash: (await hashPw(pw, salt)).toString('hex') }; }
async function checkPw(user, pw) {
  const salt = user ? Buffer.from(user.salt, 'hex') : crypto.randomBytes(16);
  const k = await hashPw(String(pw || ''), salt);
  if (!user) return false;
  const want = Buffer.from(user.hash, 'hex');
  return want.length === k.length && crypto.timingSafeEqual(want, k);
}
// Eenmalig wachtwoord: 4 groepen van 4 tekens, zonder verwarrende tekens (0/O, 1/l/I).
function oneTimePassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyzACDEFGHJKLMNPQRSTUVWXYZ23456789';
  const groups = [];
  for (let g = 0; g < 4; g++) { let s = ''; for (let i = 0; i < 4; i++) s += abc[crypto.randomInt(abc.length)]; groups.push(s); }
  return groups.join('-');
}
const now = () => Date.now();
const iso = t => new Date(t).toISOString();
const cleanEmail = v => String(v || '').trim().toLowerCase();
const okEmail = e => e.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const cleanName = v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 80);
const okPw = p => typeof p === 'string' && p.length >= MIN_PW && p.length <= 200;
const pub = u => ({ id: u.id, naam: u.naam, email: u.email, rol: u.rol, actief: u.actief !== false, gemaakt: u.gemaakt, laatstIngelogd: u.laatstIngelogd || '', wachtwoordWijzigen: !!u.wachtwoordWijzigen });
const byId = id => users.find(u => u.id === id);
const byEmail = e => users.find(u => u.email === e);
const activeAdmins = () => users.filter(u => u.rol === 'beheerder' && u.actief !== false);

function audit(actie, req, extra) {
  const line = JSON.stringify({ tijd: iso(now()), actie, ip: req ? clientIp(req) : 'cli', ...extra }) + '\n';
  // Synchroon, zodat het opruimen hieronder nooit een regel mist.
  try { fs.appendFileSync(AUDIT_FILE, line, { mode: 0o600 }); } catch (e) { console.error('audit:', e.message); }
}
// Het logboek bewaart regels AUDIT_DAYS dagen (standaard 365, zoals in de verwerkersovereenkomst).
const AUDIT_DAYS = Math.max(1, parseInt(process.env.AUDIT_DAYS, 10) || 365);
function pruneAudit() {
  let text; try { text = fs.readFileSync(AUDIT_FILE, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') console.error('audit opruimen:', e.message); return; }
  const grens = Date.now() - AUDIT_DAYS * 24 * 3600 * 1000;
  const regels = text.split('\n').filter(Boolean);
  const blijft = regels.filter(r => { try { const t = Date.parse(JSON.parse(r).tijd); return !(t < grens); } catch (e) { return true; } });
  if (blijft.length === regels.length) return;
  writeAtomic(AUDIT_FILE, blijft.length ? blijft.join('\n') + '\n' : '');
  console.log(`Logboek: ${regels.length - blijft.length} regels ouder dan ${AUDIT_DAYS} dagen verwijderd.`);
}

/* ---------- opdrachtregel: wachtwoord herstellen ---------- */
if (process.argv[2] === '--reset-password') {
  const email = cleanEmail(process.argv[3]);
  readUsers();
  const u = byEmail(email);
  if (!u) { console.error('Geen account gevonden met dat e-mailadres.'); process.exit(1); }
  const pw = oneTimePassword();
  const salt = crypto.randomBytes(16);
  u.salt = salt.toString('hex');
  u.hash = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString('hex');
  u.wachtwoordWijzigen = true; u.actief = true; u.sessiesNa = now();
  saveUsers();
  fs.appendFileSync(AUDIT_FILE, JSON.stringify({ tijd: iso(now()), actie: 'wachtwoord-hersteld-cli', ip: 'cli', doel: u.email }) + '\n', { mode: 0o600 });
  console.log('Nieuw eenmalig wachtwoord voor ' + u.email + ': ' + pw);
  console.log('Na het inloggen moet ' + u.naam + ' zelf een nieuw wachtwoord kiezen. Het account staat weer aan.');
  process.exit(0);
}

readUsers();
if (process.env.APP_PASSWORD) console.warn('Let op: APP_PASSWORD wordt niet meer gebruikt. De app werkt nu met accounts per persoon (zie README).');
if (AZ_COUNT === 1 || AZ_COUNT === 2) console.error('Azure is half ingesteld, de coach staat uit. Vul AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_API_KEY en AZURE_OPENAI_DEPLOYMENT alle drie in.');
if (AZ_ENDPOINT && !AZ_ENDPOINT.startsWith('https://')) { console.error('AZURE_OPENAI_ENDPOINT moet met https:// beginnen.'); process.exit(1); }
// Eerste beheerder via de omgeving, alleen zolang er nog geen accounts zijn.
if (!users.length && process.env.ADMIN_EMAIL) {
  const email = cleanEmail(process.env.ADMIN_EMAIL), pw = process.env.ADMIN_PASSWORD || '';
  if (!okEmail(email) || !okPw(pw)) { console.error('ADMIN_EMAIL of ADMIN_PASSWORD is ongeldig (wachtwoord minstens ' + MIN_PW + ' tekens). Geen beheerder aangemaakt.'); }
  else {
    const salt = crypto.randomBytes(16);
    users.push({ id: crypto.randomUUID(), naam: cleanName(process.env.ADMIN_NAME) || 'Beheerder', email, rol: 'beheerder', actief: true, salt: salt.toString('hex'), hash: crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString('hex'), gemaakt: iso(now()), laatstIngelogd: '' });
    saveUsers();
    console.log('Eerste beheerder aangemaakt: ' + email);
  }
}

/* ---------- sessies ---------- */
// Alleen een hash van het token staat op schijf; het token zelf zit alleen in de cookie.
const sessions = new Map();
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
try {
  const o = JSON.parse(fs.readFileSync(SESS_FILE, 'utf8'));
  for (const [h, s] of Object.entries(o || {})) if (s && s.exp > now()) sessions.set(h, s);
} catch (e) { /* geen sessies */ }
let sessTimer = null;
function saveSessions() {
  clearTimeout(sessTimer);
  sessTimer = setTimeout(() => { sessTimer = null; writeAtomic(SESS_FILE, JSON.stringify(Object.fromEntries(sessions))); }, 300);
}
setInterval(() => { let n = 0; for (const [h, s] of sessions) if (s.exp <= now()) { sessions.delete(h); n++; } if (n) saveSessions(); }, 3600 * 1000).unref();

function clientIp(req) {
  if (TRUST_PROXY) { const f = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim(); if (f) return f; }
  return req.socket.remoteAddress || '';
}
const isSecure = req => COOKIE_SECURE || (TRUST_PROXY && String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https');
const cookieStr = (req, val, age) => `${COOKIE}=${val}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${isSecure(req) ? '; Secure' : ''}`;
function readCookie(req) {
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('='); if (i < 0) continue;
    if (part.slice(0, i).trim() === COOKIE) return part.slice(i + 1).trim();
  }
  return '';
}
function newSession(req, res, user) {
  const token = crypto.randomBytes(32).toString('base64url');
  const t = now();
  sessions.set(sha(token), { uid: user.id, exp: t + SESSION_MS, made: t });
  saveSessions();
  res.setHeader('Set-Cookie', cookieStr(req, token, SESSION_MS / 1000));
}
// Geeft {user, sid} of null. Verlengt de sessie (sliding) en ververst dan de cookie.
function getSession(req, res) {
  const token = readCookie(req);
  if (!token || token.length > 100) return null;
  const sid = sha(token), s = sessions.get(sid);
  if (!s) return null;
  const t = now();
  const user = byId(s.uid);
  if (s.exp <= t || !user || user.actief === false || s.made < (user.sessiesNa || 0)) { sessions.delete(sid); saveSessions(); return null; }
  if (s.exp - t < SESSION_MS - SLIDE_MS) { s.exp = t + SESSION_MS; saveSessions(); res.setHeader('Set-Cookie', cookieStr(req, token, SESSION_MS / 1000)); }
  return { user, sid, made: s.made };
}
function endSessions(pred) {
  let n = 0;
  for (const [h, s] of sessions) if (pred(h, s)) { sessions.delete(h); n++; }
  if (n) saveSessions();
  for (const [res, c] of clients) if (pred(c.sid, { uid: c.uid })) { clients.delete(res); try { res.end(); } catch (e) { /* al dicht */ } }
}

/* ---------- inlogpogingen beperken ---------- */
const fails = new Map();
function lockedFor(key) { const f = fails.get(key); return f && f.until > now() ? f.until : 0; }
function failAttempt(key, max) {
  const t = now(); let f = fails.get(key);
  if (!f || f.first < t - LOCK_MS) f = { n: 0, first: t, until: 0 };
  f.n++; if (f.n >= max) f.until = t + LOCK_MS;
  fails.set(key, f);
}
setInterval(() => { const t = now(); for (const [k, f] of fails) if (f.until < t && f.first < t - LOCK_MS) fails.delete(k); }, 10 * 60 * 1000).unref();


/* ---------- contactberichten van de landingspagina ---------- */
const ONDERWERPEN = ['Informatie aanvragen', 'Een demo of eerste gesprek', 'Een hackathon organiseren', 'Iets anders'];
const MSG_MAX = 1000, MSG_PER_IP = 5, MSG_PER_HOUR = 40, HOUR = 60 * 60 * 1000;
let berichten = [];
try { const o = JSON.parse(fs.readFileSync(MSG_FILE, 'utf8')); berichten = Array.isArray(o.berichten) ? o.berichten : []; } catch (e) { if (e.code !== 'ENOENT') console.error('Kan', MSG_FILE, 'niet lezen:', e.message); }
const saveMsgs = () => writeAtomic(MSG_FILE, JSON.stringify({ versie: 1, berichten }, null, 1));
const msgHits = new Map(); let msgAll = [];
function msgAllowed(ip) {
  const t = now(); msgAll = msgAll.filter(x => x > t - HOUR);
  const mine = (msgHits.get(ip) || []).filter(x => x > t - HOUR);
  if (mine.length >= MSG_PER_IP || msgAll.length >= MSG_PER_HOUR) { msgHits.set(ip, mine); return false; }
  mine.push(t); msgHits.set(ip, mine); msgAll.push(t); return true;
}
setInterval(() => { const t = now(); for (const [k, v] of msgHits) if (!v.some(x => x > t - HOUR)) msgHits.delete(k); }, 10 * 60 * 1000).unref();
const cleanText = (v, max) => String(v || '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, max);
function forwardMsg(m) {
  if (!CONTACT_WEBHOOK) return;
  const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 8000);
  fetch(CONTACT_WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bron: 'S3 Teamkompas', ...m }), signal: ac.signal })
    .then(r => { if (!r.ok) console.error('contact-webhook antwoordt', r.status); }).catch(e => console.error('contact-webhook:', e.message)).finally(() => clearTimeout(tm));
}
async function contact(req, res) {
  const b = await readBody(req, 16 * 1024);
  if (!isObj(b)) return send(res, 400, { error: 'Ongeldig bericht.' });
  // Honeypot: een veld dat mensen niet zien. Is het ingevuld, dan doen we alsof het gelukt is.
  if (b.website) return send(res, 200, { ok: true });
  const m = {
    onderwerp: ONDERWERPEN.includes(b.onderwerp) ? b.onderwerp : '',
    naam: cleanName(b.naam), email: cleanEmail(b.email), organisatie: cleanText(b.organisatie, 150), vraag: cleanText(b.vraag, 4000),
  };
  if (!m.onderwerp) return send(res, 400, { error: 'Kies waar je bericht over gaat.', veld: 'onderwerp' });
  if (!m.naam) return send(res, 400, { error: 'Vul je naam in.', veld: 'naam' });
  if (!okEmail(m.email)) return send(res, 400, { error: 'Vul een geldig e-mailadres in.', veld: 'email' });
  if (m.vraag.length < 10) return send(res, 400, { error: 'Schrijf in een paar zinnen wat je wilt weten.', veld: 'vraag' });
  if (!msgAllowed(clientIp(req))) return send(res, 429, { error: 'Er zijn net veel berichten verstuurd. Probeer het over een uur opnieuw.' });
  const bericht = { id: crypto.randomUUID(), tijd: iso(now()), ...m, gelezen: false };
  berichten.unshift(bericht); if (berichten.length > MSG_MAX) berichten.length = MSG_MAX;
  saveMsgs();
  audit('contactbericht', req, { onderwerp: m.onderwerp });
  forwardMsg(bericht);
  return send(res, 200, { ok: true });
}

/* ---------- app-gegevens ---------- */
let store = {};
try { store = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') { console.error('Kan', FILE, 'niet lezen:', e.message); process.exit(1); } }

let saveTimer = null;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveTimer = null; writeAtomic(FILE, JSON.stringify(store)); }, 200);
}
function flushSync() {
  if (saveTimer) { clearTimeout(saveTimer); writeAtomic(FILE, JSON.stringify(store)); }
  if (sessTimer) { clearTimeout(sessTimer); writeAtomic(SESS_FILE, JSON.stringify(Object.fromEntries(sessions))); }
}
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { flushSync(); process.exit(0); });

const clients = new Map(); // res -> {uid, sid}
function broadcast(msg) {
  const line = 'data: ' + JSON.stringify(msg) + '\n\n';
  for (const res of clients.keys()) res.write(line);
}
setInterval(() => { for (const res of clients.keys()) res.write(': ping\n\n'); }, 25000).unref();

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8', '.mp4': 'video/mp4', '.vtt': 'text/vtt; charset=utf-8' };
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'SAMEORIGIN' };

function send(res, code, body, type = 'application/json') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', ...SEC });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
// Video in delen: Safari speelt alleen af als de server 'Range' ondersteunt.
function sendVideo(req, res, file) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Niet gevonden', 'text/plain');
    const head = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache', ...SEC };
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    let start = 0, end = st.size - 1, code = 200;
    if (m && (m[1] || m[2])) {
      if (m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(end, Number(m[2])); } else start = Math.max(0, st.size - Number(m[2]));
      if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}`, ...SEC }); return res.end(); }
      code = 206; head['Content-Range'] = `bytes ${start}-${end}/${st.size}`;
    }
    head['Content-Length'] = end - start + 1;
    res.writeHead(code, head);
    if (req.method === 'HEAD') return res.end();
    const s = fs.createReadStream(file, { start, end });
    s.on('error', () => res.destroy()); res.on('close', () => s.destroy()); s.pipe(res);
  });
}
function readBody(req, max = MAX_BODY) {
  return new Promise((resolve, reject) => {
    let size = 0; const parts = [];
    req.on('data', c => { size += c.length; if (size > max) { reject(Object.assign(new Error('te groot'), { status: 413 })); req.destroy(); } else parts.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(parts).toString() || 'null')); } catch (e) { reject(Object.assign(new Error('geen geldige JSON'), { status: 400 })); } });
    req.on('error', reject);
  });
}
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const err = (status, message, code) => Object.assign(new Error(message), { status, code });

// Een hergebruikte verbinding kan intussen gesloten zijn ('fetch failed'): probeer het dan één keer opnieuw.
async function aiFetch(url, opts) {
  const go = () => fetch(url, { ...opts, signal: AbortSignal.timeout(60000) });
  try { return await go(); } catch (e) {
    if (e.name === 'TimeoutError') throw Object.assign(new Error('coach reageert niet op tijd'), { status: 504 });
    console.error('coach: opnieuw proberen na', (e.cause && e.cause.code) || e.message);
    return go();
  }
}

async function coachAzure(prompt) {
  // Redeneertokens tellen mee in max_completion_tokens, vandaar de ruime grens.
  const r = await aiFetch(AZ_ENDPOINT + '/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'api-key': AZ_KEY },
    body: JSON.stringify({ model: AZ_DEPLOYMENT, max_completion_tokens: 4096, reasoning_effort: 'low', messages: [{ role: 'user', content: prompt }] }),
  });
  if (r.status === 429) throw Object.assign(new Error('rate limited'), { status: 429 });
  if (!r.ok) throw Object.assign(new Error('coach ' + r.status + ': ' + (await r.text()).slice(0, 200)), { status: 502 });
  const c = ((await r.json()).choices || [])[0] || {};
  const text = c.message && c.message.content;
  if (!text || c.finish_reason === 'length') throw Object.assign(new Error('coach gaf geen volledig antwoord (' + (c.finish_reason || 'leeg') + ')'), { status: 502 });
  return text;
}

async function coachAnthropic(prompt) {
  const r = await aiFetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': AI_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: AI_MODEL, max_tokens: 1024, messages: [{ role: 'user', content: prompt }] }),
  });
  if (r.status === 429) throw Object.assign(new Error('rate limited'), { status: 429 });
  if (!r.ok) throw Object.assign(new Error('coach ' + r.status + ': ' + (await r.text()).slice(0, 200)), { status: 502 });
  const j = await r.json();
  return (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
}

const coach = PROVIDER === 'azure' ? coachAzure : coachAnthropic;

/* ---------- API ---------- */
const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const RANK = { lezer: 0, lid: 1, beheerder: 2 };

// Bescherming tegen verzoeken vanaf andere websites (CSRF): eigen header of JSON, en geen vreemde Origin.
function csrfOk(req) {
  const xr = req.headers['x-requested-with'] === 's3';
  const json = /^application\/json\b/i.test(String(req.headers['content-type'] || ''));
  if (!xr && !json) return false;
  if (req.headers['sec-fetch-site'] === 'cross-site') return false;
  const origin = req.headers.origin;
  if (origin && origin !== 'null') { try { if (new URL(origin).host !== req.headers.host) return false; } catch (e) { return false; } }
  else if (origin === 'null') return false;
  return true;
}
function need(who, rol) { if (RANK[who.user.rol] < RANK[rol]) throw err(403, 'Daar heb je geen rechten voor.'); }

async function login(req, res) {
  const b = await readBody(req);
  const email = cleanEmail(b && b.email), pw = b && b.wachtwoord;
  const ip = clientIp(req), key = ip + '|' + email;
  if (lockedFor(key) || lockedFor(ip)) { audit('inloggen-geblokkeerd', req, { doel: email }); return send(res, 429, { error: 'Te veel mislukte pogingen. Probeer het over een kwartier opnieuw.' }); }
  const u = email ? byEmail(email) : null;
  const ok = await checkPw(u, typeof pw === 'string' ? pw.slice(0, 200) : '');
  if (!ok || !u || u.actief === false) {
    failAttempt(key, LOCK_AFTER); failAttempt(ip, IP_LOCK_AFTER);
    audit('inloggen-mislukt', req, { doel: email });
    return send(res, 401, { error: 'E-mailadres of wachtwoord klopt niet.' });
  }
  fails.delete(key);
  u.laatstIngelogd = iso(now()); saveUsers();
  newSession(req, res, u);
  audit('inloggen', req, { wie: u.email });
  return send(res, 200, { user: pub(u) });
}

async function handleApi(req, res, p) {
  syncUsers();
  const route = req.method + ' ' + p;
  if (MUTATING.has(req.method) && !csrfOk(req)) return send(res, 403, { error: 'Verzoek geweigerd.' });

  if (route === 'GET /api/ping') return send(res, 200, { db: true, ai: !!PROVIDER, accounts: true });
  if (route === 'GET /api/setup') return send(res, 200, { nodig: users.length === 0 });
  if (route === 'POST /api/setup') {
    if (users.length) return send(res, 403, { error: 'Er is al een beheerder. Log in.' });
    const b = await readBody(req);
    const naam = cleanName(b && b.naam), email = cleanEmail(b && b.email), pw = b && b.wachtwoord;
    if (!naam) return send(res, 400, { error: 'Vul je naam in.' });
    if (!okEmail(email)) return send(res, 400, { error: 'Vul een geldig e-mailadres in.' });
    if (!okPw(pw)) return send(res, 400, { error: `Kies een wachtwoord van minstens ${MIN_PW} tekens.` });
    const h = await makeHash(pw);
    syncUsers();
    if (users.length) return send(res, 403, { error: 'Er is al een beheerder. Log in.' });
    const u = { id: crypto.randomUUID(), naam, email, rol: 'beheerder', actief: true, ...h, gemaakt: iso(now()), laatstIngelogd: iso(now()) };
    users.push(u); saveUsers();
    newSession(req, res, u);
    audit('eerste-beheerder', req, { wie: email });
    return send(res, 200, { user: pub(u) });
  }
  if (route === 'POST /api/login') return login(req, res);
  if (route === 'POST /api/contact') return contact(req, res);
  if (route === 'POST /api/logout') {
    const token = readCookie(req);
    if (token) { const sid = sha(token), s = sessions.get(sid); if (s) { const u = byId(s.uid); endSessions(h => h === sid); audit('uitloggen', req, { wie: u ? u.email : '' }); } }
    res.setHeader('Set-Cookie', cookieStr(req, '', 0));
    return send(res, 200, { ok: true });
  }

  const who = getSession(req, res);
  // Openbaar: vertelt de app of iemand is ingelogd, zonder foutmelding in de console als dat niet zo is.
  if (route === 'GET /api/session') return send(res, 200, { user: who ? pub(who.user) : null, setup: users.length === 0 });
  if (!who) return send(res, 401, { error: 'Log opnieuw in.', setup: users.length === 0 });
  const me = who.user;

  if (p === '/api/me') {
    if (req.method === 'GET') return send(res, 200, { user: pub(me), coach: !!PROVIDER });
    if (req.method === 'PATCH') {
      const b = await readBody(req);
      if (!isObj(b)) return send(res, 400, { error: 'verwacht een object' });
      if (b.naam !== undefined) { const n = cleanName(b.naam); if (!n) return send(res, 400, { error: 'Vul je naam in.' }); me.naam = n; }
      if (b.wachtwoord !== undefined) {
        if (!okPw(b.wachtwoord)) return send(res, 400, { error: `Kies een wachtwoord van minstens ${MIN_PW} tekens.` });
        const key = clientIp(req) + '|' + me.email;
        if (lockedFor(key)) return send(res, 429, { error: 'Te veel mislukte pogingen. Probeer het over een kwartier opnieuw.' });
        if (!(await checkPw(me, b.huidig))) { failAttempt(key, LOCK_AFTER); return send(res, 400, { error: 'Je huidige wachtwoord klopt niet.' }); }
        if (b.wachtwoord === b.huidig) return send(res, 400, { error: 'Kies een ander wachtwoord dan je huidige.' });
        Object.assign(me, await makeHash(b.wachtwoord));
        me.wachtwoordWijzigen = false;
        // Andere sessies van deze persoon vervallen; deze sessie loopt door met een nieuw token.
        me.sessiesNa = now(); endSessions((h, s) => s.uid === me.id);
        newSession(req, res, me);
        audit('wachtwoord-gewijzigd', req, { wie: me.email });
      }
      saveUsers();
      return send(res, 200, { user: pub(me) });
    }
    return send(res, 405, { error: 'methode niet toegestaan' });
  }
  // Met een eenmalig wachtwoord eerst zelf een nieuw wachtwoord kiezen.
  if (me.wachtwoordWijzigen) return send(res, 403, { error: 'Kies eerst een nieuw wachtwoord.', code: 'wachtwoord' });

  if (p === '/api/events' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', ...SEC });
    res.write('retry: 3000\n\n');
    clients.set(res, { uid: me.id, sid: who.sid, made: who.made }); req.on('close', () => clients.delete(res));
    return;
  }
  let m;
  if ((m = p.match(/^\/api\/col\/([^/]+)$/)) && req.method === 'GET') {
    if (!NAME.test(m[1])) return send(res, 400, { error: 'ongeldige naam' });
    return send(res, 200, store[m[1]] || {});
  }
  if ((m = p.match(/^\/api\/doc\/([^/]+)\/([^/]+)$/))) {
    const [, col, id] = m;
    if (!NAME.test(col) || !NAME.test(id)) return send(res, 400, { error: 'ongeldige naam' });
    if (req.method !== 'PUT' && req.method !== 'DELETE') return send(res, 405, { error: 'methode niet toegestaan' });
    need(who, ADMIN_ONLY_COLS.has(col) ? 'beheerder' : 'lid');
    if (req.method === 'PUT') {
      const data = await readBody(req);
      if (!isObj(data)) return send(res, 400, { error: 'verwacht een object' });
      (store[col] = store[col] || {})[id] = data; persist(); broadcast({ col, id, data });
      return send(res, 200, { ok: true });
    }
    if (store[col]) delete store[col][id];
    persist(); broadcast({ col, id, data: null });
    return send(res, 200, { ok: true });
  }
  if (route === 'POST /api/ai') {
    need(who, 'lid');
    if (!PROVIDER) return send(res, 501, { error: 'coach staat uit' });
    const body = await readBody(req);
    if (!body || typeof body.prompt !== 'string' || body.prompt.length > 20000) return send(res, 400, { error: 'ongeldige vraag' });
    return send(res, 200, { text: await coach(body.prompt) });
  }

  /* ---------- alleen beheerders ---------- */
  if (route === 'GET /api/backup') {
    need(who, 'beheerder');
    audit('backup-gedownload', req, { wie: me.email });
    res.setHeader('Content-Disposition', 'attachment; filename="teamkompas-server-backup.json"');
    return send(res, 200, store);
  }
  if (route === 'POST /api/restore') {
    need(who, 'beheerder');
    const b = await readBody(req, MAX_RESTORE);
    if (!isObj(b) || !isObj(b.collecties)) return send(res, 400, { error: 'verwacht {collecties}' });
    let n = 0;
    for (const [col, docs] of Object.entries(b.collecties)) {
      if (!NAME.test(col) || !isObj(docs)) continue;
      for (const [id, doc] of Object.entries(docs)) {
        if (!NAME.test(id) || !isObj(doc)) continue;
        (store[col] = store[col] || {})[id] = doc; broadcast({ col, id, data: doc }); n++;
      }
    }
    persist();
    audit('teruggezet', req, { wie: me.email, documenten: n });
    return send(res, 200, { ok: true, documenten: n });
  }
  if (route === 'POST /api/wipe') {
    need(who, 'beheerder');
    const b = await readBody(req);
    if (!b || b.bevestig !== 'alles wissen') return send(res, 400, { error: 'bevestiging ontbreekt' });
    // Bewaar eerst een kopie naast de gegevens, voor het geval dat.
    const copy = path.join(DATA_DIR, 'teamkompas-voor-wissen-' + iso(now()).replace(/[:.]/g, '-') + '.json');
    writeAtomic(copy, JSON.stringify(store));
    const old = store; store = {}; persist();
    let n = 0;
    for (const [col, docs] of Object.entries(old)) for (const id of Object.keys(docs || {})) { broadcast({ col, id, data: null }); n++; }
    audit('alles-gewist', req, { wie: me.email, documenten: n, kopie: path.basename(copy) });
    return send(res, 200, { ok: true, documenten: n, kopie: path.basename(copy) });
  }
  if (p === '/api/berichten' || p.startsWith('/api/berichten/')) {
    need(who, 'beheerder');
    if (route === 'GET /api/berichten') return send(res, 200, { berichten, webhook: !!CONTACT_WEBHOOK });
    const id = p.slice('/api/berichten/'.length);
    const i = berichten.findIndex(m => m.id === id);
    if (i < 0) return send(res, 404, { error: 'Bericht niet gevonden.' });
    if (req.method === 'PATCH') { const b = await readBody(req); berichten[i].gelezen = !!(b && b.gelezen); saveMsgs(); return send(res, 200, { bericht: berichten[i] }); }
    if (req.method === 'DELETE') { berichten.splice(i, 1); saveMsgs(); audit('contactbericht-verwijderd', req, { wie: me.email }); return send(res, 200, { ok: true }); }
    return send(res, 405, { error: 'methode niet toegestaan' });
  }
  if (route === 'GET /api/admin/status') {
    need(who, 'beheerder');
    return send(res, 200, {
      coach: { aanbieder: PROVIDER || 'uit', model: PROVIDER === 'anthropic' ? AI_MODEL : PROVIDER === 'azure' ? AZ_DEPLOYMENT : '',
        azure: { endpoint: !!AZ_ENDPOINT, sleutel: !!AZ_KEY, deployment: !!AZ_DEPLOYMENT }, anthropic: !!AI_KEY },
      gebruikers: users.length, verbonden: clients.size, ongelezen: berichten.filter(m => !m.gelezen).length,
    });
  }
  if (p === '/api/users' || p.startsWith('/api/users/')) {
    need(who, 'beheerder');
    if (route === 'GET /api/users') return send(res, 200, { users: users.map(pub) });
    if (route === 'POST /api/users') {
      const b = await readBody(req);
      const naam = cleanName(b && b.naam), email = cleanEmail(b && b.email), rol = b && b.rol;
      if (!naam) return send(res, 400, { error: 'Vul een naam in.' });
      if (!okEmail(email)) return send(res, 400, { error: 'Vul een geldig e-mailadres in.' });
      if (!ROLES.includes(rol)) return send(res, 400, { error: 'Kies een rol.' });
      if (byEmail(email)) return send(res, 409, { error: 'Er is al een account met dit e-mailadres.' });
      const pw = oneTimePassword();
      const u = { id: crypto.randomUUID(), naam, email, rol, actief: true, ...(await makeHash(pw)), wachtwoordWijzigen: true, gemaakt: iso(now()), laatstIngelogd: '' };
      if (byEmail(email)) return send(res, 409, { error: 'Er is al een account met dit e-mailadres.' });
      users.push(u); saveUsers();
      audit('gebruiker-toegevoegd', req, { wie: me.email, doel: email, rol });
      return send(res, 200, { user: pub(u), wachtwoord: pw });
    }
    const id = decodeURIComponent(p.slice('/api/users/'.length));
    const u = byId(id);
    if (!u) return send(res, 404, { error: 'Onbekend account.' });
    if (req.method === 'PATCH') {
      const b = await readBody(req);
      if (!isObj(b)) return send(res, 400, { error: 'verwacht een object' });
      const self = u.id === me.id;
      const wasAdmin = u.rol === 'beheerder' && u.actief !== false;
      const rol = b.rol !== undefined ? b.rol : u.rol;
      const actief = b.actief !== undefined ? b.actief === true : u.actief !== false;
      if (!ROLES.includes(rol)) return send(res, 400, { error: 'Kies een rol.' });
      if (self && (rol !== u.rol || !actief)) return send(res, 400, { error: 'Je kunt je eigen rol niet wijzigen en jezelf niet uitzetten.' });
      if (wasAdmin && (rol !== 'beheerder' || !actief) && activeAdmins().length <= 1) return send(res, 400, { error: 'Er moet minstens één actieve beheerder blijven.' });
      const changes = {};
      if (b.naam !== undefined) { const n = cleanName(b.naam); if (!n) return send(res, 400, { error: 'Vul een naam in.' }); u.naam = n; changes.naam = n; }
      if (rol !== u.rol) { u.rol = rol; changes.rol = rol; }
      if (actief !== (u.actief !== false)) { u.actief = actief; changes.actief = actief; if (!actief) { u.sessiesNa = now(); endSessions((h, s) => s.uid === u.id); } }
      let pw;
      if (b.resetWachtwoord === true) {
        if (self) return send(res, 400, { error: 'Wijzig je eigen wachtwoord via Mijn account.' });
        pw = oneTimePassword(); Object.assign(u, await makeHash(pw)); u.wachtwoordWijzigen = true;
        for (const k of fails.keys()) if (k.endsWith('|' + u.email)) fails.delete(k);
        u.sessiesNa = now(); endSessions((h, s) => s.uid === u.id); changes.wachtwoord = 'hersteld';
      }
      saveUsers();
      audit('gebruiker-gewijzigd', req, { wie: me.email, doel: u.email, ...changes });
      return send(res, 200, pw ? { user: pub(u), wachtwoord: pw } : { user: pub(u) });
    }
    if (req.method === 'DELETE') {
      if (u.id === me.id) return send(res, 400, { error: 'Je kunt je eigen account niet verwijderen.' });
      if (u.rol === 'beheerder' && u.actief !== false && activeAdmins().length <= 1) return send(res, 400, { error: 'Er moet minstens één actieve beheerder blijven.' });
      users = users.filter(x => x.id !== u.id); saveUsers();
      endSessions((h, s) => s.uid === u.id);
      audit('gebruiker-verwijderd', req, { wie: me.email, doel: u.email });
      return send(res, 200, { ok: true });
    }
    return send(res, 405, { error: 'methode niet toegestaan' });
  }
  return send(res, 404, { error: 'onbekend' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    let p = decodeURIComponent(url.pathname);
    if (p === '/app') { res.writeHead(301, { Location: '/app/' + url.search, ...SEC }); return res.end(); }
    // De app werkt ook onder /app/: haar adressen (ook api/) zijn relatief.
    if (p.startsWith('/app/')) p = p.slice(4);
    if (p.startsWith('/api/')) return await handleApi(req, res, p);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Niet toegestaan', 'text/plain');
    // Statische bestanden bevatten geen gegevens en zijn zonder inloggen te laden.
    if (p.includes('\0')) return send(res, 400, 'Ongeldig', 'text/plain');
    const isSite = p.startsWith('/site/') || (LANDING && p === '/' && !url.pathname.startsWith('/app/'));
    const ROOT = isSite ? SITE : PUBLIC;
    const rel = isSite ? (p === '/' ? 'index.html' : p.slice(5)) : (p === '/' ? 'index.html' : p);
    const file = path.normalize(path.join(ROOT, rel.endsWith('/') ? rel + 'index.html' : rel));
    if (!file.startsWith(ROOT + path.sep)) return send(res, 403, 'Verboden', 'text/plain');
    if (path.extname(file) === '.mp4') return sendVideo(req, res, file);
    fs.readFile(file, (e, buf) => {
      if (e) return send(res, 404, 'Niet gevonden', 'text/plain');
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', ...SEC });
      res.end(req.method === 'HEAD' ? undefined : buf);
    });
  } catch (e) {
    if (!e.status) console.error(e);
    if (res.headersSent) { try { res.end(); } catch (x) { /* niets */ } return; }
    send(res, e.status || (e instanceof URIError ? 400 : 500), { error: e.status ? e.message : e instanceof URIError ? 'ongeldig adres' : 'serverfout', ...(e.code ? { code: e.code } : {}) });
  }
});
pruneAudit();
setInterval(pruneAudit, 24 * 3600 * 1000).unref();

server.listen(PORT, () => console.log(`S3 Teamkompas draait op http://localhost:${PORT} (gegevens in ${DATA_DIR}${users.length ? ', ' + users.length + ' account(s)' : ', nog geen accounts: open de app om de eerste beheerder te maken'}${PROVIDER ? ', coach via ' + PROVIDER : ''})`));
