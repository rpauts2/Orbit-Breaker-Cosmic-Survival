const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');

test('sector progression increases duration, hazard pressure and speed gradually', () => {
  const match = source.match(/const challenges=(\[[\s\S]*?\]);/);
  assert.ok(match, 'challenge configuration should exist');
  const challenges = Function('return ' + match[1])();
  assert.equal(challenges.length, 12);
  for (let i = 1; i < challenges.length; i++) {
    assert.ok(challenges[i].duration > challenges[i - 1].duration, 'duration should increase at sector ' + (i + 1));
    assert.ok(challenges[i].hazard >= challenges[i - 1].hazard, 'hazard should not regress at sector ' + (i + 1));
    assert.ok(challenges[i].speed >= challenges[i - 1].speed, 'speed should not regress at sector ' + (i + 1));
    assert.ok(challenges[i].shards >= challenges[i - 1].shards, 'shard objective should not regress at sector ' + (i + 1));
  }
});

test('obstacle pacing has a fair first-minute curve and a hard minimum interval', () => {
  assert.ok(source.includes('function obstacleSpawnInterval(elapsed,hazard=1,variation=1)'), 'spawn interval helper should exist');
  assert.ok(source.includes('state.spawn=obstacleSpawnInterval(state.elapsed,state.challenge?.hazard||1,rand(.9,1.12))'), 'gameplay should use the tuned spawn interval');
  const delay = (elapsed, hazard, variation) => Math.max(.72, ((1.32 - elapsed * .0055) / Math.sqrt(hazard)) * variation);
  assert.ok(delay(0, 1, .9) > 1.18, 'opening Endless should begin with a readable hazard interval');
  assert.ok(delay(60, 1, .9) > .89, 'Endless should still average about one second per spawn at 60 seconds');
  assert.equal(delay(60, 1.62, .9), .72);
  assert.equal(delay(240, 1, .9), .72, 'the long-run interval should never fall below the fairness floor');
});

test('all cosmetic ships remain earnable with the existing credit economy', () => {
  const match = source.match(/const skins=(\[[\s\S]*?\]);/);
  assert.ok(match, 'ship shop configuration should exist');
  const skins = Function('return ' + match[1])();
  assert.equal(skins.length, 12);
  assert.equal(skins.filter(skin => skin.cost === 0).length, 1);
  assert.equal(new Set(skins.map(skin => skin.id)).size, 12, 'ship IDs must be unique');
  assert.equal(new Set(skins.map(skin => skin.body)).size, 12, 'ship body silhouettes must be unique');
  assert.equal(new Set(skins.map(skin => skin.wing)).size, 12, 'ship wing silhouettes must be unique');
  assert.equal(skins.reduce((sum, skin) => sum + skin.cost, 0), 960);
  assert.deepEqual(skins.map(skin => skin.cost), [0, 60, 120, 180, 40, 50, 60, 70, 80, 90, 100, 110]);
});

test('every sector objective is achievable within the pickup spawn budget', () => {
  const match = source.match(/const challenges=(\[[\s\S]*?\]);/);
  const challenges = Function('return ' + match[1])();
  for (const [index, sector] of challenges.entries()) {
    const expectedPickupsAtSlowestCadence = Math.floor(sector.duration / 2.8);
    assert.ok(sector.shards <= expectedPickupsAtSlowestCadence,
      'sector ' + (index + 1) + ' asks for more shards than its nominal spawn budget');
  }
});
