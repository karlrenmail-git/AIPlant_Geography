// Generates src/data/maps.js from downloaded sources. Run: node tools/gen_maps.js (from tools dir or root)
const fs = require('fs'), path = require('path');
const mapshaper = require('mapshaper');
const T = __dirname;

const PROV = {
  '北京':['京','北京'],'天津':['津','天津'],'河北':['冀','石家庄'],'山西':['晋','太原'],'内蒙古':['蒙','呼和浩特'],
  '辽宁':['辽','沈阳'],'吉林':['吉','长春'],'黑龙江':['黑','哈尔滨'],'上海':['沪','上海'],'江苏':['苏','南京'],
  '浙江':['浙','杭州'],'安徽':['皖','合肥'],'福建':['闽','福州'],'江西':['赣','南昌'],'山东':['鲁','济南'],
  '河南':['豫','郑州'],'湖北':['鄂','武汉'],'湖南':['湘','长沙'],'广东':['粤','广州'],'广西':['桂','南宁'],
  '海南':['琼','海口'],'重庆':['渝','重庆'],'四川':['川','成都'],'贵州':['贵','贵阳'],'云南':['云','昆明'],
  '西藏':['藏','拉萨'],'陕西':['陕','西安'],'甘肃':['甘','兰州'],'青海':['青','西宁'],'宁夏':['宁','银川'],
  '新疆':['新','乌鲁木齐'],'香港':['港','香港'],'澳门':['澳','澳门'],'台湾':['台','台北']
};
function shortName(n){ return n.replace(/(壮族自治区|回族自治区|维吾尔自治区|特别行政区|自治区|省|市)$/,''); }

async function run(cmd, input){ return await mapshaper.applyCommands(cmd, input); }

function q(v){ return Math.round(v*100)/100; }
function ringsOf(geom){
  const out=[];
  if(!geom) return out;
  const polys = geom.type==='Polygon'?[geom.coordinates]: geom.type==='MultiPolygon'?geom.coordinates:[];
  polys.forEach(p=>p.forEach(r=>{ const flat=[]; let pl=null,pa=null; r.forEach(c=>{const a=q(c[0]),b=q(c[1]); if(a!==pl||b!==pa){flat.push(a,b);pl=a;pa=b;}}); if(flat.length>=6) out.push(flat); }));
  return out;
}
function bboxCenter(rings){ // area-weighted centroid of largest ring
  let best=null,ba=0;
  rings.forEach(r=>{ let a=0; for(let i=0;i<r.length-2;i+=2){a+=r[i]*r[i+3]-r[i+2]*r[i+1];} a=Math.abs(a); if(a>ba){ba=a;best=r;} });
  if(!best) return [0,0];
  let A=0,cx=0,cy=0; for(let i=0;i<best.length-2;i+=2){const f=best[i]*best[i+3]-best[i+2]*best[i+1];A+=f;cx+=(best[i]+best[i+2])*f;cy+=(best[i+1]+best[i+3])*f;}
  A/=2; return [q(cx/(6*A)),q(cy/(6*A))];
}

(async()=>{
  // ---------- China provinces ----------
  const chinaFull = JSON.parse(fs.readFileSync(path.join(T,'china_full.json'),'utf8'));
  const provFeats = chinaFull.features.filter(f=>f.properties.adcode!=='100000_JD');
  const jd = chinaFull.features.find(f=>f.properties.adcode==='100000_JD');
  let out = await run('-i in.json -simplify visvalingam 6% keep-shapes -o out.json format=geojson', {'in.json': JSON.stringify({type:'FeatureCollection',features:provFeats})});
  const provS = JSON.parse(out['out.json']).features;
  const china = provS.map(f=>{
    const full=f.properties.name, id=shortName(full);
    const rings=ringsOf(f.geometry).filter(r=>{ // drop tiny islets except for small provinces
      if(['香港','澳门','海南','台湾','上海'].includes(id)) return true;
      let a=0; for(let i=0;i<r.length-2;i+=2){a+=r[i]*r[i+3]-r[i+2]*r[i+1];} return Math.abs(a)/2>0.02; });
    const c = f.properties.centroid || bboxCenter(rings);
    return {id, full, abbr:PROV[id][0], capital:PROV[id][1], rings, center:[q(c[0]),q(c[1])], capitalLonLat: f.properties.center.map(q)};
  });
  // Nine-dash line: keep as lines (polygon outlines of small dashes)
  const chinaLines = ringsOf(jd.geometry);

  // ---------- World ----------
  const ne = JSON.parse(fs.readFileSync(path.join(T,'ne50.geojson'),'utf8'));
  const feats = ne.features.filter(f=>!['TWN','CHN'].includes(f.properties.ADM0_A3) && f.properties.ADM0_A3!=='ATA' || f.properties.ADM0_A3==='ATA');
  const worldFeats = feats.filter(f=>!['TWN','CHN'].includes(f.properties.ADM0_A3)).map(f=>({type:'Feature',properties:{id:f.properties.ADM0_A3==='SDS'?'SSD':f.properties.ISO_A3!=='-99'?f.properties.ISO_A3:f.properties.ADM0_A3, cn:f.properties.NAME_ZH, en:f.properties.NAME},geometry:f.geometry}));
  // China outline from DataV (includes Taiwan & South China Sea islands)
  const chinaOutline = JSON.parse(fs.readFileSync(path.join(T,'china_outline.json'),'utf8'));
  worldFeats.push({type:'Feature',properties:{id:'CHN',cn:'中国',en:'China'},geometry:chinaOutline.features[0].geometry});
  out = await run('-i in.json -simplify visvalingam 8% keep-shapes -o out.json format=geojson', {'in.json': JSON.stringify({type:'FeatureCollection',features:worldFeats})});
  const worldS = JSON.parse(out['out.json']).features;
  const fixCn = {'中华人民共和国':'中国','美利坚合众国':'美国','俄罗斯联邦':'俄罗斯','大不列颠及北爱尔兰联合王国':'英国','大韩民国':'韩国','朝鲜民主主义人民共和国':'朝鲜','刚果民主共和国':'刚果（金）','刚果共和国':'刚果（布）'};
  const REMAP={SOL:['SOM','索马里'],KOS:['SRB','塞尔维亚'],CYN:['CYP','塞浦路斯']};
  const DROP=['KAS','HKG','MAC','IOA','ATC'];
  const world = worldS.map(f=>{
    let rings=ringsOf(f.geometry).filter(r=>{let a=0; for(let i=0;i<r.length-2;i+=2){a+=r[i]*r[i+3]-r[i+2]*r[i+1];} return Math.abs(a)/2>0.05 || f.properties.id==='CHN';});
    if(!rings.length) rings=ringsOf(f.geometry);
    let cn=f.properties.cn||f.properties.en; cn=fixCn[cn]||cn; let id=f.properties.id;
    if(REMAP[id]){cn=REMAP[id][1];id=REMAP[id][0];}
    return {id, cn, en:f.properties.en, rings, center:bboxCenter(rings)};
  }).filter(f=>f.rings.length && !DROP.includes(f.id));
  // manual centers for multi-part countries
  const C={USA:[-98,39],RUS:[95,62],CAN:[-100,58],FRA:[2.5,46.5],NOR:[9,61],CHN:[104,35],IDN:[115,-2],AUS:[134,-25],JPN:[138,36],GBR:[-2,53],NZL:[172,-42],PHL:[122,12],MYS:[102.5,4],CHL:[-71,-33],DNK:[9.5,56]};
  world.forEach(f=>{ if(C[f.id]) f.center=C[f.id]; });

  const js = '(function(){var G=window.GEO=window.GEO||{};G.mapData={world:'+JSON.stringify(world)+',china:'+JSON.stringify(china)+',chinaLines:'+JSON.stringify(chinaLines)+'};})();\n';
  const dst = path.join(T,'..','src','data'); fs.mkdirSync(dst,{recursive:true});
  fs.writeFileSync(path.join(dst,'maps.js'), js);
  console.log('world',world.length,'china',china.length,'size',(js.length/1024).toFixed(0)+'KB');
  fs.writeFileSync(path.join(T,'world_codes.txt'), world.map(f=>f.id+' '+f.cn).join('\n'));
})();
