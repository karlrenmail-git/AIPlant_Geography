// Validate content files. Usage: node tools/validate.js [src/content/g7a-1.js ...]   (no args = all)
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const ctx = { window: {}, console };
ctx.window.GEO = { units: [], registerUnit(u) { this.units.push(u); } };
ctx.GEO = ctx.window.GEO;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/data/maps.js'), 'utf8'), ctx);
const G = ctx.window.GEO;
const worldIds = new Set(G.mapData.world.map(f => f.id)), chinaIds = new Set(G.mapData.china.map(f => f.id));
const spec = fs.readFileSync(path.join(ROOT, 'SPEC.md'), 'utf8');
const animIds = new Set([...spec.matchAll(/^\| ([a-z-]+) \|/gm)].map(m => m[1]).filter(x => x !== 'id'));
let files = process.argv.slice(2);
if (!files.length) files = fs.readdirSync(path.join(ROOT, 'src/content')).filter(f => f.endsWith('.js')).map(f => 'src/content/' + f);
let errors = 0, warns = 0;
const E = (w, m) => { errors++; console.log('  ERROR', w, m); };
const W = (w, m) => { warns++; console.log('  warn ', w, m); };
const allIds = new Set();
let tot = { lessons: 0, cards: 0, q: 0, ex: 0 };
for (const f of files) {
  const before = G.units.length;
  try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }); }
  catch (e) { E(f, 'LOAD FAIL: ' + e.message); continue; }
  const units = G.units.slice(before);
  if (!units.length) { E(f, 'no registerUnit call'); continue; }
  for (const u of units) {
    console.log(f, '->', u.id, u.title, 'lessons:', (u.lessons || []).length);
    ['id', 'book', 'order', 'title', 'icon', 'color', 'lessons'].forEach(k => { if (u[k] == null) E(u.id, 'unit missing ' + k); });
    for (const L of u.lessons || []) {
      tot.lessons++;
      const w = L.id;
      if (allIds.has(L.id)) E(w, 'duplicate lesson id'); allIds.add(L.id);
      ['id', 'title', 'icon', 'intro', 'cards', 'questions', 'explain'].forEach(k => { if (L[k] == null) E(w, 'lesson missing ' + k); });
      (L.anims || []).forEach(a => { if (!animIds.has(a.id)) E(w, 'unknown anim ' + a.id); });
      const cardIds = new Set();
      (L.cards || []).forEach(c => {
        tot.cards++;
        if (!c.id || !c.title || !c.text) E(w, 'card missing fields ' + JSON.stringify(c).slice(0, 60));
        if (allIds.has(c.id)) E(w, 'duplicate card id ' + c.id); allIds.add(c.id); cardIds.add(c.id);
        if (c.anim && !animIds.has(c.anim.id)) E(w, 'card unknown anim ' + c.anim.id);
      });
      const per = {};
      (L.questions || []).forEach((q, i) => {
        tot.q++;
        const qw = w + ' q' + i + '(' + q.type + ')';
        if (!cardIds.has(q.k)) E(qw, 'k not a card of this lesson: ' + q.k);
        (per[q.k] = per[q.k] || { n: 0, t: new Set() }).n++; per[q.k].t.add(q.type);
        if (!q.q) E(qw, 'missing q');
        if (!q.explain) W(qw, 'missing explain');
        switch (q.type) {
          case 'choice': if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4) E(qw, 'options 2-4'); else if (!(q.answer >= 0 && q.answer < q.options.length)) E(qw, 'bad answer index'); break;
          case 'multi': if (!Array.isArray(q.options) || !Array.isArray(q.answer) || !q.answer.length || q.answer.some(a => !(a >= 0 && a < q.options.length))) E(qw, 'bad multi'); break;
          case 'tf': if (typeof q.answer !== 'boolean') E(qw, 'tf answer must be boolean'); break;
          case 'fill': {
            const n = (q.q.match(/___/g) || []).length;
            if (!Array.isArray(q.answers) || n !== q.answers.length) E(qw, 'blank count ' + n + ' != answers ' + (q.answers || []).length);
            else if (!Array.isArray(q.pool)) E(qw, 'missing pool');
            else { const pool = q.pool.slice(); q.answers.forEach(a => { const j = pool.indexOf(a); if (j < 0) E(qw, 'answer not in pool: ' + a); else pool.splice(j, 1); }); }
            break;
          }
          case 'match': if (!Array.isArray(q.pairs) || q.pairs.length < 2 || q.pairs.length > 6) E(qw, 'pairs 2-6'); else { const ls = q.pairs.map(p => p[0]), rs = q.pairs.map(p => p[1]); if (new Set(ls).size !== ls.length || new Set(rs).size !== rs.length) E(qw, 'duplicate match side'); } break;
          case 'sort': if (!Array.isArray(q.buckets) || !Array.isArray(q.items) || q.items.some(it => !(it[1] >= 0 && it[1] < q.buckets.length))) E(qw, 'bad sort'); break;
          case 'order': if (!Array.isArray(q.items) || q.items.length < 3) E(qw, 'order needs >=3'); break;
          case 'map':
            if (!['world', 'china'].includes(q.map)) E(qw, 'bad map');
            else if (!q.target) E(qw, 'no target');
            else if (q.target.codes) q.target.codes.forEach(c => { if (!(q.map === 'world' ? worldIds : chinaIds).has(c)) E(qw, 'unknown code ' + c); });
            else if (!Array.isArray(q.target.point)) E(qw, 'target needs codes or point');
            break;
          default: E(qw, 'unknown type');
        }
        if (q.showMap && q.showMap.highlight) q.showMap.highlight.forEach(c => { if (!(q.showMap.map === 'world' ? worldIds : chinaIds).has(c)) E(qw, 'showMap unknown code ' + c); });
        if (q.chart && q.chart.type === 'climate' && ((q.chart.temp || []).length !== 12 || (q.chart.rain || []).length !== 12)) E(qw, 'climate chart needs 12+12');
      });
      (L.cards || []).forEach(c => { const p = per[c.id]; if (!p) E(w, 'card has no questions: ' + c.id); else { if (p.n < 3) W(w, 'card <3 questions: ' + c.id + ' (' + p.n + ')'); if (p.t.size < 2) W(w, 'card <2 types: ' + c.id); } });
      (L.explain || []).forEach(x => { tot.ex++; if (!x.q || !Array.isArray(x.points) || !x.points.length) E(w, 'bad explain'); });
      if (!(L.explain || []).length) W(w, 'no explain items');
    }
  }
}
console.log('\nTOTAL', JSON.stringify(tot), 'errors:', errors, 'warnings:', warns);
process.exit(errors ? 1 : 0);
