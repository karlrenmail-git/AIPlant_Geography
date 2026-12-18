// End-to-end automated test of 成品/地理大冒险.html
const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

(async () => {
  const htmlPath = path.resolve(__dirname, '..', '成品', '地理大冒险.html');
  const url = 'file:///' + htmlPath.replace(/\\/g, '/');
  const shotsDir = path.resolve(__dirname, '..', 'shots');
  fs.mkdirSync(shotsDir, { recursive: true });

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--allow-file-access-from-files']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 860, deviceScaleFactor: 1 });

  const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push('[console.error] ' + m.text()); });
  page.on('pageerror', e => errs.push('[pageerror] ' + e.message));

  await page.goto(url, { waitUntil: 'load' });
  await new Promise(r => setTimeout(r, 800));

  // 1. Check registration counts
  const info = await page.evaluate(() => ({
    units: window.GEO.units.length,
    anims: Object.keys(window.GEO.anims.list).length,
    animIds: Object.keys(window.GEO.anims.list).sort()
  }));
  console.log('Loaded:', info.units, 'units,', info.anims, 'anims');

  // Screenshot 1: Home
  await page.screenshot({ path: path.join(shotsDir, 'app_home.png') });

  // 2. Test mounting & destroying ALL 29 animations
  const animErrs = await page.evaluate(() => {
    const out = [];
    const box = document.createElement('div');
    box.style.width = '800px';
    document.body.appendChild(box);
    for (const id of Object.keys(window.GEO.anims.list)) {
      try {
        box.innerHTML = '';
        const inst = window.GEO.anims.get(id).create(box, {});
        if (!inst || typeof inst.destroy !== 'function') out.push(id + ': missing destroy()');
        else inst.destroy();
      } catch (e) {
        out.push(id + ': ' + e.message);
      }
    }
    box.remove();
    return out;
  });
  console.log('Anim mount/destroy errors:', animErrs.length ? animErrs : 'NONE');

  // 3. Click into 七年级上册 -> 第一章 -> 地球的自转
  await page.evaluate(() => {
    const tabs = [...document.querySelectorAll('.book-tab')];
    const t = tabs.find(b => b.textContent.includes('七年级上册'));
    if (t) t.click();
  });
  await new Promise(r => setTimeout(r, 500));
  await page.evaluate(() => {
    const nodes = [...document.querySelectorAll('.lesson-node')];
    const n = nodes.find(b => b.textContent.includes('自转')) || nodes[0];
    if (n) n.click();
  });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(shotsDir, 'app_explore.png') });

  // 4. Switch to Play stage (quiz)
  await page.evaluate(() => {
    const st = [...document.querySelectorAll('.stage-tab')];
    if (st[1]) st[1].click();
  });
  await new Promise(r => setTimeout(r, 700));
  await page.screenshot({ path: path.join(shotsDir, 'app_quiz.png') });

  // 5. Open Animation Lab & click contour
  await page.evaluate(() => {
    const nav = [...document.querySelectorAll('.tb-tab')];
    const b = nav.find(x => x.textContent.includes('动画实验室'));
    if (b) b.click();
  });
  await new Promise(r => setTimeout(r, 500));
  await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.lab-card')];
    const c = cards.find(x => x.textContent.includes('等高线')) || cards[0];
    if (c) c.click();
  });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(shotsDir, 'app_anim_contour.png') });

  // 6. Test asia & polar animations visually
  await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.lab-card')];
    const c = cards.find(x => x.textContent.includes('亚洲'));
    if (c) c.click();
  });
  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: path.join(shotsDir, 'app_anim_asia.png') });

  await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.lab-card')];
    const c = cards.find(x => x.textContent.includes('极地'));
    if (c) c.click();
  });
  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: path.join(shotsDir, 'app_anim_polar.png') });

  // 7. Open Map Arcade & Parent Report
  await page.evaluate(() => {
    const nav = [...document.querySelectorAll('.tb-tab')];
    const b = nav.find(x => x.textContent.includes('家长报告'));
    if (b) b.click();
  });
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: path.join(shotsDir, 'app_parent.png') });

  console.log('Page/Console errors:', errs.length ? errs.join('\n') : 'NONE');
  await browser.close();
  process.exit(errs.length || animErrs.length ? 1 : 0);
})();
