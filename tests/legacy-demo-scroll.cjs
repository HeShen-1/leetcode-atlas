// Run against a production preview with Playwright and Chromium installed.
// node tests/legacy-demo-scroll.cjs http://127.0.0.1:4321 [--all]
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const problems = require('../src/data/problems.json');
const base = new URL(process.argv[2]);
const toggle = 'astro-island:not([ssr]) [data-legacy-demo-toggle]';

async function expand(page) {
  await page.locator(toggle).click();
  await page.frameLocator('iframe').locator('.shell').waitFor();
  await page.waitForFunction(() => document.querySelector('iframe')?.contentDocument?.readyState === 'complete');
}

async function open(page, id, width) {
  await page.setViewportSize({ width, height: 844 });
  await page.goto(new URL('/problems/' + id + '/', base).href);
  await expand(page);
}

async function measure(page, previousOverflow = 0) {
  const metrics = await page.locator('iframe').evaluate(async frame => {
    const doc = frame.contentDocument;
    const root = doc.documentElement;
    await doc.fonts.ready;
    const transitions = frame.closest('astro-island').getAnimations({ subtree: true });
    await Promise.all(transitions.map(a => a.finished));
    const samples = [];
    for (let i = 0; i < 4; i++) {
      await new Promise(requestAnimationFrame);
      samples.push(root.clientHeight);
    }
    return {
      page: location.pathname,
      outerX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      frameFits: frame.getBoundingClientRect().right <= document.documentElement.clientWidth,
      innerX: root.scrollWidth - root.clientWidth,
      innerY: root.scrollHeight - root.clientHeight,
      scrollableY: [...doc.querySelectorAll('div, section, table')].some(
        node => node.scrollHeight > node.clientHeight && ['auto', 'scroll'].includes(getComputedStyle(node).overflowY)
      ),
      bottom: doc.body.getBoundingClientRect().bottom,
      width: root.clientWidth, height: root.clientHeight, scrollY: frame.contentWindow.scrollY,
      settled: samples[2] === samples[3],
    };
  });
  assert.ok(metrics.settled && metrics.frameFits && metrics.outerX <= previousOverflow &&
    metrics.innerX === 0 && metrics.innerY === 0 && !metrics.scrollableY &&
    metrics.scrollY === 0 && Math.abs(metrics.bottom - metrics.height) < 1, JSON.stringify(metrics));
  return metrics;
}

async function interact(page) {
  await open(page, 1, 1440);
  const demo = page.frameLocator('iframe');
  const wide = await measure(page);
  const toggleWidth = await page.getByTitle('恢复正文列宽').count();
  if (toggleWidth) await page.getByTitle('恢复正文列宽').click();
  else await page.setViewportSize({ width: 680, height: 844 });
  const narrow = await measure(page);
  assert.ok(narrow.width < wide.width);
  if (toggleWidth) await page.getByTitle('宽屏展开演示').click();
  else await page.setViewportSize({ width: 1440, height: 844 });
  await page.waitForFunction(w => document.querySelector('iframe').clientWidth === w, wide.width);
  assert.equal((await measure(page)).height, wide.height);

  await page.setViewportSize({ width: 390, height: 844 });
  const mobile = await measure(page);
  assert.ok(mobile.height > wide.height);
  const status = demo.locator('#demo-player .pinfo');
  const first = await status.innerText();
  await demo.locator('#demo-player [data-act=next]').click();
  assert.notEqual(await status.innerText(), first);

  async function calculate(nums) {
    await demo.locator('#try-nums').fill(nums);
    await demo.locator('#try-target').fill('9');
    await demo.getByRole('button', { name: '计算', exact: true }).click();
    return (await measure(page)).height;
  }
  const short = await calculate('2,7');
  assert.ok(await calculate('10,11,12,13,14,15,16,17,18,19,2,7') > short);
  assert.equal(await calculate('2,7'), short);

  await demo.locator('#sec-rel .callout').last().scrollIntoViewIfNeeded();
  const end = await demo.locator('#sec-rel .callout').last().boundingBox();
  assert.ok(end.y >= 0 && end.y + end.height <= 845);
  await measure(page);
  await page.locator('iframe').evaluate(el => window.scrollBy({ top: el.getBoundingClientRect().top + 80, behavior: 'instant' }));
  await page.mouse.move(160, 280);
  const start = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 380);
  await page.waitForFunction(y => scrollY > y + 100, start);
  await measure(page);

  const theme = page.locator('#theme-toggle');
  for (let i = 0; i < 4; i++) {
    await theme.click();
    assert.equal(await demo.locator('body').getAttribute('data-theme'), await page.locator('html').getAttribute('data-theme'));
    assert.equal((await measure(page)).height, short);
  }
  await page.locator(toggle).click();
  await page.locator('iframe').waitFor({ state: 'detached' });
  await expand(page);
  assert.equal((await measure(page)).height, mobile.height);
  const popup = page.waitForEvent('popup');
  await page.getByText('新窗口打开', { exact: true }).click();
  const standalone = await popup;
  await standalone.locator('.shell').waitFor();
  assert.equal(standalone.url(), new URL('/demos/1/index.html', base).href);
  await standalone.close();
  await open(page, 3302, 390);
  await demo.locator('#sec-algo table.tbl').hover();
  await page.mouse.wheel(800, 0);
  await page.waitForFunction(() => {
    const box = document.querySelector('iframe').contentDocument.querySelector('#sec-algo table.tbl');
    return box.scrollLeft > 0 && box.scrollLeft + box.clientWidth >= box.scrollWidth - 1;
  });
  await measure(page);
  console.log('Interactive checks passed', { wide: wide.height, narrow: narrow.height, mobile: mobile.height });
}

async function scan(context) {
  const ids = problems.filter(p => p.hasDemo && ![1140, 1254, 2262].includes(p.id)).map(p => p.id);
  const count = ids.length;
  const errors = [];
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await context.newPage();
    let id;
    page.on('pageerror', error => {
      if (id === 1021 && error.message.includes('rootMargin')) console.warn('#1021 demo', error.message);
      else errors.push({ id, error: error.message });
    });
    while ((id = ids.pop())) {
      try {
        await page.goto(new URL('/problems/' + id + '/', base).href);
        // Some notes contain wide formulas even when the demo is closed.
        const previous = {};
        for (const width of [320, 390]) {
          await page.setViewportSize({ width, height: 844 });
          previous[width] = await page.evaluate(async () => {
            await document.fonts.ready;
            return document.documentElement.scrollWidth - document.documentElement.clientWidth;
          });
        }
        await expand(page);
        for (const width of [390, 320]) {
          await page.setViewportSize({ width, height: 844 });
          await measure(page, previous[width]);
        }
      } catch (error) {
        errors.push({ id, error: error.message });
      }
    }
  }));
  assert.deepEqual(errors, []);
  console.log('Checked all', count, 'embedded demos at 390px and 320px');
}

(async () => {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await interact(page);
    assert.deepEqual(errors, []);
    if (process.argv.includes('--all')) await scan(context);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
