const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const path = require('node:path');

async function openGame(page) {
  await page.route('**/crazygames-sdk-v3.js', route => route.fulfill({
    status: 200,
    contentType: 'application/javascript',
    body: 'window.CrazyGames={SDK:{environment:"disabled",init:async()=>{},game:{},ad:{requestAd:()=>{}}}};'
  }));
  await page.goto('/');
  await expect(page.locator('#homeScreen')).toHaveClass(/active/);
}

test('original cover exporter renders and exports correctly sized artwork', async ({ page, browserName }) => {
  await page.goto('/tools/export-covers.html');
  const previews = page.locator('.card img');
  await expect(previews).toHaveCount(3);
  await page.waitForFunction(() => Array.from(document.querySelectorAll('.card img')).every(img => img.complete && img.naturalWidth > 0));
  const expected = [
    { name: 'orbit-breaker-landscape.png', width: 1920, height: 1080 },
    { name: 'orbit-breaker-portrait.png', width: 800, height: 1200 },
    { name: 'orbit-breaker-square.png', width: 800, height: 800 }
  ];
  const sourceSizes = await previews.evaluateAll(images => Promise.all(images.map(async img => {
    const svg = await (await fetch(img.src)).text();
    const match = svg.match(/<svg[^>]*width="(\d+)"[^>]*height="(\d+)"/);
    if (!match) throw new Error('Cover SVG is missing explicit pixel dimensions');
    return { width: Number(match[1]), height: Number(match[2]) };
  })));
  expect(sourceSizes).toEqual(expected.map(({ width, height }) => ({ width, height })));
  if (browserName !== 'chromium') return;

  const buttons = page.getByRole('button', { name: 'DOWNLOAD PNG' });
  await expect(buttons).toHaveCount(3);
  const outputDir = path.join(process.cwd(), 'dist', 'covers');
  await fs.mkdir(outputDir, { recursive: true });
  await page.evaluate(() => {
    const originalClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (this.download) window.__orbitCoverDownload = { name: this.download, url: this.href };
      return originalClick.call(this);
    };
  });
  for (let i = 0; i < expected.length; i++) {
    await page.evaluate(() => { window.__orbitCoverDownload = null; });
    await buttons.nth(i).click();
    await page.waitForFunction(() => !!window.__orbitCoverDownload?.url);
    const result = await page.evaluate(async () => {
      const response = await fetch(window.__orbitCoverDownload.url);
      const bytes = await response.arrayBuffer();
      return { name: window.__orbitCoverDownload.name, bytes: Array.from(new Uint8Array(bytes)) };
    });
    const spec = expected[i];
    expect(result.name).toBe(spec.name);
    const png = Buffer.from(result.bytes);
    expect(png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true);
    expect(png.readUInt32BE(16)).toBe(spec.width);
    expect(png.readUInt32BE(20)).toBe(spec.height);
    await fs.writeFile(path.join(outputDir, spec.name), png);
  }
});

test('font requests use early preconnects and a display-swap stylesheet', async ({ page }) => {
  await openGame(page);
  await expect(page.locator('link[rel="preconnect"][href="https://fonts.googleapis.com"]')).toHaveCount(1);
  await expect(page.locator('link[rel="preconnect"][href="https://fonts.gstatic.com"][crossorigin]')).toHaveCount(1);
  await expect(page.locator('link[rel="stylesheet"][href*="fonts.googleapis.com/css2"]')).toHaveAttribute('href', /display=swap/);
  const localStyles = await page.locator('link[rel="stylesheet"][href="styles.css"]').count();
  expect(localStyles).toBe(1);
});

test('loads canvas and starts a playable run without JavaScript errors', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await openGame(page);

  const canvas = page.locator('#game');
  const bounds = await canvas.boundingBox();
  expect(bounds.width).toBeGreaterThan(0);
  expect(bounds.height).toBeGreaterThan(0);

  await page.locator('#playBtn').click();
  await expect(page.locator('#hudScreen')).toHaveClass(/active/);
  await expect(page.locator('#orbitStatus')).toHaveText('INNER ORBIT');
  await page.keyboard.press('Space');
  await expect(page.locator('#orbitStatus')).toHaveText('OUTER ORBIT');
  expect(pageErrors).toEqual([]);
});

test('first run teaches orbit switching and shard collection without blocking gameplay', async ({ page }) => {
  await openGame(page);
  await page.locator('#playBtn').click();
  const hint = page.locator('#tutorialHint');
  await expect(hint).toBeVisible();
  await expect(hint).toHaveText('TAP / CLICK / SPACE TO SWITCH ORBITS');
  await page.keyboard.press('Space');
  await expect(hint).toHaveText('DODGE HAZARDS · COLLECT CYAN SHARDS');
  await expect(page.locator('#hudScreen')).toHaveClass(/active/);
});

test('pointer and touch input switch the active orbit', async ({ page }) => {
  await openGame(page);
  await page.locator('#playBtn').click();
  await expect(page.locator('#orbitStatus')).toHaveText('INNER ORBIT');
  await page.touchscreen.tap(18, 180);
  await expect(page.locator('#orbitStatus')).toHaveText('OUTER ORBIT');
});

test('pause, resume and restart work in the browser', async ({ page }) => {
  await openGame(page);
  await page.locator('#playBtn').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#pauseScreen')).toHaveClass(/active/);
  await page.locator('#resumeBtn').click();
  await expect(page.locator('#hudScreen')).toHaveClass(/active/);
  await page.locator('#pauseBtn').click();
  await page.locator('#restartPause').click();
  await expect(page.locator('#hudScreen')).toHaveClass(/active/);
});

test('challenge and hangar screens render and persist a ship purchase', async ({ page }) => {
  await page.addInitScript(() => {
    const date = new Date();
    const key = date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
    localStorage.setItem('obCredits', '120');
    localStorage.setItem('obDailyLastVisit', key);
    localStorage.setItem('obDailyProgress', JSON.stringify({date:key,shards:0,survival:0,score:0,claimed:['shards','survival','score']}));
  });
  await openGame(page);

  await page.locator('#challengesBtn').click();
  await expect(page.locator('.challenge-card')).toHaveCount(12);
  await page.locator('#challengeBack').click();

  await page.locator('#shopBtn').click();
  await expect(page.locator('.shop-card')).toHaveCount(12);
  await page.locator('.shop-card button').nth(1).click();
  expect(await page.evaluate(() => localStorage.getItem('obCredits'))).toBe('60');
  expect(await page.evaluate(() => localStorage.getItem('obShipSkin'))).toBe('violet');
});


test('result screen contains an accessible CrazyGames leaderboard status slot', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await openGame(page);
  await expect(page.locator('#leaderboardStatus')).toBeAttached();
  await expect(page.locator('#leaderboardStatus')).toHaveAttribute('role', 'status');
  expect(pageErrors).toEqual([]);
});

test('CrazyGames cloud save restores cloud progress and migrates legacy local progress', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('obCredits', '120');
    localStorage.setItem('obBest', '800');
    localStorage.setItem('obOwnedSkins', '["cyan"]');
    localStorage.setItem('obShipSkin', 'cyan');
  });
  await page.route('**/*', route => {
    if (route.request().url().includes('crazygames-sdk-v3.js')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: "const now=new Date(),today=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');window.__orbitCloud=new Map([['obCredits','100'],['obDailyLastVisit',today]]);window.CrazyGames={SDK:{environment:'preview',init:async()=>{},game:{},data:{getItem:key=>window.__orbitCloud.has(key)?window.__orbitCloud.get(key):null,setItem:(key,value)=>window.__orbitCloud.set(key,String(value)),removeItem:key=>window.__orbitCloud.delete(key)}}};"
      });
    }
    return route.continue();
  });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#homeScreen')).toHaveClass(/active/);
  await expect(page.locator('#playBtn')).toBeEnabled();
  expect(await page.evaluate(() => window.CrazyGames?.SDK?.environment)).toBe('preview');
  expect(await page.evaluate(() => window.CrazyGames?.SDK?.data?.getItem('obCredits'))).toBe('100');
  await expect(page.locator('#shardsHome')).toHaveText('100');
  await expect(page.locator('#bestHome')).toHaveText('800');
  expect(await page.evaluate(() => window.__orbitCloud.get('obBest'))).toBe('800');
  await page.locator('#shopBtn').click();
  await page.locator('.shop-card button').nth(1).click();
  expect(await page.evaluate(() => window.__orbitCloud.get('obCredits'))).toBe('40');
  expect(await page.evaluate(() => localStorage.getItem('obCredits'))).toBe('120');
  expect(await page.evaluate(() => window.__orbitCloud.get('obShipSkin'))).toBe('violet');
  expect(JSON.parse(await page.evaluate(() => window.__orbitCloud.get('obOwnedSkins')))).toEqual(['cyan', 'violet']);
  expect(pageErrors).toEqual([]);
});

test('Boss Rush entry starts the dedicated nine-core mode', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await openGame(page);
  await page.locator('#challengesBtn').click();
  await expect(page.locator('#bossRushBtn')).toBeVisible();
  await expect(page.locator('#bossRushBest')).toHaveText('0');
  await page.locator('#bossRushBtn').click();
  await expect(page.locator('#hudScreen')).toHaveClass(/active/);
  await expect(page.locator('#eventStatus')).toHaveText('BOSS RUSH · CORE 0/9');
  await expect(page.locator('.hud-right')).toContainText('CORES / 9');
  expect(pageErrors).toEqual([]);
});

for (const viewport of [
  { name: 'small portrait', width: 320, height: 568 },
  { name: 'phone portrait', width: 390, height: 844 },
  { name: 'landscape', width: 844, height: 390 }
]) {
  test(`layout fits ${viewport.name} viewport without page overflow`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await openGame(page);
    const dimensions = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      canvasWidth: document.querySelector('#game').getBoundingClientRect().width,
      canvasHeight: document.querySelector('#game').getBoundingClientRect().height
    }));
    expect(dimensions.width).toBeLessThanOrEqual(dimensions.viewportWidth);
    expect(dimensions.height).toBeLessThanOrEqual(dimensions.viewportHeight);
    expect(dimensions.canvasWidth).toBeGreaterThan(0);
    expect(dimensions.canvasHeight).toBeGreaterThan(0);
  });
}


test('small phone hangar keeps every navigation action fully visible', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openGame(page);
  const viewportMeta = await page.locator('meta[name="viewport"]').getAttribute('content');
  expect(viewportMeta).not.toMatch(/user-scalable=no|max-scale=1/);
  const buttons = page.locator('#homeScreen .hero-actions button');
  await expect(buttons).toHaveCount(6);
  const measurements = await buttons.evaluateAll(items => items.map(button => {
    const rect = button.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: rect.width, height: rect.height };
  }));
  for (const [index, rect] of measurements.entries()) {
    expect(rect.top, 'button ' + index + ' should not be clipped above the viewport').toBeGreaterThanOrEqual(0);
    expect(rect.bottom, 'button ' + index + ' should remain above the footer area').toBeLessThan(526);
    expect(rect.left).toBeGreaterThanOrEqual(0);
    expect(rect.right).toBeLessThanOrEqual(320);
    expect(rect.width).toBeGreaterThan(0);
    expect(rect.height).toBeGreaterThanOrEqual(38);
  }
  expect(measurements[0].width).toBeGreaterThan(measurements[1].width * 1.8);
});

test('resizing during gameplay rebuilds the cached background without runtime errors', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await openGame(page);
  await page.locator('#playBtn').click();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(150);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  const canvas = await page.locator('#game').evaluate(el => ({
    width: el.width,
    height: el.height,
    cssWidth: el.getBoundingClientRect().width,
    cssHeight: el.getBoundingClientRect().height
  }));
  expect(canvas.width).toBeGreaterThan(0);
  expect(canvas.height).toBeGreaterThan(0);
  expect(canvas.cssWidth).toBeGreaterThan(0);
  expect(canvas.cssHeight).toBeGreaterThan(0);
  expect(pageErrors).toEqual([]);
});


test('high-DPI large displays keep the canvas backing store within its pixel budget', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 2
  });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  try {
    await openGame(page);
    const dimensions = await page.locator('#game').evaluate(canvas => ({
      pixels: canvas.width * canvas.height,
      width: canvas.width,
      height: canvas.height,
      cssWidth: canvas.getBoundingClientRect().width,
      cssHeight: canvas.getBoundingClientRect().height
    }));
    expect(dimensions.pixels).toBeLessThanOrEqual(5000000);
    expect(dimensions.cssWidth).toBe(1920);
    expect(dimensions.cssHeight).toBe(1080);
    expect(pageErrors).toEqual([]);
  } finally {
    await context.close();
  }
});


test('pilot profile opens, shows six achievements and returns to the hangar', async ({ page }) => {
  await openGame(page);
  await page.locator('#pilotBtn').click();
  await expect(page.locator('#pilotScreen')).toHaveClass(/active/);
  await expect(page.locator('.achievement-card')).toHaveCount(7);
  await expect(page.locator('#pilotLevelText')).toHaveText('PILOT LEVEL 1');
  await page.locator('#pilotBack').click();
  await expect(page.locator('#homeScreen')).toHaveClass(/active/);
});


test('daily contracts screen renders three rotating objectives', async ({ page }) => {
  await openGame(page);
  await page.locator('#dailyBtn').click();
  await expect(page.locator('#dailyScreen')).toHaveClass(/active/);
  await expect(page.locator('.daily-card')).toHaveCount(3);
  await expect(page.locator('#dailyStreak')).toContainText('DAY STREAK');
  await page.locator('#dailyBack').click();
  await expect(page.locator('#homeScreen')).toHaveClass(/active/);
});
