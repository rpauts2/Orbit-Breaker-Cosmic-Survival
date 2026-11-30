const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('src/game.js', 'utf8');

function createGame({ career = {}, sdk = null } = {}) {
  const storage = new Map();
  storage.set('ragdoll-rumble-career-v2', JSON.stringify({
    coins: 0, xp: 0, level: 1, power: 0, vitality: 0, mobility: 0,
    armor: 0, skin: 0, matches: 0, wins: 0, bossWins: 0, ...career
  }));
  const elements = new Map();
  const frames = [];
  const windowEvents = {};
  let now = 1000;

  function element(id) {
    if (!elements.has(id)) {
      const handlers = {};
      elements.set(id, {
        id, style: {}, dataset: {}, disabled: false, textContent: '',
        classList: { add() {}, remove() {}, toggle() {} },
        addEventListener(type, fn) { handlers[type] = fn; },
        handlers
      });
    }
    return elements.get(id);
  }

  const context = new Proxy({}, {
    get(_target, key) {
      if (key === 'createLinearGradient') return () => ({ addColorStop() {} });
      return () => {};
    },
    set() { return true; }
  });
  const canvas = element('game');
  canvas.getBoundingClientRect = () => ({ width: 960, height: 600 });
  canvas.getContext = () => context;

  const document = { getElementById: element, querySelectorAll: () => [] };
  const window = {
    addEventListener(type, fn) { windowEvents[type] = fn; },
    CrazyGames: sdk ? { SDK: sdk } : undefined
  };
  const localStorage = {
    getItem(key) { return storage.has(key) ? storage.get(key) : null; },
    setItem(key, value) { storage.set(key, value); }
  };
  const navigator = { getGamepads: () => [] };
  const sandbox = {
    document, window, localStorage, navigator, devicePixelRatio: 1,
    requestAnimationFrame(fn) { frames.push(fn); return frames.length; },
    cancelAnimationFrame() {},
    performance: { now: () => now },
    console: { warn() {} }
  };

  vm.runInNewContext(source, sandbox, { timeout: 1000 });
  return {
    elements, frames, windowEvents, storage,
    async start() { await element('start').handlers.click(); },
    tick(count = 8) {
      for (let i = 0; i < count; i++) {
        const frame = frames.shift();
        assert.equal(typeof frame, 'function', 'Expected a queued animation frame');
        now += 16.67;
        frame(now);
      }
    }
  };
}

test('game boots, starts and advances frames without a CrazyGames SDK', async () => {
  const game = createGame({ career: { coins: 500 } });
  await game.start();
  game.tick(8);
  assert.ok(game.elements.get('status').textContent.length > 0);
  assert.equal(game.elements.get('coins').textContent, 500);
});

test('career shop purchase updates and persists the save', async () => {
  const game = createGame({ career: { coins: 500 } });
  await game.start();
  game.elements.get('buy-power').handlers.click();
  const saved = JSON.parse(game.storage.get('ragdoll-rumble-career-v2'));
  assert.equal(saved.power, 1);
  assert.equal(saved.coins, 420);
});

test('boss ladder selects the next boss profile from saved career progress', async () => {
  const game = createGame({ career: { wins: 3, bossWins: 1 } });
  await game.start();
  game.tick(4);
  assert.equal(game.elements.get('status').textContent, 'BOSS: QUICKFANG');
});

test('CrazyGames cloud save and gameplay lifecycle are called when SDK is available', async () => {
  const cloud = new Map();
  cloud.set('ragdoll-rumble-career-v2', JSON.stringify({
    coins: 700, xp: 40, level: 3, power: 2, vitality: 1, mobility: 1,
    armor: 1, skin: 2, matches: 9, wins: 6, bossWins: 2
  }));
  let starts = 0;
  const sdk = {
    environment: 'local',
    async init() {},
    data: {
      getItem(key) { return cloud.get(key) || null; },
      setItem(key, value) { cloud.set(key, value); }
    },
    game: {
      settings: { muteAudio: false },
      addSettingsChangeListener() {},
      gameplayStart() { starts++; },
      gameplayStop() {},
      happytime() {}
    }
  };
  const game = createGame({ sdk });
  await game.start();
  game.elements.get('buy-power').handlers.click();
  assert.equal(starts, 1);
  assert.equal(JSON.parse(cloud.get('ragdoll-rumble-career-v2')).coins, 490);
});


test('combat inputs advance through movement, attacks, block and dodge without runtime errors', async () => {
  const game = createGame({ career: { coins: 300 } });
  await game.start();
  const press = key => game.windowEvents.keydown({ key, preventDefault() {} });
  const release = key => game.windowEvents.keyup({ key });
  press('d');
  press('j');
  game.tick(24);
  release('j');
  press('l');
  press('g');
  game.tick(24);
  release('g');
  press('Shift');
  game.tick(24);
  release('Shift');
  assert.ok(game.frames.length > 0, 'Combat loop should keep scheduling frames');
});
