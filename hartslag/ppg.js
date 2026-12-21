// Signaalverwerking voor fotoplethysmografie (PPG): licht door de vingertop.
// Bij elke hartslag stroomt er meer bloed door de vinger, die dan iets meer
// licht absorbeert. De camera ziet dat als een kleine, ritmische dip in de
// helderheid. Deze module zet die dips om in hartslag (BPM) en
// hartslagvariabiliteit (HRV, als RMSSD in milliseconden).
// Alles is puur rekenwerk zonder DOM, zodat het ook onder Node te testen is.

export const FS = 30; // samplefrequentie na herbemonstering (Hz)

// Gemiddelde R, G en B van een RGBA-pixelbuffer.
export function frameStats(data) {
  let r = 0, g = 0, b = 0;
  const n = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    r += data[i]; g += data[i + 1]; b += data[i + 2];
  }
  return { r: r / n, g: g / n, b: b / n };
}

// Ligt er een vinger op de lens? Dan is het beeld egaal rood.
export function fingerOn({ r, g, b }) {
  if (r < 25) return false; // te donker: geen licht door de vinger
  const sum = r + g + b || 1;
  return r / sum > 0.48 && r > g * 1.5 && r > b * 1.5;
}

// Ongelijk verdeelde camerabeelden (tijd in ms) naar een vaste samplefrequentie.
export function resample(times, values, fs = FS) {
  const out = [];
  if (times.length < 2) return out;
  const dt = 1000 / fs;
  let j = 0;
  for (let t = times[0]; t <= times[times.length - 1]; t += dt) {
    while (j < times.length - 2 && times[j + 1] < t) j++;
    const a = times[j], b = times[j + 1];
    const f = b > a ? Math.min(1, Math.max(0, (t - a) / (b - a))) : 0;
    out.push(values[j] + (values[j + 1] - values[j]) * f);
  }
  return out;
}

// Gecentreerd voortschrijdend gemiddelde met venster w (in samples).
export function movingAverage(x, w) {
  const n = x.length, h = Math.floor(w / 2), out = new Array(n);
  const pre = [0];
  for (let i = 0; i < n; i++) pre.push(pre[i] + x[i]);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - h), b = Math.min(n, i + h + 1);
    out[i] = (pre[b] - pre[a]) / (b - a);
  }
  return out;
}

// Banddoorlaat: haal de trage drift (ademhaling, druk, belichting) weg en
// strijk ruis glad. Het teken wordt omgedraaid zodat elke hartslag een top is.
export function bandpass(x, fs = FS) {
  const trend = movingAverage(x, Math.round(fs * 1.0));
  const detr = x.map((v, i) => trend[i] - v);
  return movingAverage(detr, Math.max(1, Math.round(fs * 0.1)));
}

// Hartslag via autocorrelatie: bij welke vertraging lijkt het signaal het
// meest op zichzelf? Geeft ook een kwaliteitsmaat van 0 tot 1.
export function bpmAutocorr(x, fs = FS, minBpm = 40, maxBpm = 200) {
  const n = x.length;
  const mean = x.reduce((s, v) => s + v, 0) / n;
  const y = x.map(v => v - mean);
  const r0 = y.reduce((s, v) => s + v * v, 0);
  if (!r0) return { bpm: 0, quality: 0 };
  const lo = Math.floor(fs * 60 / maxBpm), hi = Math.min(n - 2, Math.ceil(fs * 60 / minBpm));
  const r = [];
  for (let lag = 0; lag <= hi + 1; lag++) {
    let s = 0;
    for (let i = 0; i + lag < n; i++) s += y[i] * y[i + lag];
    r.push((s / r0) * (n / (n - lag))); // onbevooroordeeld genormaliseerd
  }
  let best = -Infinity;
  for (let l = lo; l <= hi; l++) best = Math.max(best, r[l]);
  if (best <= 0) return { bpm: 0, quality: 0 };
  // Eerste lokale top die bijna zo hoog is als de hoogste: zo kiezen we niet
  // per ongeluk een veelvoud van de periode (halve hartslag).
  for (let l = Math.max(1, lo); l <= hi; l++) {
    if (r[l] >= r[l - 1] && r[l] >= r[l + 1] && r[l] >= 0.85 * best) {
      const d = r[l - 1] - 2 * r[l] + r[l + 1];
      const off = d ? 0.5 * (r[l - 1] - r[l + 1]) / d : 0;
      return { bpm: 60 * fs / (l + off), quality: Math.max(0, Math.min(1, r[l])) };
    }
  }
  return { bpm: 0, quality: 0 };
}

// Toppen in het gefilterde signaal, met parabolische verfijning voor
// tijdstippen tussen twee samples in (nodig voor HRV bij 30 beelden/s).
export function findPeaks(x, fs = FS, bpmHint = 75) {
  const minDist = fs * 60 / bpmHint * 0.6;
  const sd = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length) || 1;
  const peaks = [];
  for (let i = 1; i < x.length - 1; i++) {
    if (x[i] > x[i - 1] && x[i] >= x[i + 1] && x[i] > 0.3 * sd) {
      const d = x[i - 1] - 2 * x[i] + x[i + 1];
      const p = i + (d ? 0.5 * (x[i - 1] - x[i + 1]) / d : 0);
      const last = peaks[peaks.length - 1];
      if (last && p - last.i < minDist) {
        if (x[i] > last.v) peaks[peaks.length - 1] = { i: p, v: x[i] };
      } else peaks.push({ i: p, v: x[i] });
    }
  }
  return peaks.map(p => p.i * 1000 / fs); // ms
}

const median = a => {
  const s = [...a].sort((p, q) => p - q), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

// RMSSD: wortel van het gemiddelde gekwadrateerde verschil tussen
// opeenvolgende slagintervallen. Intervallen die meer dan 25% van de mediaan
// afwijken gelden als meetfout en breken de reeks.
export function rmssd(ibis) {
  if (ibis.length < 3) return null;
  const med = median(ibis);
  let s = 0, n = 0;
  for (let i = 1; i < ibis.length; i++) {
    const a = ibis[i - 1], b = ibis[i];
    if (Math.abs(a - med) > 0.25 * med || Math.abs(b - med) > 0.25 * med) continue;
    s += (b - a) ** 2; n++;
  }
  return n >= 2 ? Math.sqrt(s / n) : null;
}

function analyseChannel(times, values, fs) {
  const raw = resample(times, values, fs);
  const sig = bandpass(raw, fs);
  const ac = bpmAutocorr(sig, fs);
  const peaks = ac.bpm ? findPeaks(sig, fs, ac.bpm) : [];
  const ibis = peaks.slice(1).map((t, i) => t - peaks[i]);
  return { ...ac, signal: sig, ibis, rmssd: rmssd(ibis) };
}

// Volledige analyse van één meting. Rood geeft meestal het sterkste signaal,
// maar raakt bij veel licht verzadigd (255); dan werkt groen beter.
export function analyse(times, reds, greens, fs = FS) {
  if (times.length < fs * 4) return null;
  const r = analyseChannel(times, reds, fs);
  const g = greens ? analyseChannel(times, greens, fs) : null;
  const best = g && g.quality > r.quality ? g : r;
  return { ...best, channel: best === r ? 'rood' : 'groen' };
}

export function qualityLabel(q) {
  if (q >= 0.6) return 'goed';
  if (q >= 0.35) return 'redelijk';
  return 'zwak';
}
