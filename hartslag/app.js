import { FS, frameStats, fingerOn, analyse, qualityLabel } from './ppg.js';

const DUUR = 30;          // seconden meten
const INSTEL = 2000;      // ms na het neerleggen van de vinger: belichting stabiliseert
const OPSLAG = 'hartslag.metingen';
const CTX_LABEL = { rust: 'Rust', voor: 'Voor training', na: 'Na training', herstel: 'Herstel 2 min', anders: 'Anders' };

const $ = s => document.querySelector(s);
const video = $('#video');
const werk = document.createElement('canvas');
werk.width = werk.height = 32;
const wctx = werk.getContext('2d', { willReadFrequently: true });

let stream = null, wakeLock = null, actief = false;
let times = [], reds = [], greens = [];
let vingerSinds = null, missers = 0, laatsteLive = 0, laatsteSlag = 0;
let uitslag = null;

function toon(id) {
  for (const s of ['start', 'meet', 'klaar']) $('#' + s).classList.toggle('verborgen', s !== id);
  $('#geschiedenis').classList.toggle('verborgen', id === 'meet');
}
const status = t => { $('#status').textContent = t; };

async function start() {
  $('#fout').textContent = '';
  const facing = document.querySelector('input[name=cam]:checked').value;
  if (!navigator.mediaDevices?.getUserMedia) {
    $('#fout').textContent = 'Deze browser geeft geen toegang tot de camera. Open de app via https of localhost.';
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: facing, width: { ideal: 320 }, height: { ideal: 240 }, frameRate: { ideal: 30 } },
    });
  } catch (e) {
    $('#fout').textContent = 'Geen toegang tot de camera: ' + (e.message || e.name);
    return;
  }
  const track = stream.getVideoTracks()[0];
  if (facing === 'environment') {
    try { await track.applyConstraints({ advanced: [{ torch: true }] }); } catch { /* geen flitser */ }
  }
  document.body.classList.toggle('lamp', facing === 'user');
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* optioneel */ }
  video.srcObject = stream;
  await video.play();
  toon('meet');
  reset();
  actief = true;
  volgende();
}

function stop() {
  actief = false;
  stream?.getTracks().forEach(t => t.stop());
  stream = null;
  wakeLock?.release?.();
  wakeLock = null;
  document.body.classList.remove('lamp');
}

function reset() {
  times = []; reds = []; greens = [];
  vingerSinds = null; missers = 0;
  $('#liveBpm').textContent = '--';
  zetVoortgang(0);
  tekenGolf(null);
}

function volgende() {
  if (!actief) return;
  if ('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(now => beeld(now));
  else requestAnimationFrame(now => beeld(now));
}

function beeld(now) {
  if (!actief) return;
  const vw = video.videoWidth, vh = video.videoHeight;
  if (vw) {
    // Midden van het beeld: daar zit de vingertop het best.
    const s = Math.min(vw, vh) * 0.6;
    wctx.drawImage(video, (vw - s) / 2, (vh - s) / 2, s, s, 0, 0, 32, 32);
    verwerk(now, frameStats(wctx.getImageData(0, 0, 32, 32).data));
  }
  volgende();
}

function verwerk(now, st) {
  if (!fingerOn(st)) {
    if (++missers > 8 && (vingerSinds !== null || times.length)) reset();
    if (vingerSinds === null) status('Leg je vingertop helemaal over de camera.');
    return;
  }
  missers = 0;
  if (vingerSinds === null) vingerSinds = now;
  if (now - vingerSinds < INSTEL) { status('Vinger gevonden. Stilhouden…'); return; }

  times.push(now); reds.push(st.r); greens.push(st.g);
  const verstreken = (now - times[0]) / 1000;
  zetVoortgang(verstreken / DUUR);

  if (now - laatsteLive > 400 && verstreken > 3) {
    laatsteLive = now;
    const n = Math.round(FS * 10 * 1.2); // ongeveer de laatste 10 seconden
    const res = analyse(times.slice(-n), reds.slice(-n), greens.slice(-n));
    if (res) {
      tekenGolf(res.signal.slice(-FS * 6));
      if (verstreken > 6 && res.quality > 0.3) $('#liveBpm').textContent = Math.round(res.bpm);
      status(res.quality > 0.3 ? `Meten… nog ${Math.ceil(DUUR - verstreken)} s. Blijf stil zitten.`
        : 'Signaal zwak: minder hard drukken en de vinger stil houden.');
      if (res.bpm && now - laatsteSlag > 60000 / res.bpm && res.quality > 0.3) { laatsteSlag = now; klop(); }
    }
  }
  if (verstreken >= DUUR) klaar();
}

function klop() {
  const h = $('#liveHart');
  h.classList.remove('klop'); void h.offsetWidth; h.classList.add('klop');
}

function zetVoortgang(f) {
  $('#voortgang').setAttribute('stroke-dashoffset', 603.2 * (1 - Math.min(1, Math.max(0, f))));
}

function tekenGolf(sig) {
  const c = $('#golf'), d = devicePixelRatio || 1;
  c.width = c.clientWidth * d; c.height = c.clientHeight * d;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  if (!sig || sig.length < 2) return;
  const max = Math.max(...sig.map(Math.abs)) || 1;
  g.strokeStyle = '#ff4d6d'; g.lineWidth = 2.5 * d; g.lineJoin = 'round';
  g.beginPath();
  sig.forEach((v, i) => {
    const x = i / (sig.length - 1) * c.width, y = c.height / 2 - v / max * c.height * 0.42;
    i ? g.lineTo(x, y) : g.moveTo(x, y);
  });
  g.stroke();
}

function klaar() {
  const res = analyse(times, reds, greens);
  stop();
  uitslag = res && {
    datum: new Date().toISOString(),
    bpm: Math.round(res.bpm),
    hrv: res.rmssd ? Math.round(res.rmssd) : null,
    kwaliteit: Math.round(res.quality * 100) / 100,
  };
  const q = uitslag ? qualityLabel(uitslag.kwaliteit) : 'zwak';
  $('#rBpm').textContent = uitslag?.bpm || '--';
  $('#rHrv').textContent = uitslag?.hrv ?? '--';
  $('#rQ').textContent = q;
  $('#rQ').className = 'q-' + q;
  $('#rTip').textContent = q === 'zwak'
    ? 'Het signaal was te zwak voor een betrouwbare waarde. Leg je vinger losser op de camera, zet de helderheid hoger en houd je hand stil.'
    : advies(uitslag, $('#context').value);
  $('#knopOpslaan').disabled = q === 'zwak';
  toon('klaar');
}

const laad = () => { try { return JSON.parse(localStorage.getItem(OPSLAG)) || []; } catch { return []; } };
const bewaar = l => localStorage.setItem(OPSLAG, JSON.stringify(l));
const gem = a => a.reduce((s, v) => s + v, 0) / a.length;

// Vergelijk met je eigen basislijn: dat zegt meer dan algemene normen.
function advies(m, context) {
  const rust = laad().filter(x => x.context === 'rust').slice(-7);
  if (context !== 'rust') {
    if (context === 'herstel') {
      const na = laad().filter(x => x.context === 'na').at(-1);
      if (na && Date.now() - new Date(na.datum) < 15 * 60000) {
        const daling = na.bpm - m.bpm;
        return `Hartslagherstel: ${daling} slagen gedaald sinds de meting direct na je training. ` +
          (daling >= 22 ? 'Dat wijst op een goede conditie.' : daling >= 12 ? 'Dat is een normaal herstel.' : 'Dat is een traag herstel: neem extra rust.');
      }
    }
    return 'Kies "Rust (ochtend)" bij je dagelijkse meting. Meet direct na je training en twee minuten later om je hartslagherstel te zien.';
  }
  if (rust.length < 3) return `Nog ${3 - rust.length} rustmeting(en) nodig om je eigen basislijn te bepalen.`;
  const dBpm = m.bpm - gem(rust.map(x => x.bpm));
  const hrvs = rust.map(x => x.hrv).filter(Boolean);
  const dHrv = m.hrv && hrvs.length ? (m.hrv - gem(hrvs)) / gem(hrvs) : 0;
  if (dBpm > 5 || dHrv < -0.2) return 'Je rusthartslag is hoger of je HRV lager dan normaal. Mogelijk ben je vermoeid, gestrest of word je ziek: kies vandaag een lichte training.';
  if (dBpm < -2 && dHrv >= 0) return 'Mooi uitgerust: je rusthartslag ligt onder je gemiddelde. Een goede dag voor een zware training.';
  return 'Je waarden liggen rond je eigen gemiddelde. Train zoals gepland.';
}

function opslaan() {
  if (!uitslag) return;
  const l = laad();
  l.push({ ...uitslag, context: $('#context').value });
  bewaar(l);
  toonGeschiedenis();
  toon('start');
}

function toonGeschiedenis() {
  const l = laad();
  $('#lijst').innerHTML = l.slice(-10).reverse().map(m => {
    const d = new Date(m.datum).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    return `<li><span>${d} · ${CTX_LABEL[m.context] || ''}</span><span><b>${m.bpm}</b> bpm${m.hrv ? ` · ${m.hrv} ms` : ''}</span></li>`;
  }).join('') || '<li><span class="klein">Nog geen metingen opgeslagen.</span></li>';
  tekenTrend(l.filter(m => m.context === 'rust').slice(-30));
}

function tekenTrend(pts) {
  const c = $('#trend'), d = devicePixelRatio || 1;
  c.width = c.clientWidth * d; c.height = c.clientHeight * d;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = '#9aa1b2'; g.font = `${12 * d}px system-ui`;
  if (pts.length < 2) { g.fillText('Sla minstens twee rustmetingen op voor een trend.', 4, c.height / 2); return; }
  const v = pts.map(p => p.bpm), lo = Math.min(...v) - 3, hi = Math.max(...v) + 3, pad = 28 * d;
  const x = i => pad + i / (v.length - 1) * (c.width - pad - 8 * d);
  const y = b => 8 * d + (hi - b) / (hi - lo) * (c.height - 24 * d);
  g.fillText(Math.round(hi), 0, y(hi) + 10 * d);
  g.fillText(Math.round(lo), 0, y(lo));
  g.strokeStyle = '#ff4d6d'; g.lineWidth = 2 * d; g.beginPath();
  v.forEach((b, i) => (i ? g.lineTo(x(i), y(b)) : g.moveTo(x(i), y(b))));
  g.stroke();
  g.fillStyle = '#ff4d6d';
  v.forEach((b, i) => { g.beginPath(); g.arc(x(i), y(b), 3 * d, 0, 7); g.fill(); });
}

$('#knopStart').onclick = start;
$('#knopStop').onclick = () => { stop(); toon('start'); };
$('#knopOpnieuw').onclick = () => toon('start');
$('#knopOpslaan').onclick = opslaan;
$('#context').onchange = () => { if (uitslag) $('#rTip').textContent = advies(uitslag, $('#context').value); };
toonGeschiedenis();
window.__hartslag = { get uitslag() { return uitslag; }, analyse };
