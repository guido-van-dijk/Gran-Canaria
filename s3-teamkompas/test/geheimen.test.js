// Controleert dat er geen sleutels of wachtwoorden in git staan. Draai met: npm test
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: __dirname, encoding: 'utf8' }).trim();
const files = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean);
const BIN = /\.(png|jpe?g|gif|webp|mp4|m4a|mp3|ico|woff2?|ttf|pdf|zip)$/i;

// Sleutels die je aan hun vorm herkent.
const VORM = [
  ['Anthropic-sleutel', /sk-ant-[A-Za-z0-9_-]{20,}/],
  ['OpenAI-sleutel', /\bsk-(proj-)?[A-Za-z0-9]{32,}/],
  ['GitHub-token', /\b(ghp|gho|ghu|ghs|github_pat)_[A-Za-z0-9_]{20,}/],
  ['AWS-sleutel', /\bAKIA[0-9A-Z]{16}\b/],
  ['privésleutel', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];
// Een ingevulde waarde achter een geheime instelling, zoals AZURE_OPENAI_API_KEY=abc...
const TOEWIJZING = /\b[A-Z_]*(API_KEY|PASSWORD|SECRET|TOKEN)\b\s*[=:]\s*['"]?([^\s'"`$<&{}()][^\s'"`]{11,})/;

test('geen .env-bestanden in git, alleen .env.example', () => {
  const env = files.filter(f => /(^|\/)\.env(\.|$)/.test(f) && !f.endsWith('.env.example'));
  assert.deepEqual(env, []);
  const ign = execFileSync('git', ['check-ignore', 's3-teamkompas/.env', 's3-teamkompas/.env.local', '.env'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(ign.trim().split('\n').length, 3);
});

test('geen sleutels of wachtwoorden in de bestanden in git', () => {
  const fout = [];
  for (const f of files) {
    if (BIN.test(f)) continue;
    let t; try { t = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { continue; }
    t.split('\n').forEach((regel, i) => {
      for (const [naam, re] of VORM) if (re.test(regel)) fout.push(`${f}:${i + 1} ${naam}`);
      // tests gebruiken bewust neppe waarden
      if (!/(^|\/)test\//.test(f)) { const m = regel.match(TOEWIJZING); if (m) fout.push(`${f}:${i + 1} ingevulde ${m[1]}`); }
    });
  }
  assert.deepEqual(fout, [], 'Haal deze geheimen uit git en maak nieuwe sleutels aan:\n' + fout.join('\n'));
});
