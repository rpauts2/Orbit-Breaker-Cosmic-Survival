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


test('obstacle placement rejects a spawn when neither orbit has a conflict-free angle', () => {
  const start = source.indexOf('function spawnObstacle(){');
  const end = source.indexOf('\nfunction spawnPickup()', start);
  assert.ok(start >= 0 && end > start, 'obstacle generator should be available for audit');
  const generator = source.slice(start, end);
  assert.match(generator, /for\(let attempt=0;attempt<12;attempt\+\+\)/, 'generator should search several candidate angles');
  assert.match(generator, /for\(let lane=0;lane<2;lane\+\+\)/, 'both orbital lanes must be evaluated');
  assert.match(generator, /if\(!selected\|\|bestConflicts>0\)return/, 'unsafe simultaneous-lane spawns must be skipped');
  assert.match(generator, /obstacleHitAngle\(candidate\)/, 'placement must use runtime collision geometry');
});

test('release accessibility safeguards cover keyboard focus and reduced motion', () => {
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'styles.css'), 'utf8');
  assert.match(css, /:focus-visible/, 'keyboard users need a visible focus indicator');
  assert.match(css, /prefers-reduced-motion:reduce/, 'reduced-motion preference must be respected');
  assert.match(css, /100dvh/, 'mobile dynamic viewport height should be supported');
  assert.match(css, /safe-area-inset-bottom/, 'mobile safe-area inset should be respected');
});


test('Rift Protocols are five distinct level-gated playstyles with a safe default', () => {
  const match = source.match(/const protocols=(\[[\s\S]*?\]);/);
  assert.ok(match, 'protocol progression should exist');
  const protocols = Function('return ' + match[1])();
  assert.equal(protocols.length, 5);
  assert.deepEqual(protocols.map(item => item.level), [1,3,5,7,9]);
  assert.equal(new Set(protocols.map(item => item.id)).size, 5);
  for (const item of protocols) assert.ok(item.name && item.detail && item.effect);
  assert.match(source, /function activeProtocol\(\)/);
  assert.match(source, /localStorage\.obProtocol/);
  assert.match(source, /'obProtocol'/, 'protocol selection must be included in cloud-save migration');
});

test('each Rift Protocol modifies a distinct gameplay system', () => {
  for (const id of ['magnet','phase','capacitor','combo','ion']) assert.ok(source.includes("activeProtocol().id==='"+id+"'"), id+' should affect gameplay');
});


test('cosmetic marketplace has balanced price ladders and free starter equipment', () => {
  for(const name of ['trails','reactors']){
    const match=source.match(new RegExp('const '+name+'=(\\[[\\s\\S]*?\\]);'));
    assert.ok(match,name+' catalog should exist');
    const items=Function('return '+match[1])();
    assert.equal(items.length,8);
    assert.equal(items.filter(item=>item.cost===0).length,1);
    assert.ok(items.every(item=>item.name&&item.desc&&item.color));
    assert.deepEqual(items.map(item=>item.cost),[...items.map(item=>item.cost)].sort((a,b)=>a-b));
  }
  assert.match(source, /'obOwnedTrails','obTrailSkin','obOwnedReactors','obReactorSkin'/);
});


test('market collections define seven unique full sets with one-time credit rewards', () => {
  const match=source.match(/const collections=(\[[\s\S]*?\]);/);
  assert.ok(match,'collection catalog should exist');
  const sets=Function('return '+match[1])();
  assert.equal(sets.length,7);
  assert.equal(new Set(sets.map(set=>set.id)).size,7);
  for(const set of sets){
    assert.equal(set.items.length,4);
    assert.equal(new Set(set.items).size,4);
    assert.ok(set.reward>=100&&set.reward<=160);
    assert.ok(set.name&&set.detail);
  }
  assert.match(source,/function claimCollectionRewards\(\)/);
  assert.match(source,/obCollectionClaims/);
  assert.match(source,/'obCollectionClaims','obSeasonClaims'/,'collection claims must sync through cloud saves');
});

test('seasonal market rotates four themed drops and persists completion claims', () => {
  const match=source.match(/const seasonalCycles=(\[[\s\S]*?\]);/);
  assert.ok(match,'seasonal drop rotation should exist');
  const seasons=Function('return '+match[1])();
  assert.equal(seasons.length,4);
  assert.equal(new Set(seasons.map(item=>item.name)).size,4);
  assert.match(source,/function seasonalRotation\(date=new Date\(\)\)/);
  assert.match(source,/Math\.floor\(item\.cost\*\.8\)/,'seasonal items receive a 20% discount');
  assert.match(source,/function claimSeasonalReward\(season\)/);
  assert.match(source,/localStorage\.obSeasonClaims/);
  assert.match(source,/seasonalOwned\(season\)===3/,'all three seasonal cosmetics are required for the completion reward');
});

test('market item rarity is displayed as a cosmetic-only classification', () => {
  assert.match(source,/function rarityFor\(item\)/);
  for(const rarity of ['COMMON','UNCOMMON','RARE','EPIC','LEGENDARY']) assert.ok(source.includes("'"+rarity+"'"));
  assert.match(source,/item-rarity/);
});


test('home collection summary references all three cosmetic catalogs and all seven sets', () => {
  assert.match(source,/function renderCollectionHome\(\)/);
  assert.match(source,/skins\.length\+trails\.length\+reactors\.length/);
  assert.match(source,/collections\.filter\(set=>collectionOwned\(set\)===set\.items\.length\)/);
  assert.match(source,/collectionHomeBtn/);
  assert.match(source,/SETS COMPLETE/);
});
