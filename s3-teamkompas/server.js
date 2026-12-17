// S3 Teamkompas: kleine server zonder dependencies.
// Levert de app, bewaart de gegevens in één JSON-bestand en stuurt wijzigingen live door (Server-Sent Events).
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 8080);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const PUBLIC = path.join(__dirname, 'public');
const PASSWORD = process.env.APP_PASSWORD || '';
const AI_KEY = process.env.ANTHROPIC_API_KEY || '';
const AI_MODEL = process.env.AI_MODEL || 'claude-sonnet-5-5';
// Azure gaat voor zodra endpoint, sleutel en deployment alle drie zijn ingevuld.
const AZ_ENDPOINT = (process.env.AZURE_OPENAI_ENDPOINT || '').trim().replace(/\/+$/, '').replace(/\/openai(\/v1)?$/, '');
const AZ_KEY = (process.env.AZURE_OPENAI_API_KEY || '').trim();
const AZ_DEPLOYMENT = (process.env.AZURE_OPENAI_DEPLOYMENT || '').trim();
const AZ_COUNT = [AZ_ENDPOINT, AZ_KEY, AZ_DEPLOYMENT].filter(Boolean).length;
// Half ingevuld: coach uit, zodat vragen niet ongemerkt naar een andere aanbieder gaan.
const PROVIDER = AZ_COUNT === 3 ? 'azure' : AZ_COUNT === 0 && AI_KEY ? 'anthropic' : '';
if (AZ_COUNT === 1 || AZ_COUNT === 2) console.error('Azure is half ingesteld, de coach staat uit. Vul AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_API_KEY en AZURE_OPENAI_DEPLOYMENT alle drie in.');
if (AZ_ENDPOINT && !AZ_ENDPOINT.startsWith('https://')) { console.error('AZURE_OPENAI_ENDPOINT moet met https:// beginnen.'); process.exit(1); }
const FILE = path.join(DATA_DIR, 'teamkompas.json');
const NAME = /^[A-Za-z0-9_-]{1,80}$/;
const MAX_BODY = 1024 * 1024;

fs.mkdirSync(DATA_DIR, { recursive: true });
let store = {};
try { store = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') { console.error('Kan', FILE, 'niet lezen:', e.message); process.exit(1); } }

let saveTimer = null;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(store));
    fs.renameSync(tmp, FILE);
  }, 200);
}
function flushSync() { if (saveTimer) { clearTimeout(saveTimer); fs.writeFileSync(FILE, JSON.stringify(store)); } }
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { flushSync(); process.exit(0); });

const clients = new Set();
function broadcast(msg) {
  const line = 'data: ' + JSON.stringify(msg) + '\n\n';
  for (const res of clients) res.write(line);
}
setInterval(() => { for (const res of clients) res.write(': ping\n\n'); }, 25000).unref();

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };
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
function authorized(req) {
  if (!PASSWORD) return true;
  const h = req.headers.authorization || '';
  if (!h.startsWith('Basic ')) return false;
  const pass = Buffer.from(h.slice(6), 'base64').toString().split(':').slice(1).join(':');
  const a = Buffer.from(pass), b = Buffer.from(PASSWORD);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const parts = [];
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { reject(Object.assign(new Error('te groot'), { status: 413 })); req.destroy(); } else parts.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(parts).toString() || 'null')); } catch (e) { reject(Object.assign(new Error('geen geldige JSON'), { status: 400 })); } });
    req.on('error', reject);
  });
}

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

const server = http.createServer(async (req, res) => {
  if (req.url === '/api/ping' && req.method === 'GET' && !req.headers.authorization && PASSWORD) return send(res, 200, { ok: true });
  if (!authorized(req)) { res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="S3 Teamkompas", charset="UTF-8"', ...SEC }); return res.end('Inloggen vereist'); }
  const url = new URL(req.url, 'http://x');
  const p = decodeURIComponent(url.pathname);
  try {
    if (p === '/api/ping') return send(res, 200, { db: true, ai: !!PROVIDER });
    if (p === '/api/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', ...SEC });
      res.write('retry: 3000\n\n');
      clients.add(res); req.on('close', () => clients.delete(res));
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
      if (req.method === 'PUT') {
        const data = await readBody(req);
        if (!data || typeof data !== 'object' || Array.isArray(data)) return send(res, 400, { error: 'verwacht een object' });
        (store[col] = store[col] || {})[id] = data; persist(); broadcast({ col, id, data });
        return send(res, 200, { ok: true });
      }
      if (req.method === 'DELETE') {
        if (store[col]) delete store[col][id];
        persist(); broadcast({ col, id, data: null });
        return send(res, 200, { ok: true });
      }
      return send(res, 405, { error: 'methode niet toegestaan' });
    }
    if (p === '/api/ai' && req.method === 'POST') {
      if (!PROVIDER) return send(res, 501, { error: 'coach staat uit' });
      const body = await readBody(req);
      if (!body || typeof body.prompt !== 'string' || body.prompt.length > 20000) return send(res, 400, { error: 'ongeldige vraag' });
      return send(res, 200, { text: await coach(body.prompt) });
    }
    if (p === '/api/backup' && req.method === 'GET') {
      res.setHeader('Content-Disposition', 'attachment; filename="teamkompas-server-backup.json"');
      return send(res, 200, store);
    }
    if (p.startsWith('/api/')) return send(res, 404, { error: 'onbekend' });
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Niet toegestaan', 'text/plain');
    const file = path.normalize(path.join(PUBLIC, p === '/' ? 'index.html' : p));
    if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, 'Verboden', 'text/plain');
    if (path.extname(file) === '.mp4') return sendVideo(req, res, file);
    fs.readFile(file, (err, buf) => {
      if (err) return send(res, 404, 'Niet gevonden', 'text/plain');
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', ...SEC });
      res.end(req.method === 'HEAD' ? undefined : buf);
    });
  } catch (e) {
    console.error(e.message);
    send(res, e.status || 500, { error: e.status ? e.message : 'serverfout' });
  }
});
server.listen(PORT, () => console.log(`S3 Teamkompas draait op http://localhost:${PORT} (gegevens in ${FILE}${PASSWORD ? ', met wachtwoord' : ''}${PROVIDER ? ', coach via ' + PROVIDER : ''})`));
