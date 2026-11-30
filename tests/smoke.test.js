const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const game = fs.readFileSync('src/game.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');

test('every JavaScript UI id exists in the HTML', () => {
  const used = [...game.matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]);
  const defined = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  for (const id of new Set(used)) assert.ok(defined.includes(id), 'Missing DOM id: ' + id);
});

test('HTML ids are unique', () => {
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, new Set(ids).size, 'Duplicate HTML id found');
});

test('career progression, boss ladder and rebuilt combat systems are present', () => {
  for (const feature of ['career.bossWins', 'IRON MAUL', 'QUICKFANG', 'WARDEN', 'career.armor', "attack(player,'heavy')", 'function dodge(', 'function hit(', 'function activateRagdoll(', 'function stepRagdoll(', 'function drawRagdoll(', 'f.ragdoll=null', 'const playerThreat=', 'if(enemy.stamina<19', 'enemy.x<86', 'function hitProps(', 'props=[{x:W*.17', 'hazardClock+=dt', "Math.sin(hazardClock*.055)", "p.type==='barrel'?'#9c603c'"]) {
    assert.ok(game.includes(feature), 'Missing feature marker: ' + feature);
  }
});

test('CrazyGames integration and offline fallback are present', () => {
  assert.ok(html.includes('crazygames-sdk-v3.js'));
  assert.ok(game.includes('sdk.gameplayStart') || game.includes('gameplayStart()'));
  assert.ok(game.includes('localStorage'));
  assert.ok(game.includes('sdk.data'));
});

test('keyboard, touch and gamepad controls are present', () => {
  assert.ok(game.includes("addEventListener('keydown'"));
  assert.ok(html.includes('data-key="g"'));
  assert.ok(game.includes('navigator.getGamepads'));
});
