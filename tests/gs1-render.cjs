/*
 * 高数第一章浏览器回归。使用站点无障碍检查已有的 Playwright。
 * 启动本地静态站后执行 node tests/gs1-render.cjs http://127.0.0.1:8080/
 * 可用 CHROME_PATH 指定本机的 Chrome。每次使用新的临时上下文。
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = new URL(process.argv[2] || 'http://127.0.0.1:8080/');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname), '请使用本地测试站');
const chapter = new URL('gs/gs1.html', base).href;
const graphs = '[data-gs-viz] canvas';

async function openPoint(page, number) {
  const id = 'point-' + number;
  const tab = page.locator('.lx-point-tab[aria-controls="' + id + '"]');
  if (await tab.isVisible()) await tab.click();
  else await page.locator('.v9-point-select').selectOption(id);
  await page.locator('#' + id + ':not([hidden]) ' + graphs).first().waitFor();
  await page.waitForFunction(id => {
    const plots = [...document.querySelectorAll('#' + id + ' [data-gs-viz] canvas')];
    return plots.length > 0 && plots.every(c => c.clientWidth && c.width === Math.round(c.clientWidth * devicePixelRatio));
  }, id);
}

async function checkReading(page) {
  for (const fraction of [0.5, 1, 0]) {
    await page.evaluate(f => {
      const distance = document.documentElement.scrollHeight - innerHeight;
      scrollTo({ top: distance * f, behavior: 'instant' });
    }, fraction);
    await page.waitForFunction(f => {
      const bar = document.getElementById('readingProgressBar');
      const shown = bar.getBoundingClientRect().width / bar.parentElement.getBoundingClientRect().width;
      const expected = scrollY / (document.documentElement.scrollHeight - innerHeight);
      return Math.abs(expected - f) < 0.01 && Math.abs(shown - expected) < 0.001;
    }, fraction);
  }
}

async function checkChapter(page) {
  await page.goto(chapter);
  const first = page.locator('#point-1.lx-point-panel:not([hidden])');
  await first.waitFor();
  assert.equal(await first.evaluate(el => getComputedStyle(el).contentVisibility), 'visible');
  assert.equal(await page.locator(graphs).count(), 0, '首页无需预画其他考点');
  await checkReading(page);
  await openPoint(page, 2);
  const controls = page.locator('#point-2 [data-gs-viz]');
  await controls.getByRole('button', { name: 'x²', exact: true }).click();
  const slider = controls.getByRole('slider');
  await slider.press('ArrowLeft');
  const position = await slider.inputValue();
  assert.match(await controls.locator('.gs-status').textContent(), /偶函数/);

  for (const n of [4, 6, 7, 10, 11, 2]) {
    await openPoint(page, n);
    const painted = await page.locator('#point-' + n + ' ' + graphs).evaluateAll(plots => plots.map(canvas => {
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      return new Set(new Uint32Array(pixels.buffer)).size > 2;
    }));
    assert.deepEqual(painted, n === 6 ? [true, true] : [true], '考点 ' + n + ' 图像有误');
  }
  assert.equal(await page.locator(graphs).count(), 7);
  assert.equal(await slider.inputValue(), position);
  assert.match(await controls.locator('.gs-status').textContent(), /偶函数/);

  await page.goto(chapter + '?direct#point-4');
  await page.locator('#point-4.lx-point-panel:not([hidden]) ' + graphs).first().waitFor();
  assert.equal(await page.locator(graphs).count(), 1, '直达考点应只画当前图');
  const result = await page.evaluate(selector => {
    const flags = () => Array.from(document.querySelectorAll('.lx-point-panel'), el => el.getAttribute('hidden'));
    const before = flags();
    dispatchEvent(new Event('beforeprint'));
    const count = Array.from(document.querySelectorAll(selector)).filter(el => el.width && el.height).length;
    dispatchEvent(new Event('afterprint'));
    return { before, after: flags(), count };
  }, graphs);
  assert.equal(result.count, 7, '打印前须补齐六个考点的七幅图');
  assert.deepEqual(result.after, result.before, '退出打印后还原考点');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
}

// 静态讲义或切换栏加载失败时，视口附近的图仍应可用。
async function checkFullArticle(page) {
  await page.route('**/assets/js/site-shell.js', route =>
    route.fulfill({ contentType: 'text/javascript', body: '' }));
  await page.goto(chapter + '?full');
  const section = page.locator('#point-11');
  const visibility = () => section.evaluate(el => getComputedStyle(el).contentVisibility);
  assert.equal(await visibility(), 'auto');
  assert.equal(await section.locator(graphs).count(), 0);
  // 从页首跨越尚未排版的分区。若占位过短，窄屏会落进后面的附录。
  await section.locator('[data-gs-viz]').scrollIntoViewIfNeeded();
  await section.locator(graphs).waitFor();
  // 再通过目录定位，检查浏览器真正显示的图表。
  await page.locator('.study-index a[href="#point-11"]').click();
  await page.waitForFunction(() => {
    const y = document.getElementById('point-11').getBoundingClientRect().top;
    return location.hash === '#point-11' && y >= 0 && y < innerHeight;
  });
  await page.mouse.move(175, 400);
  await page.mouse.wheel(0, 360);
  await section.locator(graphs).evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForFunction(() => {
    const el = document.querySelector('#point-11 [data-gs-viz] canvas');
    const rect = el.getBoundingClientRect();
    return document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) === el;
  });
  await page.emulateMedia({ media: 'print' });
  assert.equal(await visibility(), 'visible');
}

async function main() {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  try {
    for (const width of [1366, 390]) {
      const page = await browser.newPage({
        viewport: { width, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce'
      });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.setDefaultTimeout(15000);
      await checkChapter(page);
      await checkFullArticle(page);
      assert.deepEqual(errors, []);
      console.log('高数第一章回归通过，窗口宽度', width);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
