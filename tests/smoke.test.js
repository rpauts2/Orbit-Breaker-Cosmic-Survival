const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

test('HTML loads the game, styles and official CrazyGames SDK v3', () => {
  const html = read('index.html');
  assert.match(html, /crazygames-sdk-v3\.js/);
  assert.match(html, /styles\.css/);
  assert.match(html, /game\.js/);
  assert.match(html, /id="game"/);
});

test('all UI hooks referenced by the game exist in HTML', () => {
  const html = read('index.html');
  const js = read('game.js');
  const ids = [...js.matchAll(/\$\('([^']+)'\)/g)].map(match => match[1]);
  for (const id of new Set(ids)) {
    assert.ok(html.includes('id="' + id + '"'), 'Missing HTML element #' + id);
  }
});

test('core gameplay and SDK lifecycle handlers are present', () => {
  const js = read('game.js');
  for (const token of ['function start(', 'function pause()', 'function resume()', 'function finish(', 'function switchLane()', 'function spawnObstacle()', 'function spawnPickup()', 'initializeSDK()', 'requestAd(\'midgame\'', "sdkCall('gameplayStart')", "sdkCall('gameplayStop')"]) {
    assert.ok(js.includes(token), 'Missing implementation: ' + token);
  }
});

test('all three original cover source files exist at their required dimensions', () => {
  const specs = [
    ['assets/covers/orbit-breaker-landscape.svg', '1920', '1080'],
    ['assets/covers/orbit-breaker-portrait.svg', '800', '1200'],
    ['assets/covers/orbit-breaker-square.svg', '800', '800']
  ];
  for (const [file, width, height] of specs) {
    const svg = read(file);
    assert.match(svg, new RegExp('width="' + width + '"'));
    assert.match(svg, new RegExp('height="' + height + '"'));
  }
});

test('submission pack contains listing metadata and QA gates', () => {
  const doc = read('CRAZYGAMES_SUBMISSION.md');
  for (const token of ['Category:', 'Tags:', 'Description:', 'Controls:', 'Mobile orientation:', 'QATool', 'Preview videos']) {
    assert.ok(doc.includes(token), 'Missing submission field: ' + token);
  }
});

test('twelve progressive sector trials are wired to the challenge screen', () => {
  const html = read('index.html');
  const js = read('game.js');
  assert.match(html, /id="challengeScreen"/);
  assert.match(html, /id="challengeGrid"/);
  assert.match(js, /const challenges=\[/);
  const campaign = js.split('const challenges=[')[1].split('];')[0];
  assert.equal((campaign.match(/duration:/g) || []).length, 12);
  assert.match(js, /state\.bossRushMode\?state\.bossCoreHits>=9:state\.shards>=state\.challenge\.shards&&\(state\.challengeIndex!==11\|\|state\.bossCoreHits>=3\)/);
});

test('cosmetic hangar has twelve earnable persistent ship signatures', () => {
  const html = read('index.html');
  const js = read('game.js');
  assert.match(html, /id="shopScreen"/);
  assert.match(html, /id="shopGrid"/);
  const skinStart = js.indexOf('const skins=[');
  const skinEnd = js.indexOf('];', skinStart);
  assert.ok(skinStart >= 0 && skinEnd > skinStart);
  assert.equal((js.slice(skinStart, skinEnd).match(/cost:/g) || []).length, 12);
  assert.match(js, /localStorage\.obOwnedSkins/);
  assert.match(js, /localStorage\.obShipSkin/);
});

test('short mobile viewports are not clipped by a fixed app minimum height', () => {
  const css = read('styles.css');
  assert.match(css, /#app\{[^}]*min-height:0/);
  assert.match(css, /@media\(orientation:landscape\) and \(max-height:520px\)/);
});


test('pilot progression and achievement profile are wired to the home screen', () => {
  const html = read('index.html');
  const js = read('game.js');
  assert.match(html, /id="pilotScreen"/);
  assert.match(html, /id="pilotBtn"/);
  assert.match(html, /id="achievementGrid"/);
  assert.match(js, /function awardPilotProgress\(/);
  assert.match(js, /localStorage\.obPilotXP/);
  assert.equal((js.match(/id:'(?:first_flight|shard_hunter|chain_reaction|pulse_pilot|sector_ace|reactor_breaker|boss_rush_clear)'/g) || []).length, 7);
});




test('CrazyGames leaderboard is invitation-gated and uses SDK v3 encrypted score submission', () => {
  const html = read('index.html');
  const js = read('game.js');
  const config = read('leaderboard-config.js');
  assert.match(html, /leaderboard-config\.js/);
  assert.match(html, /id="leaderboardStatus"/);
  assert.match(config, /ORBIT_LEADERBOARD_ENCRYPTION_KEY = ''/);
  assert.match(js, /sdk\.user\.submitScore\(\{encryptedScore,score\}\)/);
  assert.match(js, /AES-GCM/);
  assert.match(js, /state\.challengeIndex===null&&!state\.bossRushMode\)void submitPlatformScore\(state\.score\)/);
});

test('first-flight onboarding is optional, non-blocking and saved through the platform adapter', () => {
  const html = read('index.html');
  const js = read('game.js');
  assert.match(html, /id="tutorialHint"[^>]+role="status"/);
  assert.match(js, /function completeTutorial\(\)/);
  assert.match(js, /localStorage\.obTutorialSeen='1'/);
  assert.match(js, /'obTutorialSeen'/);
});

test('CrazyGames cloud save migration and local fallback are wired', () => {
  const js = read('game.js');
  const readme = read('README.md');
  assert.match(js, /function migrateLegacySaves\(data\)/);
  assert.match(js, /cloudValue===null/);
  assert.match(js, /platformData=data/);
  assert.match(js, /function hydrateSavedProgress\(\)/);
  assert.match(readme, /CrazyGames cloud saves/);
});

test('Boss Rush is wired into the sector menu and has a dedicated nine-core completion gate', () => {
  const html = read('index.html');
  const js = read('game.js');
  assert.match(html, /id="bossRushBtn"/);
  assert.match(html, /id="bossRushBest"/);
  assert.match(js, /function startBossRush\(/);
  assert.match(js, /state\.bossRushMode\?9:3/);
  assert.match(js, /state\.bossRushMode\?state\.bossCoreHits>=9/);
  assert.match(js, /id:'boss_rush_clear'/);
});

test('daily contracts and visit streak are wired to the game lifecycle', () => {
  const html = read('index.html');
  const js = read('game.js');
  assert.match(html, /id="dailyScreen"/);
  assert.match(html, /id="dailyBtn"/);
  assert.match(html, /id="dailyGrid"/);
  assert.match(js, /function recordDailyVisit\(/);
  assert.match(js, /function updateDailyProgress\(/);
  assert.match(js, /localStorage\.obDailyProgress/);
  assert.match(js, /localStorage\.obDailyLastVisit/);
});
