// 후보 사진 검색: node tools/search-photos.mjs <queries.json> <outdir>
import fs from 'node:fs'; import path from 'node:path';
const [qfile, out] = process.argv.slice(2);
const Q = JSON.parse(fs.readFileSync(qfile, 'utf8'));
const UA = 'WorldTourClassroomApp/1.0 (elementary school education project; static photo bundle)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, bin) {
  for (let i = 0; i < 80; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } }).catch(() => null);
    if (r?.ok) return bin ? Buffer.from(await r.arrayBuffer()) : r.json();
    await sleep(bin ? 1500 : 6000);
  }
}
fs.mkdirSync(out, { recursive: true });
const res = {};
for (const [key, q] of Object.entries(Q)) {
  const d = await get('https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', list: 'search', srnamespace: '6', srlimit: '6', srsearch: q + ' filetype:bitmap -fileres:<500' }));
  res[key] = (d?.query?.search || []).map((s) => s.title.replace(/^File:/, ''));
  let n = 0;
  for (const f of res[key]) {
    const b = await get('https://commons.wikimedia.org/w/thumb.php?' + new URLSearchParams({ f: f.replace(/ /g, '_'), width: '330' }), true);
    if (b) fs.writeFileSync(path.join(out, `${key.replace('/', '_')}_${n}.jpg`), b);
    n++;
  }
  console.log(key, JSON.stringify(res[key]));
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(res, null, 1));
}
