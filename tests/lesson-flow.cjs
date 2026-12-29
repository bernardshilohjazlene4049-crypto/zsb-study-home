/*
 * 讲义跨考点、打印、进度与网页预览回归。
 * 在已有 Playwright 的环境中启动本地站点，再执行
 * node tests/lesson-flow.cjs http://127.0.0.1:8080/
 * 可设置 CHROME_PATH。浏览器新建独立上下文，测试只访问本地站点。
 */
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const root = new URL(process.argv[2] || 'http://127.0.0.1:8080/');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(root.hostname));
assert.ok(root.pathname.endsWith('/'));

async function visit(page, path) {
  const response = await page.goto(new URL(path, root).href);
  assert.ok(response.ok(), path);
  await page.waitForFunction(() => document.documentElement.dataset.shellReady === 'true');
  await page.evaluate(() => document.fonts.ready);
}

async function checkReading(page, path) {
  await visit(page, path);
  const anchor = path.split('#')[1];
  await page.waitForFunction(id => document.querySelector('.lx-point-panel:not([hidden])')?.id === id, anchor);
  await page.mouse.wheel(0, 150);
  // 模拟用户滚动后图片改变讲义高度，此时不再派发滚动事件。
  await page.evaluate(() => {
    scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * 0.42, behavior: 'instant' });
  });
  const aligned = () => page.waitForFunction(() => {
    const range = document.documentElement.scrollHeight - innerHeight;
    const bars = [...document.querySelectorAll('.v9-scroll-progress, #readingProgressBar, .progress-line')]
      .filter(el => el.getBoundingClientRect().height > 0);
    return range > 0 && scrollY > 0 && bars.length && bars.every(el => {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(el).transform);
      return Math.abs(matrix.a - scrollY / range) < 0.005;
    });
  });
  await aligned();
  await page.evaluate(id => {
    const spacer = document.createElement('div');
    spacer.style.height = '2130px';
    document.getElementById(id).append(spacer);
  }, anchor);
  await aligned();
  const viewport = page.viewportSize();
  await page.setViewportSize({ ...viewport, height: viewport.height - 230 });
  await aligned();
  await page.setViewportSize(viewport);
  await aligned();
}

async function checkPrint(page) {
  await visit(page, 'wl/ch3/s34.html');
  const count = await page.evaluate(() => {
    const ready = () => [...document.querySelectorAll('figure.nv .nv-stage, figure.lab[data-lab-ready]')]
      .filter(el => el.childElementCount > 0).length;
    const before = ready();
    dispatchEvent(new Event('beforeprint'));
    const during = ready();
    dispatchEvent(new Event('afterprint'));
    dispatchEvent(new Event('beforeprint'));
    dispatchEvent(new Event('afterprint'));
    return { before, during, after: ready() };
  });
  assert.ok(count.before < 12, '首屏不应建立所有离屏图');
  assert.equal(count.during, 12, '直接打印应补齐演示');
  assert.equal(count.after, 12, '重复打印不能复制控件');
}

async function checkDiagram(page) {
  await visit(page, 'gs/gs45.html#point-36');
  const scene = page.locator('#viz-37-4 .vz-scene');
  await page.waitForFunction(() => document.querySelector('#point-37[hidden]'));
  assert.equal(await scene.locator('> *').count(), 0);
  const go = async n => {
    await page.evaluate(n => { location.hash = 'point-' + n; }, n);
    await page.waitForFunction(n => document.querySelector('.lx-point-panel:not([hidden])')?.id === 'point-' + n, n);
  };
  await go(37);
  await scene.scrollIntoViewIfNeeded();
  await scene.locator('> *').first().waitFor({ state: 'attached' });
  await page.locator('#viz-37-4 [data-vz=next]').click();
  const steps = page.locator('#viz-37-4 .vz-count');
  assert.equal(await steps.textContent(), '1 / 3');
  await go(36);
  await page.evaluate(() => {
    dispatchEvent(new Event('beforeprint'));
    dispatchEvent(new Event('afterprint'));
  });
  assert.equal(await page.locator('.lx-point-panel:not([hidden])').getAttribute('id'), 'point-36');
  await go(37);
  assert.equal(await steps.textContent(), '1 / 3');
  await page.locator('#viz-37-4 [data-vz=next]').click();
  assert.equal(await steps.textContent(), '2 / 3');
}

async function checkPreview(page) {
  await visit(page, 'wy/html/images.html');
  const box = page.locator('.tryit').first();
  const code = box.locator('.tryit-code');
  const original = await code.inputValue();
  const preview = box.frameLocator('.tryit-preview');
  assert.equal(await box.locator('iframe').getAttribute('sandbox'), 'allow-scripts');
  await code.fill('<p id="local-result">本地运行</p><script>console.log("已执行")</script>');
  await box.locator('.tryit-run').click();
  await box.locator('.tryit-console[data-state="done"]').waitFor({ state: 'attached' });
  assert.equal(await preview.locator('#local-result').innerText(), '本地运行');
  assert.match(await box.locator('.tryit-console').innerText(), /已执行/);
  await box.locator('.tryit-reset').click();
  await box.locator('.tryit-console[data-state="done"]').waitFor({ state: 'attached' });
  assert.equal(await code.inputValue(), original);
  const image = preview.locator('img').first();
  // 预览运行在隔离的 srcdoc 内，离线时无法依赖父页面的图片缓存。
  const localSvg = require('node:fs').readFileSync(require('node:path').join(__dirname, '../assets/visuals/html-sample.svg'), 'utf8');
  assert.ok(original.includes('../../assets/visuals/html-sample.svg'));
  const source = await image.getAttribute('src');
  assert.match(source, /^data:image\/svg\+xml,/);
  assert.equal(decodeURIComponent(source.split(',')[1]), localSvg.trim());
  assert.ok(await image.evaluate(img => img.naturalWidth > 0));
  await code.fill(original.replace('示例占位图', '校园风景'));
  await box.locator('.tryit-run').click();
  await box.locator('.tryit-console[data-state="done"]').waitFor({ state: 'attached' });
  assert.equal(await image.getAttribute('alt'), '校园风景');
  assert.equal(await image.getAttribute('src'), source);
  assert.ok((await code.inputValue()).includes('../../assets/visuals/html-sample.svg'));
}

async function checkNotebook(page) {
  for (const subject of ['web', 'network']) {
    await visit(page, 'notes/' + subject + '.html');
    const style = () => page.evaluate(() => [
      getComputedStyle(document.querySelector('.notes-main')).paddingBottom,
      getComputedStyle(document.querySelector('.notes-content')).display
    ]);
    const screen = await style();
    await page.emulateMedia({ media: 'print' });
    assert.deepEqual(await style(), ['0px', 'block'], '打印时去掉笔记额外留白');
    await page.emulateMedia({ media: 'screen' });
    assert.deepEqual(await style(), screen);
  }
}

async function checkCatalog(page) {
  await page.goto(new URL('study/qike/index.html#/labs', root).href);
  const covers = page.locator('.xp-gallery .xp-card .xp-cover svg');
  const ready = page.locator('.xp-gallery .xp-card .xp-cover svg:not(:empty)');
  await ready.first().waitFor();
  assert.equal(await covers.count(), 68);
  assert.ok(await ready.count() < 68, '首次绘制仍应保留远处的空白占位');
  await page.locator('.xp-gallery a.xp-card').last().focus();
  await page.locator('.xp-gallery a.xp-card:focus .xp-cover svg:not(:empty)').waitFor();
  await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
  assert.equal(await ready.count(), 68, '直接打印时应绘制所有封面');
  await page.evaluate(() => dispatchEvent(new Event('afterprint')));
}

// 模拟旧锚点模块比考点导航先到达，避免把网络时序当作性能验证。
function checkStartupHandoff() {
  const path = require('node:path');
  const fs = require('node:fs');
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(__dirname, '../assets/js/hash-scroll.js'), 'utf8');
  const mock = ({ nested = false, page = 'c/notes.html' } = {}) => {
    const calls = [], timeouts = new Set(), listeners = new Map();
    const target = {
      matches: selector => !nested && selector === '.study-content > .topic-section',
      getBoundingClientRect: () => ({ height: 100 }),
      scrollIntoView: () => calls.push('article')
    };
    const env = {
      ZSBShell: { rel: page },
      location: { hash: '#point-27' },
      document: {
        readyState: 'complete', images: [],
        documentElement: { dataset: {}, classList: { contains: () => false } },
        getElementById: () => target, querySelectorAll: () => []
      },
      addEventListener(type, fn) { listeners.set(type, fn); },
      removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type); },
      setTimeout(fn) { timeouts.add(fn); return fn; },
      clearTimeout(fn) { timeouts.delete(fn); }
    };
    env.window = env;
    vm.runInNewContext(source, env);
    return { calls, api: env.zsbHashScroll, listeners, timeouts,
      complete: () => { for (const fn of [...timeouts]) fn(); } };
  };
  for (const page of ['c/notes.html', 'gs/gs45.html']) {
    const early = mock({ page });
    assert.deepEqual(early.calls, [], '接管前不能先展开整页');
    early.api.setNavigator(() => early.calls.push('panel'));
    assert.equal(early.timeouts.size, 0);
    early.api.begin();
    assert.deepEqual(early.calls, ['panel']);
    const late = mock({ page });
    late.complete();
    assert.equal(late.calls.at(-1), 'article', '导航没有接管时，旧锚点仍会生效');
    const moved = mock({ page });
    moved.listeners.get('wheel')();
    moved.complete();
    assert.deepEqual(moved.calls, [], '用户滚动后不可拉回原位置');
    assert.equal(mock({ page, nested: true }).calls[0], 'article');
  }
  assert.equal(mock({ page: 'gs/gs1.html' }).calls[0], 'article');
  assert.equal(mock({ page: 'yy/index.html' }).calls[0], 'article');
}

// 播放器的控制栏离开文档流后，画面仍要占据原来的 16:9 区域。
async function checkEnglishPlayer(page) {
  await visit(page, 'yy/yy5.html#topic-4');
  const frame = page.locator('#video-4 > .video-frame');
  const video = frame.locator('video');
  await frame.locator('button').click();
  await page.mouse.move(1, 1);
  await page.waitForFunction(() => {
    const box = document.querySelector('#video-4 > .video-frame');
    const controls = box?.querySelector('.zlp__controls');
    return box?.querySelector('video')?.currentTime > 0 && controls &&
      getComputedStyle(controls).pointerEvents === 'none';
  });
  const { width, height } = await video.evaluate(el => ({
    width: el.clientWidth, height: el.clientHeight
  }));
  assert.ok(width >= 240 && Math.abs(width - height * 16 / 9) < 2,
    '隐藏控制栏后英语视频尺寸异常 ' + width + ' × ' + height);
  await video.hover();
  const captions = frame.locator('.zlp__captions');
  await captions.click();
  assert.equal(await captions.getAttribute('aria-pressed'), 'true');
  await captions.click();
  assert.equal(await captions.getAttribute('aria-pressed'), 'false');
}

async function main() {
  checkStartupHandoff();
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--mute-audio'] });
  try {
    for (const width of [390, 1366]) {
      const page = await browser.newPage({
        viewport: { width, height: 848 }, reducedMotion: 'reduce', serviceWorkers: 'block'
      });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.setDefaultTimeout(15000);
      await page.route('**/*', route => {
        const request = new URL(route.request().url());
        if (request.origin === root.origin || ['data:', 'blob:'].includes(request.protocol)) return route.continue();
        errors.push(request.hostname);
        return route.abort();
      });
      await checkPrint(page);
      await checkDiagram(page);
      for (const path of ['c/notes.html#point-27', 'yy/yy5.html#topic-8', 'jsj/ppt5.html#chapter-5.6']) {
        await checkReading(page, path);
      }
      await checkPreview(page);
      await checkCatalog(page);
      await checkNotebook(page);
      await checkEnglishPlayer(page);
      await page.addInitScript(() => {
        delete window.IntersectionObserver;
        delete window.ResizeObserver;
      });
      await visit(page, 'wl/ch3/s34.html');
      assert.equal(await page.locator('.nv .nv-stage, figure.lab[data-lab-ready]').count(), 12);
      assert.deepEqual(errors, []);
      await page.close();
      console.log('讲义交互通过，窗口宽度', width);
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
