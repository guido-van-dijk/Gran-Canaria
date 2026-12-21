import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse, fingerOn, rmssd, frameStats } from './ppg.js';

// Bouw een nep-cameraopname: 30 beelden/s met wat jitter in de tijdstempels,
// een pulsvormige dip per slag, trage drift en ruis.
function synth({ seconds = 30, ibis, baseline = 180, amp = 1.5, noise = 0.3, seed = 1 }) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const beats = [];
  let t = 0, k = 0;
  while (t < seconds * 1000) { beats.push(t); t += ibis[k++ % ibis.length]; }
  const times = [], reds = [];
  for (let f = 0; f < seconds * 30; f++) {
    const tt = f * 1000 / 30 + (rnd() - 0.5) * 6;
    let v = baseline + 3 * Math.sin(tt / 4000); // ademhaling/drift
    for (const b of beats) {
      const d = (tt - b) / 1000;
      if (d >= 0 && d < 0.6) v -= amp * Math.exp(-((d - 0.12) ** 2) / 0.004);
    }
    times.push(tt);
    reds.push(v + (rnd() - 0.5) * 2 * noise);
  }
  return { times, reds };
}

test('meet 72 BPM uit een synthetisch vingersignaal', () => {
  const { times, reds } = synth({ ibis: [833.3] });
  const res = analyse(times, reds);
  assert.ok(Math.abs(res.bpm - 72) < 1.5, `bpm ${res.bpm}`);
  assert.ok(res.quality > 0.6, `kwaliteit ${res.quality}`);
});

test('meet lage en hoge hartslag zonder halvering of verdubbeling', () => {
  for (const bpm of [48, 95, 150]) {
    const { times, reds } = synth({ ibis: [60000 / bpm] });
    const res = analyse(times, reds);
    assert.ok(Math.abs(res.bpm - bpm) < 2.5, `verwacht ${bpm}, kreeg ${res.bpm}`);
  }
});

test('HRV (RMSSD) volgt afwisselende slagintervallen', () => {
  const { times, reds } = synth({ ibis: [800, 860], noise: 0.15 });
  const res = analyse(times, reds);
  assert.ok(res.rmssd > 45 && res.rmssd < 75, `rmssd ${res.rmssd}`);
});

test('rmssd negeert uitschieters', () => {
  assert.equal(Math.round(rmssd([800, 850, 800, 850, 1600, 800, 850])), 50);
});

test('vingerdetectie', () => {
  assert.equal(fingerOn({ r: 180, g: 40, b: 30 }), true);
  assert.equal(fingerOn({ r: 120, g: 120, b: 120 }), false);
  assert.equal(fingerOn({ r: 10, g: 2, b: 2 }), false);
  const px = new Uint8ClampedArray([200, 50, 40, 255, 100, 50, 40, 255]);
  assert.deepEqual(frameStats(px), { r: 150, g: 50, b: 40 });
});

test('pure ruis geeft lage kwaliteit', () => {
  const { times, reds } = synth({ ibis: [833], amp: 0, noise: 1.5 });
  const res = analyse(times, reds);
  assert.ok(res.quality < 0.35, `kwaliteit ${res.quality}`);
});
