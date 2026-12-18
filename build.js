// Builds standalone single-file offline HTML: 成品/地理大冒险.html
// Usage: node build.js
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
function readDirSorted(relDir, ext) {
  const dir = path.join(ROOT, relDir);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith(ext)).sort().map(f => ({
    name: f,
    path: path.join(dir, f),
    content: fs.readFileSync(path.join(dir, f), 'utf8')
  }));
}

function safeScript(js) {
  return js.replace(/<\/script/gi, '<\\/script');
}

const cssFiles = readDirSorted('src/core', '.css');
const coreJs = readDirSorted('src/core', '.js');
const dataJs = readDirSorted('src/data', '.js');
const animJs = readDirSorted('src/anim', '.js');
const contentJs = readDirSorted('src/content', '.js');

// Ensure 06_ui.js runs AFTER all data, anims, and content are registered
const uiIdx = coreJs.findIndex(f => f.name.includes('ui'));
let uiJs = [];
if (uiIdx >= 0) uiJs = coreJs.splice(uiIdx, 1);

const orderedScripts = [...coreJs, ...dataJs, ...animJs, ...contentJs, ...uiJs];

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>地理大冒险 — 儿童互动地理学习游戏</title>
<style>
${cssFiles.map(f => f.content).join('\n')}
</style>
</head>
<body>
<div id="app"><div style="padding:40px;text-align:center;font-family:sans-serif;color:#2563eb;font-size:18px;">🌍 正在加载地理大冒险...</div></div>
${orderedScripts.map(f => `<script>/* ${f.name} */\n${safeScript(f.content)}\n</script>`).join('\n')}
</body>
</html>
`;

const outDir = path.join(ROOT, '成品');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, '地理大冒险.html');
fs.writeFileSync(outPath, html, 'utf8');
console.log('Built:', outPath);
console.log('Stats:', {
  core: coreJs.length + uiJs.length,
  data: dataJs.length,
  anims: animJs.length,
  content: contentJs.length,
  sizeKB: Math.round(Buffer.byteLength(html, 'utf8') / 1024)
});
