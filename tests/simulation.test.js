const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');
const TAU = Math.PI * 2;
const DT = 1 / 30;

function seededMath(seed) {
  let value = seed >>> 0;
  const copy = Object.create(Math);
  copy.random = () => {
    value += 0x6D2B79F5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return copy;
}

function createSimulation(seed) {
  const elements = new Map();
  const now = new Date();
  const today = now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  const localStorage = { obDailyLastVisit: today, obDailyProgress: JSON.stringify({date:today,shards:0,survival:0,score:0,claimed:['shards','survival','score']}) };
  localStorage.getItem = function(key) { return Object.prototype.hasOwnProperty.call(this, key) ? String(this[key]) : null; };
  localStorage.setItem = function(key, value) { this[key] = String(value); };
  localStorage.removeItem = function(key) { delete this[key]; };
  class Element {
    constructor(id) {
      this.id = id;
      this.hidden = false;
      this.disabled = false;
      this.textContent = '';
      this.innerHTML = '';
      this.style = {};
      this.children = [];
      this.listeners = {};
      this.classList = {
        values: new Set(),
        toggle(name, force) {
          const enabled = force === undefined ? !this.values.has(name) : force;
          if (enabled) this.values.add(name);
          else this.values.delete(name);
          return enabled;
        },
        add(name) { this.values.add(name); },
        remove(name) { this.values.delete(name); },
        contains(name) { return this.values.has(name); }
      };
      this.parentElement = { childNodes: [{ textContent: '' }] };
    }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    append(...items) { this.children.push(...items); }
    appendChild(item) { this.children.push(item); return item; }
  }

  const context = new Proxy({}, {
    get(target, key) {
      if (key === 'createRadialGradient') return () => ({ addColorStop() {} });
      if (!(key in target)) target[key] = () => {};
      return target[key];
    },
    set(target, key, value) { target[key] = value; return true; }
  });
  const canvas = new Element('game');
  canvas.getContext = () => context;
  const document = {
    hidden: false,
    body: new Element('body'),
    createElement(tag) { const element = new Element(tag); element.getContext = () => context; return element; },
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, id === 'game' ? canvas : new Element(id));
      return elements.get(id);
    },
    addEventListener(name, callback) { this.listeners ??= {}; this.listeners[name] = callback; }
  };
  const sandbox = {
    document, window: { localStorage, addEventListener() {} }, localStorage,
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    performance: { now: () => 1000 },
    requestAnimationFrame() { return 1; },
    console: { info() {}, warn() {} },
    Math: seededMath(seed), JSON, Number, String, Array, Object, Set,
    AudioContext: undefined
  };
  const closing = source.lastIndexOf('})();');
  assert.ok(closing >= 0, 'game closure should be located');
  const instrumented = source.slice(0, closing) + 'globalThis.__orbitTest={state,challenges,skins,sectorThemes,activeTheme,achievementDefs,bossWaveColor,startBossRush,pilotProgress,awardPilotProgress,finish,update,start,activeDailyTasks,ensureDailyDate,recordDailyVisit,updateDailyProgress,switchLane,spawnObstacle,obstacleHitAngle,angleDiff,burst,activatePulse,runSpeedAt,obstacleSpawnInterval,MAX_PARTICLES};' + source.slice(closing);
  assert.notEqual(instrumented, source, 'test instrumentation must attach to the game closure');
  vm.runInNewContext(instrumented, sandbox, { timeout: 1000 });
  return { game: sandbox.__orbitTest, elements, localStorage };
}

function forwardDistance(from, to) {
  return (to - from + TAU) % TAU;
}

function driveRun(simulation, sectorIndex) {
  const { game } = simulation;
  const state = game.state;
  const stage = game.challenges[sectorIndex];
  game.start(sectorIndex);

  let switches = 0;
  let collected = 0;
  let maxConcurrentObstacles = 0;

  while (state.mode === 'playing' && state.elapsed < stage.duration + DT) {
    const upcoming = state.obstacles
      .map(obstacle => ({ obstacle, distance: Math.abs(Math.atan2(Math.sin(state.angle - obstacle.angle), Math.cos(state.angle - obstacle.angle))) }))
      .filter(item => item.distance < 0.58)
      .sort((a, b) => a.distance - b.distance);

    let desiredLane = state.lane;
    if (upcoming.length) {
      desiredLane = 1 - upcoming[0].obstacle.lane;
    } else {
      const pickup = state.pickups
        .map(item => ({ item, distance: forwardDistance(state.angle, item.angle) }))
        .filter(entry => entry.distance < 0.34 && entry.item.life > entry.distance / state.speed)
        .sort((a, b) => a.distance - b.distance)[0];
      if (pickup) desiredLane = pickup.item.lane;
    }

    if (desiredLane !== state.lane) {
      game.switchLane();
      switches++;
    }

    const before = state.shards;
    game.update(DT);
    if (state.shards > before) collected += state.shards - before;
    maxConcurrentObstacles = Math.max(maxConcurrentObstacles, state.obstacles.length);
  }

  return {
    won: state.mode === 'over' && state.challengeWon,
    shards: state.shards,
    required: stage.shards,
    elapsed: state.elapsed,
    switches,
    collected,
    maxConcurrentObstacles,
    credits: state.shards,
    };
}


test('the first minute uses a gentler speed ramp and readable obstacle intervals', () => {
  const { game } = createSimulation(12011);
  const { runSpeedAt, obstacleSpawnInterval } = game;
  game.start();
  assert.equal(game.state.spawn, 1.05, 'the first hazard must not arrive before the opening grace window');
  assert.equal(game.state.invuln, 1.5, 'the first run begins with a short collision grace period');
  game.start(0);
  assert.equal(game.state.speed, 1.35 + game.challenges[0].speed * .18, 'campaign sectors retain their authored starting speed');
  assert.equal(runSpeedAt(0, 1.55, false), 1.55);
  assert.equal(runSpeedAt(60, 1.55, false), 2.09);
  assert.equal(runSpeedAt(60, 1.5, true), 1.95);
  assert.ok(runSpeedAt(120, 1.55, false) > runSpeedAt(60, 1.55, false));
  assert.equal(runSpeedAt(1000, 1.55, false), 2.85, 'speed must retain its hard cap');

  const openingFast = obstacleSpawnInterval(0, 1, .9);
  const openingSlow = obstacleSpawnInterval(0, 1, 1.12);
  const minuteFast = obstacleSpawnInterval(60, 1, .9);
  const minuteSlow = obstacleSpawnInterval(60, 1, 1.12);
  assert.ok(openingFast >= 1.18 && openingSlow <= 1.48,
    'Endless opening interval should stay between 1.18 and 1.48 seconds');
  assert.ok(minuteFast >= .89 && minuteSlow <= 1.11,
    'the 60-second Endless interval should stay around one second');
  assert.equal(obstacleSpawnInterval(60, 1.62, .9), .72,
    'late campaign pressure must still respect the fair minimum interval');
  assert.ok(obstacleSpawnInterval(0, .82, .9) > 1.3,
    'the opening campaign sector should have more breathing room');
});

test('particle bursts stay within the fixed memory and rendering budget', () => {
  const { game } = createSimulation(77123);
  game.start();
  for (let index = 0; index < 80; index++) game.burst(index, index, '#ffffff', 24);
  assert.equal(game.state.particles.length, game.MAX_PARTICLES);
  game.switchLane();
  assert.equal(game.state.particles.length, game.MAX_PARTICLES);
  for (let index = 0; index < 30; index++) game.update(DT);
  assert.ok(game.state.particles.length <= game.MAX_PARTICLES);
});

test('five-minute simulated run keeps all transient collections bounded', () => {
  const { game } = createSimulation(552211);
  game.start();
  game.state.invuln = 99999;
  for (let frame = 0; frame < 5 * 60 * 30; frame++) game.update(DT);
  assert.equal(game.state.mode, 'playing');
  assert.ok(game.state.obstacles.length <= 16, 'obstacle collection should remain bounded by spawn and travel cadence');
  assert.ok(game.state.pickups.length <= 6, 'expired pickups should be removed');
  assert.ok(game.state.particles.length <= game.MAX_PARTICLES, 'particle count must respect its hard cap');
  for (const particle of game.state.particles) {
    assert.ok(Number.isFinite(particle.x) && Number.isFinite(particle.y));
    assert.ok(Number.isFinite(particle.life));
  }
});

test('obstacle spawns avoid overlapping collision windows on opposite orbits', () => {
  const { game } = createSimulation(91427);
  game.start(11);
  const state = game.state;
  let spawned = 0;
  for (let index = 0; index < 48; index++) {
    state.angle = (state.angle + 0.43) % TAU;
    const before = state.obstacles.length;
    game.spawnObstacle();
    if (state.obstacles.length > before) spawned++;
    for (let a = 0; a < state.obstacles.length; a++) {
      for (let b = a + 1; b < state.obstacles.length; b++) {
        const first = state.obstacles[a];
        const second = state.obstacles[b];
        if (first.lane === second.lane) continue;
        const separation = Math.abs(game.angleDiff(first.angle, second.angle));
        const requiredGap = game.obstacleHitAngle(first) + game.obstacleHitAngle(second) + 0.08;
        assert.ok(separation >= requiredGap,
          'opposite-orbit hazards must have separated collision windows');
      }
    }
  }
  assert.ok(spawned > 10, 'fairness guard should retain a substantial obstacle stream');
});

test('deterministic evasive runs can clear each sector and meet shard objectives', t => {
  const samplesPerSector = 12;
  const report = [];
  for (let sector = 0; sector < 12; sector++) {
    let wins = 0;
    let minShards = Infinity;
    let totalShards = 0;
    let totalSwitches = 0;
    for (let seed = 1; seed <= samplesPerSector; seed++) {
      const result = driveRun(createSimulation(seed * 101 + sector * 1009), sector);
      if (result.won) wins++;
      minShards = Math.min(minShards, result.shards);
      totalShards += result.shards;
      totalSwitches += result.switches;
    }
    report.push({
      sector: sector + 1,
      wins: wins + '/' + samplesPerSector,
      minimumShards: minShards,
      averageShards: Number((totalShards / samplesPerSector).toFixed(2)),
      averageLaneSwitches: Number((totalSwitches / samplesPerSector).toFixed(1))
    });
    assert.ok(wins >= Math.ceil(samplesPerSector * 0.75),
      'sector ' + (sector + 1) + ' should clear in at least 75% of controlled runs; got ' + wins + '/' + samplesPerSector);
  }
  t.diagnostic('Sector simulation: ' + JSON.stringify(report));
});

test('pickup economy simulation quantifies progress toward all cosmetic ships', t => {
  const runs = 30;
  let totalCredits = 0;
  let runsMeetingObjective = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const result = driveRun(createSimulation(seed * 7919), 11);
    totalCredits += result.credits;
    if (result.won) runsMeetingObjective++;
  }
  const averageCredits = totalCredits / runs;
  t.diagnostic('Final-sector reward simulation: ' + runsMeetingObjective + '/' + runs +
    ' clears, average ' + averageCredits.toFixed(2) + ' credits/run; 360 credits require about ' +
    (averageCredits > 0 ? (360 / averageCredits).toFixed(1) : 'unreachable') + ' comparable runs.');
  assert.ok(runsMeetingObjective >= Math.ceil(runs * 0.6), 'at least 60% of controlled final-sector runs should clear');
  assert.ok(averageCredits >= 15, 'a successful late-sector run should produce at least 15 credits on average');
});


test('consecutive shard pickups build a capped combo and award bonus score', () => {
  const { game } = createSimulation(88221);
  game.start();
  const state = game.state;
  state.angle = 0;
  state.lane = 0;
  state.speed = 1.55;
  state.pickups.push({ lane: 0, angle: 0, phase: 0, life: 8, r: 8 });
  game.update(DT);
  assert.equal(state.shards, 1);
  assert.equal(state.combo, 1);
  assert.equal(state.comboBonus, 0);
  for (let count = 2; count <= 7; count++) {
    state.pickups.push({ lane: 0, angle: state.angle, phase: 0, life: 8, r: 8 });
    game.update(DT);
  }
  assert.equal(state.combo, 5, 'combo multiplier must cap at x5');
  assert.equal(state.shards, 7);
  assert.equal(state.comboBonus, 35 + 70 + 105 + 140 + 140 + 140);
  assert.ok(state.score >= state.shards * 35 + state.comboBonus);
});


test('four shards charge a pulse that absorbs one collision', () => {
  const { game } = createSimulation(99017);
  game.start();
  const state = game.state;
  state.pulseCharge = 75;
  state.angle = 0;
  state.lane = 0;
  state.speed = 1.55;
  state.invuln = 0;
  state.pickups.push({ lane: 0, angle: 0, phase: 0, life: 8, r: 8 });
  game.update(DT);
  assert.equal(state.pulseCharge, 100);
  assert.equal(game.activatePulse(), true);
  assert.equal(state.shieldActive, true);
  state.obstacles.push({ lane: 0, angle: state.angle, type: 'mine', r: 15, spin: 0, passed: false });
  game.update(DT);
  assert.equal(state.mode, 'playing', 'the charged pulse should prevent the first collision from ending the run');
  assert.equal(state.shieldActive, false, 'the pulse is consumed by one hit');
  assert.ok(state.invuln > 0, 'a brief post-hit grace window prevents immediate repeat damage');
});


test('ion surge periodically increases shard opportunities during endless runs only', () => {
  const endless = createSimulation(4567);
  endless.game.start();
  endless.game.state.invuln = 99999;
  for (let frame = 0; frame < 23 * 30; frame++) endless.game.update(DT);
  assert.equal(endless.game.state.eventActive, true);
  assert.ok(endless.game.state.eventTimer > 0 && endless.game.state.eventTimer <= 6);
  const sector = createSimulation(4567);
  sector.game.start(0);
  for (let frame = 0; frame < 23 * 30; frame++) sector.game.update(DT);
  assert.equal(sector.game.state.eventActive, false, 'sector trials keep their authored difficulty unchanged');
});


test('final sector runs a three-phase boss encounter with telegraphed strikes and collectible core drops', () => {
  const { game } = createSimulation(77191);
  game.start(11);
  const state = game.state;
  state.invuln = 99999;
  for (let frame = 0; frame < 9.5 * 30; frame++) game.update(DT);
  assert.equal(state.bossPhase, 1);
  const first = state.obstacles.find(o => o.type === 'boss');
  assert.ok(first);
  assert.equal(first.lane, 0);
  assert.equal(first.armed, false);
  assert.ok(first.warning > 0);
  for (let frame = 0; frame < 1.5 * 30; frame++) game.update(DT);
  assert.equal(first.armed, true, 'strike arms only after its telegraph');
  assert.equal(state.pickups.filter(p => p.kind === 'core').length, 1);
  const core = state.pickups.find(p => p.kind === 'core');
  assert.equal(core.lane, 1, 'core drop is placed on the safe opposite orbit');
  state.angle = core.angle;
  state.lane = core.lane;
  game.update(DT);
  assert.equal(state.bossCoreHits, 1, 'collecting a core damages the reactor');
  for (let frame = 0; frame < 14.5 * 30; frame++) game.update(DT);
  assert.equal(state.bossPhase, 2);
  assert.ok(state.obstacles.some(o => o.type === 'boss' && o.lane === 1), 'second strike alternates to the outer orbit');
  for (let frame = 0; frame < 1.1 * 30; frame++) game.update(DT);
  assert.equal(state.pickups.filter(p => p.kind === 'core').length, 1, 'second phase also drops a core');
  for (let frame = 0; frame < 15.5 * 30; frame++) game.update(DT);
  assert.equal(state.bossPhase, 3);
  assert.ok(state.obstacles.some(o => o.type === 'boss' && o.lane === 0), 'third strike returns to the inner orbit');
  assert.equal(state.bossCoreHits, 1, 'strikes alone do not count as reactor damage');
});


test('clearing Reactor Zero requires all three cores and grants the boss clear reward', () => {
  const { game, elements } = createSimulation(44021);
  game.start(11);
  const state = game.state;
  state.elapsed = game.challenges[11].duration - DT / 2;
  state.shards = game.challenges[11].shards;
  state.bossCoreHits = 3;
  game.update(DT);
  assert.equal(state.mode, 'over');
  assert.equal(state.challengeWon, true);
  assert.equal(state.credits, 80, 'five shard credits plus the 75-credit boss reward');
  assert.equal(state.best, state.score, 'the boss clear score bonus is included in the best score');
  assert.equal(elements.get('creditsResult').textContent, 80);
});


test('late mixed sectors and endless survival introduce readable patrol drones with bounded collision geometry', () => {
  const { game } = createSimulation(51827);
  const state = game.state;
  state.challengeIndex = 6;
  state.challenge = game.challenges[6];
  let drone = null;
  for (let attempt = 0; attempt < 120 && !drone; attempt++) {
    state.obstacles.length = 0;
    game.spawnObstacle();
    drone = state.obstacles.find(obstacle => obstacle.type === 'drone') || null;
  }
  assert.ok(drone, 'a late mixed sector should eventually spawn a patrol drone');
  assert.ok(Math.abs(drone.spin) <= .12, 'drone patrol drift must stay within its authored limit');
  const droneWindow = game.obstacleHitAngle({ type: 'drone', r: 14, lane: 0 });
  const blockWindow = game.obstacleHitAngle({ type: 'block', r: 14, lane: 0 });
  assert.ok(droneWindow > blockWindow, 'rotor silhouette must be reflected in the collision window');
  assert.ok(droneWindow <= .38, 'drone collision window must respect the global safety cap');
});


test('each campaign sector has its own palette and Endless Survival cycles palettes over time', () => {
  const { game } = createSimulation(31029);
  assert.equal(game.sectorThemes.length, 12);
  assert.equal(new Set(game.sectorThemes.map(theme => theme.inner)).size, 12,
    'each sector should have a distinct primary orbit color');
  game.start(0);
  assert.equal(game.activeTheme().name, 'FIRST CONTACT');
  game.start(11);
  assert.equal(game.activeTheme().name, 'REACTOR ZERO');
  game.start();
  game.state.elapsed = 18 * 3.2;
  assert.equal(game.activeTheme().name, 'LASER THREAD',
    'Endless Survival should cycle to the fourth theme after three pacing intervals');
});


test('Boss Rush runs three escalating waves, requires nine cores and pays a clear reward', () => {
  const simulation = createSimulation(77129);
  const { game, localStorage } = simulation;
  const state = game.state;
  const lanes = [[0, 1, 0], [1, 0, 1], [0, 1, 1]];
  game.startBossRush();
  state.invuln = 99999;
  assert.equal(state.bossRushMode, true);
  assert.equal(state.challengeIndex, null, 'Boss Rush must not be a campaign sector');
  assert.equal(state.challenge.duration, 84);
  for (let phase = 0; phase < 9; phase++) {
    state.elapsed = state.bossNextAttack;
    game.update(DT);
    const boss = state.obstacles.find(item => item.type === 'boss');
    assert.ok(boss, 'each scheduled phase must spawn a boss strike');
    const wave = Math.floor(phase / 3);
    assert.equal(boss.bossWave, wave);
    assert.equal(boss.lane, lanes[wave][phase % 3]);
    assert.ok(boss.warning > 0, 'every boss strike must be telegraphed');
    for (let frame = 0; frame < 1.5 * 30; frame++) game.update(DT);
    const core = state.pickups.find(item => item.kind === 'core');
    assert.ok(core, 'each telegraphed strike must drop a collectible core');
    assert.equal(core.lane, 1 - boss.lane, 'the core should appear on the safe opposite orbit');
    assert.equal(core.bossWave, wave);
    state.lane = core.lane;
    state.angle = core.angle - state.speed * DT;
    game.update(DT);
    assert.equal(state.bossCoreHits, phase + 1, 'collecting a core advances Rush progress exactly once');
    state.obstacles = [];
    state.pickups = [];
  }
  state.elapsed = state.challenge.duration - DT;
  game.update(DT);
  assert.equal(state.mode, 'over');
  assert.equal(state.challengeWon, true);
  assert.equal(state.bossCoreHits, 9);
  assert.ok(state.credits >= 150, 'a successful Boss Rush grants at least 150 bonus credits');
  assert.equal(Number(localStorage.obBossRushBest), state.score);
  assert.deepEqual([...state.clearedSectors], [], 'custom mode clears must not insert a null campaign sector');
  assert.equal(localStorage.obUnlocked, undefined, 'Boss Rush must not unlock the campaign');
  assert.ok(state.earnedAchievements.includes('boss_rush_clear'));
});


test('pilot receives persistent run XP and one-time achievement rewards', () => {
  const simulation = createSimulation(78129);
  const { game, localStorage } = simulation;
  game.start(5);
  game.state.elapsed = 25;
  game.state.shards = 50;
  game.state.runBestCombo = 5;
  game.state.pulseUses = 5;
  game.finish(true);
  assert.equal(game.state.runs, 1);
  assert.equal(game.state.totalShards, 50);
  assert.deepEqual([...game.state.earnedAchievements].sort(),
    ['first_flight', 'shard_hunter', 'chain_reaction', 'pulse_pilot'].sort());
  assert.equal(Number(localStorage.obTotalShards), 50);
  assert.ok(Number(localStorage.obPilotXP) > 0);
  assert.equal(JSON.parse(localStorage.obAchievements).length, 4);
  const xpAfterFirstRun = game.state.pilotXP;
  game.start(5);
  game.state.elapsed = 10;
  game.finish(false);
  assert.equal(game.state.earnedAchievements.length, 4, 'achievements must not be rewarded twice');
  assert.ok(game.state.pilotXP > xpAfterFirstRun, 'each completed run should award pilot XP');
});


test('daily login streak advances on consecutive dates and resets after a missed day', () => {
  const simulation = createSimulation(991);
  const { game, localStorage } = simulation;
  delete localStorage.obDailyLastVisit; delete localStorage.obDailyProgress; game.state.dailyDate=''; game.state.dailyStreak=0;
  const day1 = new Date(2026, 10, 27, 12);
  const day2 = new Date(2026, 10, 28, 12);
  const day4 = new Date(2026, 10, 30, 12);
  const firstReward = game.recordDailyVisit(day1);
  assert.equal(game.state.dailyStreak, 1);
  assert.equal(firstReward, 20);
  assert.equal(game.recordDailyVisit(day1), 20, 'same-day revisit must not issue another reward');
  assert.equal(game.recordDailyVisit(day2), 25);
  assert.equal(game.state.dailyStreak, 2);
  assert.equal(game.recordDailyVisit(day4), 20);
  assert.equal(game.state.dailyStreak, 1);
  assert.equal(Number(localStorage.obCredits), 65);
});

test('daily contracts rotate, accumulate across runs and pay each reward once', () => {
  const simulation = createSimulation(992);
  const { game, localStorage } = simulation;
  delete localStorage.obDailyLastVisit; delete localStorage.obDailyProgress; game.state.dailyDate=''; game.state.dailyStreak=0;
  const today = new Date();
  const tasks = game.activeDailyTasks(today);
  assert.equal(tasks.length, 3);
  assert.equal(new Set(tasks.map(task => task.id)).size, 3);
  game.recordDailyVisit(today);
  const progress = game.state.dailyProgress;
  progress.shards = tasks.find(task => task.id === 'shards').goal - 2;
  progress.survival = tasks.find(task => task.id === 'survival').goal - 10;
  progress.score = tasks.find(task => task.id === 'score').goal - 100;
  game.state.shards = 2;
  game.state.elapsed = 10;
  game.state.score = 100;
  const first = game.updateDailyProgress();
  assert.equal(first.length, 3);
  const paidCredits = game.state.credits;
  assert.equal(game.updateDailyProgress().length, 0);
  assert.equal(game.state.credits, paidCredits);
  assert.equal(JSON.parse(localStorage.obDailyProgress).claimed.length, 3);
});
