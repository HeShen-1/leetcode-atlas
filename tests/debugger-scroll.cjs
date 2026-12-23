// Run against a local production preview with Playwright and Chromium installed:
// NODE_PATH="$(npm root -g)" node tests/debugger-scroll.cjs http://127.0.0.1:4321
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function verify(page, id, width) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(new URL('/problems/' + id + '/', process.argv[2]).href);
  const editor = page.locator('[data-jetbrains-debugger]');
  const line = editor.locator('[data-active-line="true"]');
  await editor.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr] [data-jetbrains-debugger]'));
  await page.evaluate(() => document.fonts.ready);
  // The original animated stage enters 18px below its final position.
  await page.waitForFunction(() => {
    const stage = getComputedStyle(document.querySelector('#interactive-workbench'));
    return stage.opacity === '1' && stage.transform === 'none';
  });
  await editor.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const top = await page.evaluate(() => window.scrollY);
  const press = name => editor.getByLabel(name, { exact: true }).click();
  const slider = editor.getByRole('slider');
  const last = Number(await slider.getAttribute('aria-valuemax'));

  async function check(step) {
    assert.equal(await slider.getAttribute('aria-valuenow'), String(step));
    const rect = await line.evaluate(el => {
      const view = el.closest('.overflow-auto').getBoundingClientRect();
      const row = el.getBoundingClientRect();
      return { above: view.top - row.top, below: row.bottom - view.bottom, y: window.scrollY };
    });
    assert.ok(rect.above <= 1 && rect.below <= 1, '#' + id + ' ' + width + 'px step ' + step + ' ' + JSON.stringify(rect));
    assert.ok(Math.abs(rect.y - top) <= 1, 'debugger moved the outer page');
  }

  const tabs = await editor.getByRole('tab').all();
  assert.equal(tabs.length, 4);
  for (const tab of tabs) {
    await tab.click();
    assert.equal(await tab.getAttribute('aria-selected'), 'true');
    await check(0);
    await press('Jump to Return');
    await check(last);
    await press('Restart');
    await check(0);
    await slider.press('End');
    await check(last);
    await slider.press('Home');
    await check(0);
    await press('Step Over');
    await check(1);
    for (let i = 2; i <= last; i++) {
      await page.keyboard.press('ArrowRight');
      await check(i);
    }
    await press('Restart');
    await check(0);
    console.log('PASS', id, width, await tab.innerText(), last + 1, 'steps');
  }

  // Keep the same step while the code viewport shrinks.
  await press('Jump to Return');
  await editor.locator('.overflow-auto').evaluate(el => { el.style.maxHeight = '280px'; });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await check(last);
}

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const id of [1254, 1140, 2262]) {
      for (const width of [1440, 390]) await verify(page, id, width);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
