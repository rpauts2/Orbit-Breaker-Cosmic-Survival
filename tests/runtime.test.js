const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { TextEncoder } = require('node:util');

const source = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');

function createRuntime(initialStorage = {}) {
  let now = 1000;
  let nextFrame = null;
  const elements = new Map();
  let radialGradientCalls = 0;

  class Element {
    constructor(id) {
      this.id = id;
      this.hidden = false;
      this.disabled = false;
      this.textContent = '';
      this._innerHTML = '';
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
    set innerHTML(value) { this._innerHTML = value; if (value === '') this.children = []; }
    get innerHTML() { return this._innerHTML; }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    append(...items) { this.children.push(...items); }
    appendChild(item) { this.children.push(item); return item; }
    click() {
      if (this.disabled) return;
      if (typeof this.onclick === 'function') this.onclick();
      this.listeners.click?.({ type: 'click', target: this });
    }
  }

  const context = new Proxy({}, {
    get(target, key) {
      if (key === 'createRadialGradient') return () => { radialGradientCalls++; return { addColorStop() {} }; };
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
  const window = {
    addEventListener(name, callback) { this.listeners ??= {}; this.listeners[name] = callback; }
  };
  const todayDate = new Date();
  const todayKey = todayDate.getFullYear()+'-'+String(todayDate.getMonth()+1).padStart(2,'0')+'-'+String(todayDate.getDate()).padStart(2,'0');
  const localStorage = { obDailyLastVisit: todayKey, obDailyProgress: JSON.stringify({date:todayKey,shards:0,survival:0,score:0,claimed:['shards','survival','score']}), ...initialStorage };
  localStorage.getItem = function(key) { return Object.prototype.hasOwnProperty.call(this, key) ? String(this[key]) : null; };
  localStorage.setItem = function(key, value) { this[key] = String(value); };
  localStorage.removeItem = function(key) { delete this[key]; };
  window.localStorage = localStorage;
  const sandbox = {
    document, window, localStorage,
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    performance: { now: () => now },
    requestAnimationFrame(callback) { nextFrame = callback; return 1; },
    console: { info() {}, warn() {} },
    Math, JSON, Number, String, Array, Object, Set, TextEncoder,
    atob: value => Buffer.from(value, 'base64').toString('binary'),
    btoa: value => Buffer.from(value, 'binary').toString('base64'),
    AudioContext: undefined
  };
  const closing = source.lastIndexOf('})();');
  const instrumented = source.slice(0, closing) + 'globalThis.__orbitTest={state,submitPlatformScore,encryptLeaderboardScore,finish,start,initializeSDK};' + source.slice(closing);
  vm.runInNewContext(instrumented, sandbox, { timeout: 1000 });

  return {
    game: sandbox.__orbitTest,
    elements, document, window, localStorage,
    get radialGradientCalls() { return radialGradientCalls; },
    tick(milliseconds = 16) {
      now += milliseconds;
      assert.equal(typeof nextFrame, 'function', 'animation frame should be scheduled');
      const callback = nextFrame;
      nextFrame = null;
      callback(now);
    }
  };
}


test('leaderboard remains disabled until an invited game receives its encryption key', async () => {
  const runtime = createRuntime();
  runtime.game.state.sdkReady = true;
  let submissions = 0;
  runtime.window.CrazyGames = { SDK: { user: { submitScore: async () => { submissions++; } } } };
  runtime.window.ORBIT_LEADERBOARD_ENCRYPTION_KEY = '';
  const submitted = await runtime.game.submitPlatformScore(1234);
  assert.equal(submitted, false);
  assert.equal(submissions, 0);
  assert.match(runtime.elements.get('leaderboardStatus').textContent, /KEY NOT CONFIGURED/);
});

test('leaderboard encrypts and submits a whole-number score through CrazyGames SDK v3', async () => {
  const runtime = createRuntime();
  runtime.game.state.sdkReady = true;
  const calls = [];
  runtime.window.ORBIT_LEADERBOARD_ENCRYPTION_KEY = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
  runtime.window.crypto = {
    getRandomValues(bytes) { bytes.fill(7); return bytes; },
    subtle: {
      async importKey(format, keyBytes) { assert.equal(format, 'raw'); assert.equal(keyBytes.length, 32); return { ready: true }; },
      async encrypt(algorithm, key, data) { assert.equal(algorithm.name, 'AES-GCM'); assert.equal(new TextDecoder().decode(data), '4321'); return new Uint8Array([1, 2, 3, 4]).buffer; }
    }
  };
  runtime.window.CrazyGames = { SDK: { user: { async submitScore(payload) { calls.push(payload); } } } };
  const submitted = await runtime.game.submitPlatformScore(4321);
  assert.equal(submitted, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].score, 4321);
  assert.equal(typeof calls[0].encryptedScore, 'string');
  assert.match(runtime.elements.get('leaderboardStatus').textContent, /SCORE SENT/);
});

test('CrazyGames Data Module migrates legacy saves, preserves existing cloud values and stores future purchases in cloud', async () => {
  const runtime = createRuntime({
    obCredits: '120',
    obBest: '800',
    obOwnedSkins: '["cyan"]',
    obShipSkin: 'cyan'
  });
  const cloud = new Map([['obCredits', '100']]);
  runtime.window.CrazyGames = {
    SDK: {
      environment: 'preview',
      async init() {},
      game: {},
      data: {
        getItem(key) { return cloud.has(key) ? cloud.get(key) : null; },
        setItem(key, value) { cloud.set(key, String(value)); },
        removeItem(key) { cloud.delete(key); }
      }
    }
  };

  await runtime.game.initializeSDK();
  assert.equal(runtime.game.state.sdkReady, true);
  assert.equal(runtime.game.state.credits, 100, 'an existing cloud value must not be overwritten by an older local value');
  assert.equal(runtime.game.state.best, 800, 'legacy local best score should migrate when cloud has no value');
  assert.equal(cloud.get('obBest'), '800');
  assert.equal(JSON.stringify(runtime.game.state.ownedSkins), '["cyan"]');

  runtime.elements.get('shopBtn').click();
  runtime.elements.get('shopGrid').children[3].children[1].children[5].click();
  assert.equal(cloud.get('obCredits'), '40');
  assert.equal(cloud.get('obShipSkin'), 'violet');
  assert.ok(JSON.parse(cloud.get('obOwnedSkins')).includes('violet'));
});

test('game boots and runs animation frames without browser runtime exceptions', () => {
  const runtime = createRuntime();
  runtime.tick();
  runtime.elements.get('playBtn').click();
  for (let i = 0; i < 20; i++) runtime.tick(16);
  assert.equal(runtime.elements.get('hudScreen').classList.contains('active'), true);
  assert.ok(Number(runtime.elements.get('scoreNow').textContent) > 0);
});

test('reactor and background gradients are cached between frames', () => {
  const runtime = createRuntime();
  const gradientsAfterResize = runtime.radialGradientCalls;
  assert.equal(gradientsAfterResize, 2, 'resize should build one reactor and one background gradient');
  for (let i = 0; i < 120; i++) runtime.tick(16);
  assert.equal(runtime.radialGradientCalls, gradientsAfterResize,
    'animation frames should reuse cached gradients instead of allocating new ones');
});

test('challenge screen renders all sectors and starts an unlocked trial', () => {
  const runtime = createRuntime();
  runtime.elements.get('challengesBtn').click();
  const grid = runtime.elements.get('challengeGrid');
  assert.equal(grid.children.length, 12);
  assert.equal(grid.children[0].disabled, false);
  assert.equal(grid.children[1].disabled, true);
  grid.children[0].click();
  assert.equal(runtime.elements.get('hudScreen').classList.contains('active'), true);
  assert.match(runtime.elements.get('runShards').parentElement.childNodes[0].textContent, /SHARDS \/ 1/);
});


test('Boss Rush menu entry launches the nine-core gauntlet without unlocking campaign sectors', () => {
  const runtime = createRuntime();
  runtime.elements.get('challengesBtn').click();
  assert.ok(runtime.elements.get('bossRushBtn'));
  assert.equal(runtime.elements.get('bossRushBest').textContent, 0);
  runtime.elements.get('bossRushBtn').click();
  assert.equal(runtime.elements.get('hudScreen').classList.contains('active'), true);
  assert.equal(runtime.elements.get('eventStatus').textContent, 'BOSS RUSH · CORE 0/9');
  assert.equal(runtime.elements.get('runShards').parentElement.childNodes[0].textContent, 'CORES / 9 ');
});

test('pause, resume and return-to-menu transitions execute cleanly', () => {
  const runtime = createRuntime();
  runtime.elements.get('playBtn').click();
  runtime.elements.get('pauseBtn').click();
  assert.equal(runtime.elements.get('pauseScreen').classList.contains('active'), true);
  runtime.elements.get('resumeBtn').click();
  assert.equal(runtime.elements.get('hudScreen').classList.contains('active'), true);
  runtime.elements.get('pauseBtn').click();
  runtime.elements.get('homePause').click();
  assert.equal(runtime.elements.get('homeScreen').classList.contains('active'), true);
});

test('only the unlocked Phase Coil grants a short cooldown-gated switch phase', () => {
  assert.match(source, /activeProtocol\(\)\.id==='phase'&&state\.phaseCooldown<=0/);
  assert.match(source, /state\.invuln=Math\.max\(state\.invuln,\.12\);state\.phaseCooldown=1\.5/);
  assert.match(source, /state\.invuln=activeProtocol\(\)\.id==='phase'\?2\.2:1\.5/);
});

test('hazard collision width follows the visible obstacle type and size', () => {
  assert.ok(source.includes("const halfWidth=o.type==='gate'?o.r*1.5:o.type==='mine'?o.r:o.type==='boss'?o.r*1.25:o.type==='drone'?o.r*1.18:o.r*.75"));
  assert.ok(source.includes('function obstacleHitAngle(o)'));
  assert.ok(source.includes('Math.asin(Math.min(.85,(halfWidth+8)/Math.max(1,playerR)))'));
  assert.ok(source.includes('o.lane!==lane&&Math.abs(angleDiff(angle,o.angle))<hit+obstacleHitAngle(o)+.08'));
});

test('hangar purchases deduct credits and persist ownership and selection', () => {
  const runtime = createRuntime({ obCredits: '120' });
  runtime.elements.get('shopBtn').click();
  let grid = runtime.elements.get('shopGrid');
  const phantomButton = grid.children[3].children[1].children[5];
  assert.equal(phantomButton.disabled, false);
  phantomButton.click();
  assert.equal(Number(runtime.localStorage.obCredits), 60);
  assert.deepEqual(JSON.parse(runtime.localStorage.obOwnedSkins), ['cyan', 'violet']);
  assert.equal(runtime.localStorage.obShipSkin, 'violet');

  const reloaded = createRuntime(runtime.localStorage);
  reloaded.elements.get('shopBtn').click();
  grid = reloaded.elements.get('shopGrid');
  assert.equal(grid.children[3].children[1].children[5].textContent, 'EQUIPPED');
  assert.equal(grid.children[3].children[1].children[5].disabled, true);
});

test('corrupt saved economy and unlock values fall back safely', () => {
  const runtime = createRuntime({
    obCredits: 'not-a-number',
    obRuns: 'NaN',
    obOwnedSkins: '{}',
    obShipSkin: 'unknown',
    obUnlocked: 'invalid'
  });
  runtime.elements.get('shopBtn').click();
  assert.equal(runtime.elements.get('shopGrid').children[0].textContent, 'AVAILABLE CREDITS: 0');
  runtime.elements.get('challengesBtn').click();
  const grid = runtime.elements.get('challengeGrid');
  assert.equal(grid.children[0].disabled, false);
  assert.equal(grid.children[1].disabled, true);
});


test('gameplay keyboard controls do not steal Space from menu buttons', () => {
  const runtime = createRuntime();
  const keydown = runtime.window.listeners.keydown;
  let prevented = false;
  keydown({ code: 'Space', repeat: false, target: { closest: () => null }, preventDefault() { prevented = true; } });
  assert.equal(prevented, false, 'Space in the menu should retain native button activation');

  runtime.elements.get('playBtn').click();
  prevented = false;
  keydown({ code: 'Space', repeat: false, target: { closest: () => null }, preventDefault() { prevented = true; } });
  assert.equal(prevented, true, 'Space during gameplay should be consumed for orbit switching');

  prevented = false;
  keydown({ code: 'Space', repeat: false, target: { closest: () => ({}) }, preventDefault() { prevented = true; } });
  assert.equal(prevented, false, 'Space on a focused UI control should retain native activation');

  keydown({ code: 'Escape', repeat: false, target: { closest: selector => selector.startsWith('input') ? null : ({}) }, preventDefault() {} });
  assert.equal(runtime.elements.get('pauseScreen').classList.contains('active'), true,
    'Escape should pause even when a button had focus before the game screen changed');
});

test('holding a gameplay key does not rapidly toggle the orbit', () => {
  const runtime = createRuntime();
  runtime.elements.get('playBtn').click();
  let prevented = false;
  runtime.window.listeners.keydown({
    code: 'ArrowUp', repeat: true, target: { closest: () => null },
    preventDefault() { prevented = true; }
  });
  assert.equal(prevented, false, 'auto-repeat should not trigger repeated orbit changes');
});


test('pointer input switches orbits during an active run', () => {
  const runtime = createRuntime();
  runtime.elements.get('playBtn').click();
  runtime.tick(16);
  assert.equal(runtime.elements.get('orbitStatus').textContent, 'INNER ORBIT');
  const pointerHandler = runtime.elements.get('game').listeners.pointerdown;
  assert.equal(typeof pointerHandler, 'function', 'canvas should register pointer input');
  pointerHandler({ type: 'pointerdown', pointerType: 'touch' });
  runtime.tick(16);
  assert.equal(runtime.elements.get('orbitStatus').textContent, 'OUTER ORBIT');
});

test('responsive UI includes visible keyboard focus and reduced-motion support', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
  assert.match(css, /:focus-visible\{outline:/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /safe-area-inset-top/);
  assert.match(css, /safe-area-inset-bottom/);
});


test('player ship renderer includes layered hull, cockpit highlight and animated engine exhaust', () => {
  assert.match(source, /enginePulse=\.82\+\.18\*Math\.sin\(state\.time\*24\)/);
  assert.match(source, /ctx\.moveTo\(0,-17\)/);
  assert.match(source, /ctx\.arc\(0,-7,1\.15,0,TAU\)/);
  assert.match(source, /ctx\.shadowBlur=5;ctx\.beginPath\(\);ctx\.arc\(p\.x,p\.y,p\.r,0,TAU\)/);
});

test('hazards and energy pickups have distinct readable visual details', () => {
  assert.match(source, /ctx\.arc\(0,0,o\.r\*\.42,0,TAU\)/);
  assert.match(source, /ctx\.lineCap='round'/);
  assert.match(source, /ctx\.roundRect\(-o\.r\*\.75\+3,-o\.r\+3,o\.r\*1\.5-6,o\.r\*2-6,2\)/);
  assert.match(source, /ctx\.arc\(0,0,sz\+3\+Math\.sin\(p\.phase\)\*\.8,0,TAU\)/);
});



test('hidden tabs suspend and resume the run without opening the pause screen', () => {
  const runtime = createRuntime();
  runtime.elements.get('playBtn').click();
  for (let i = 0; i < 20; i++) runtime.tick(16);
  const scoreBeforeHide = Number(runtime.elements.get('scoreNow').textContent);
  assert.ok(scoreBeforeHide > 0);
  assert.equal(typeof runtime.document.listeners.visibilitychange, 'function');

  runtime.document.hidden = true;
  runtime.document.listeners.visibilitychange();
  for (let i = 0; i < 20; i++) runtime.tick(1000);
  assert.equal(Number(runtime.elements.get('scoreNow').textContent), scoreBeforeHide,
    'gameplay time and score must remain frozen while the document is hidden');
  assert.equal(runtime.elements.get('hudScreen').classList.contains('active'), true);
  assert.equal(runtime.elements.get('pauseScreen').classList.contains('active'), false);

  runtime.document.hidden = false;
  runtime.document.listeners.visibilitychange();
  for (let i = 0; i < 90; i++) runtime.tick(16);
  assert.ok(Number(runtime.elements.get('scoreNow').textContent) > scoreBeforeHide,
    'gameplay should continue after the tab becomes visible again');
});

test('CrazyGames muteAudio setting has priority and ad mute is isolated from player preference', () => {
  assert.match(source, /state\.sdkMuted=!!game\?\.settings\?\.muteAudio/);
  assert.match(source, /addSettingsChangeListener\?\.\(settings=>\{state\.sdkMuted=!!settings\?\.muteAudio\}\)/);
  assert.match(source, /function sound\(\)\{if\(state\.muted\|\|state\.sdkMuted\|\|state\.adMuted\|\|state\.adPending\)return/);
  assert.match(source, /adStarted:\(\)=>\{state\.adMuted=true\}/);
});


test('shard chain feedback is wired into the HUD and uses a capped multiplier', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="comboStatus"/);
  assert.match(source, /state\.combo=state\.comboTimer>0\?Math\.min\(5,state\.combo\+1\):1/);
  assert.match(source, /state\.comboBonus\+=\(activeProtocol\(\)\.id==='combo'\?45:35\)\*\(state\.combo-1\)/);
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
  assert.match(css, /\.combo-status\.active/);
});


test('defensive pulse is exposed as a touch button and keyboard action', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="pulseBtn"/);
  assert.match(source, /e\.code==='KeyE'.*activatePulse\(\)/);
  assert.match(source, /\$\('pulseBtn'\)\.onclick=activatePulse/);
  assert.match(source, /state\.pulseCharge=Math\.min\(100,state\.pulseCharge\+\(activeProtocol\(\)\.id==='capacitor'\?34:25\)\)/);
});


test('hangar ship preview uses original vector geometry rather than a placeholder glyph', () => {
  assert.match(source, /preview\.innerHTML=.*<svg viewBox=/);
  assert.match(source, /M32 6 39 27 54 46/);
});


test('hangar ships use four distinct original silhouettes', () => {
  for (const id of ['cyan', 'violet', 'amber', 'crimson']) assert.match(source, new RegExp("id:'" + id + "'.*body:'M", 's'));
  assert.match(source, /ship\.id==='violet'/);
  assert.match(source, /ship\.id==='amber'/);
  assert.match(source, /id:'crimson'.*body:'M32 2 38 25 35 43/s);
});

test('ion surge event is surfaced in the HUD and disabled in sector trials', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="eventStatus"/);
  assert.match(source, /if\(!state\.challenge\).*state\.eventActive/s);
  assert.match(source, /state\.eventActive\?'ION SURGE/);
});


test('final sector renders a distinct reactor boss and telegraphed boss hazards', () => {
  assert.match(source, /state\.challengeIndex===11/);
  assert.match(source, /type:'boss'.*warning:state\.bossRushMode\?1:1\.4/);
  assert.match(source, /o\.type==='boss'\?o\.r\*1\.25/);
  assert.match(source, /if\(o\.type==='boss'\)/);
});


test('final boss core progress and reward are represented in the game runtime', () => {
  assert.ok(source.includes('bossCoreHits:0'));
  assert.ok(source.includes('state.bossCoreHits=Math.min(state.bossRushMode?9:3,state.bossCoreHits+1)'));
  assert.ok(source.includes("REACTOR ZERO · CORE '+state.bossCoreHits+'/3"));
  assert.ok(source.includes('const bossClear=state.challengeIndex===11&&won'));
  assert.ok(source.includes('rewardBonus=bossClear?75:bossRushClear?150:0'));
  assert.ok(source.includes("kind:'core'"));
});


test('new hangar ships can be purchased and persist across reloads', () => {
  const runtime = createRuntime({ obCredits: '110' });
  runtime.elements.get('shopBtn').click();
  let grid = runtime.elements.get('shopGrid');
  assert.equal(grid.children[3].children.length, 12, 'twelve ship cards');
  const spectreButton = grid.children[3].children[11].children[5];
  assert.equal(spectreButton.textContent, '110 CREDITS');
  assert.equal(spectreButton.disabled, false);
  spectreButton.click();
  assert.equal(Number(runtime.localStorage.obCredits), 0);
  assert.equal(runtime.localStorage.obShipSkin, 'spectre');
  assert.ok(JSON.parse(runtime.localStorage.obOwnedSkins).includes('spectre'));
  const reloaded = createRuntime(runtime.localStorage);
  reloaded.elements.get('shopBtn').click();
  grid = reloaded.elements.get('shopGrid');
  assert.equal(grid.children[3].children[11].children[5].textContent, 'EQUIPPED');
});


test('pilot profile renders seven achievements and restores saved level progress', () => {
  const runtime = createRuntime({
    obPilotXP: '320',
    obAchievements: '["first_flight","shard_hunter","invalid"]'
  });
  runtime.elements.get('pilotBtn').click();
  assert.equal(runtime.elements.get('pilotScreen').classList.contains('active'), true);
  assert.equal(runtime.elements.get('achievementGrid').children.length, 7);
  assert.equal(runtime.elements.get('pilotLevelText').textContent, 'PILOT LEVEL 3');
  assert.equal(runtime.elements.get('achievementCount').textContent, '2 / 7 UNLOCKED');
  runtime.elements.get('pilotBack').click();
  assert.equal(runtime.elements.get('homeScreen').classList.contains('active'), true);
});


test('daily contracts screen shows three missions and visit streak', () => {
  const runtime = createRuntime();
  runtime.elements.get('dailyBtn').click();
  assert.equal(runtime.elements.get('dailyScreen').classList.contains('active'), true);
  assert.equal(runtime.elements.get('dailyGrid').children.length, 3);
  assert.match(runtime.elements.get('dailyStreak').textContent, /DAY STREAK/);
  runtime.elements.get('dailyBack').click();
  assert.equal(runtime.elements.get('homeScreen').classList.contains('active'), true);
});


test('expanded marketplace offers three collectible cosmetic categories with equip and save', () => {
  const runtime=createRuntime({obCredits:'1200'});
  runtime.elements.get('shopBtn').click();
  let grid=runtime.elements.get('shopGrid');
  assert.equal(grid.children.length,5,'balance, tabs, seasonal drop, item grid and collection archive');
  assert.equal(grid.children[3].children.length,12,'twelve ship skins');
  grid.children[1].children[1].click();
  grid=runtime.elements.get('shopGrid');
  assert.equal(grid.children[3].children.length,8,'eight exhaust trails');
  const plasma=grid.children[3].children[1].children[5];
  assert.equal(plasma.textContent,'70 CREDITS');
  plasma.click();
  assert.equal(runtime.localStorage.obTrailSkin,'plasma');
  assert.ok(JSON.parse(runtime.localStorage.obOwnedTrails).includes('plasma'));
  grid.children[1].children[2].click();
  grid=runtime.elements.get('shopGrid');
  assert.equal(grid.children[3].children.length,8,'eight reactor cores');
  const azure=grid.children[3].children[1].children[5];
  azure.click();
  assert.equal(runtime.localStorage.obReactorSkin,'cyan');
  assert.ok(JSON.parse(runtime.localStorage.obOwnedReactors).includes('cyan'));
  const reload=createRuntime(runtime.localStorage);reload.elements.get('shopBtn').click();
  assert.equal(reload.localStorage.obTrailSkin,'plasma');
  assert.equal(reload.localStorage.obReactorSkin,'cyan');
});


test('completed cosmetic sets grant one persistent reward exactly once', () => {
  const runtime=createRuntime({
    obCredits:'0',
    obOwnedSkins:'["cyan","violet","amber","crimson"]',
    obCollectionClaims:'{}'
  });
  runtime.elements.get('shopBtn').click();
  assert.equal(runtime.game.state.credits,100);
  assert.equal(JSON.parse(runtime.localStorage.obCollectionClaims)['nova-squadron'],true);
  runtime.elements.get('shopBack').click();
  runtime.elements.get('shopBtn').click();
  assert.equal(runtime.game.state.credits,100,'reopening the market must not duplicate the reward');
});

test('seasonal market renders three featured cosmetics with a one-time completion reward', () => {
  const runtime=createRuntime({obCredits:'500'});
  runtime.elements.get('shopBtn').click();
  const grid=runtime.elements.get('shopGrid');
  const seasonal=grid.children[2];
  assert.equal(seasonal.className,'seasonal-market');
  assert.equal(seasonal.children[2].children.length,3,'one seasonal item per cosmetic category');
  assert.match(seasonal.children[1].textContent,/COLLECTION 0.3/);
  assert.ok(runtime.game.state.seasonClaims&&typeof runtime.game.state.seasonClaims==='object');
});


test('home screen displays total cosmetic collection progress and opens the hangar', () => {
  const runtime=createRuntime({obOwnedSkins:'["cyan","violet"]',obOwnedTrails:'["ion"]',obOwnedReactors:'["violet"]'});
  const count=runtime.elements.get('collectionHomeCount');
  assert.equal(count.textContent,'4 / 28');
  assert.equal(runtime.elements.get('collectionHomeFill').style.width,'14.285714285714285%');
  runtime.elements.get('collectionHomeBtn').click();
  assert.ok(runtime.elements.get('shopScreen').classList.contains('active'));
});

test('home collection progress updates when a new cosmetic is purchased', () => {
  const runtime=createRuntime({obCredits:'120'});
  runtime.elements.get('shopBtn').click();
  runtime.elements.get('shopGrid').children[3].children[1].children[5].click();
  assert.equal(runtime.elements.get('collectionHomeCount').textContent,'2 / 28');
});
