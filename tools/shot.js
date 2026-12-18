// Screenshot + console-error capture using installed Chrome.
// Usage: node tools/shot.js <url-or-file> <out.png> [width] [height] [waitMs] [clickSelectors...]
//   e.g. node tools/shot.js "dev/anim.html?id=rotation&step=daynight" shots/rot.png 1000 760 1500
// Relative paths are resolved from the project root. Prints console errors/page errors.
const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');
(async () => {
  let [url, out, w = 1000, h = 760, wait = 1500, ...clicks] = process.argv.slice(2);
  if (!/^(file|https?):/.test(url)) {
    const [p, q] = url.split('?');
    url = 'file:///' + path.resolve(__dirname, '..', p).replace(/\\/g, '/') + (q ? '?' + q : '');
  }
  out = path.resolve(__dirname, '..', out || 'shots/out.png');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: 'new', args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage();
  await page.setViewport({ width: +w, height: +h, deviceScaleFactor: 1 });
  const errs = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push('[console.' + m.type() + '] ' + m.text()); });
  page.on('pageerror', e => errs.push('[pageerror] ' + e.message));
  await page.goto(url, { waitUntil: 'load' });
  await new Promise(r => setTimeout(r, +wait));
  for (const c of clicks) {
    try {
      if (c.startsWith('eval:')) await page.evaluate(c.slice(5));
      else if (c.startsWith('wait:')) await new Promise(r => setTimeout(r, +c.slice(5)));
      else await page.click(c);
    } catch (e) { errs.push('[click fail] ' + c + ' ' + e.message); }
    await new Promise(r => setTimeout(r, 600));
  }
  await page.screenshot({ path: out });
  console.log('saved', out);
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await browser.close();
})();
