// 위키백과 문서의 대표 사진을 내려받아 public/img/c/<나라>/<항목>.jpg 로 저장하고
// 출처·저작자·라이선스를 public/credits.json 에 기록합니다.
// 사용: node tools/fetch-photos.mjs [--force id/item ...]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { COUNTRIES, allItems } from '../public/js/data.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/img/c');
const CREDITS = path.join(ROOT, 'public/credits.json');
const OVERRIDES = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/photo-overrides.json'), 'utf8'));
const UA = 'WorldTourClassroomApp/1.0 (elementary school education project; static photo bundle)';
const CACHE = path.join(ROOT, 'tools/.api-cache.json');
const apiCache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const force = new Set(process.argv.slice(2).filter((a) => !a.startsWith('--')));

async function api(host, params) {
  const url = `https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', ...params });
  if (apiCache[url]) return apiCache[url];
  for (let i = 0; i < 60; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } }).catch(() => null);
    if (r?.ok) { const j = await r.json(); apiCache[url] = j; fs.writeFileSync(CACHE, JSON.stringify(apiCache)); return j; }
    await sleep(11000);
  }
  throw new Error('api failed ' + url);
}

const credits = fs.existsSync(CREDITS) ? JSON.parse(fs.readFileSync(CREDITS, 'utf8')) : {};
const jobs = [];
for (const c of COUNTRIES) for (const it of allItems(c)) {
  const key = `${c.id}/${it.id}`;
  const dest = path.join(OUT, c.id, it.id + '.jpg');
  if (fs.existsSync(dest) && credits[key] && !force.has(key)) continue;
  jobs.push({ key, dest, wiki: it.wiki, file: OVERRIDES[key] });
}
console.log('to fetch:', jobs.length);

// 1) 문서 대표 이미지 파일명 찾기
const byHost = {};
for (const j of jobs) {
  if (j.file) continue;
  const m = j.wiki.match(/^([a-z]{2}):(.*)$/);
  j.host = (m ? m[1] : 'en') + '.wikipedia.org';
  j.title = m ? m[2] : j.wiki;
  (byHost[j.host] ||= []).push(j);
}
for (const [host, list] of Object.entries(byHost)) {
  for (let i = 0; i < list.length; i += 40) {
    const chunk = list.slice(i, i + 40);
    const d = await api(host, { action: 'query', prop: 'pageimages', piprop: 'name', pilimit: '50', redirects: '1', titles: chunk.map((j) => j.title).join('|') });
    const map = {};
    for (const n of d.query.normalized || []) map[n.from] = n.to;
    for (const n of d.query.redirects || []) map[n.from] = n.to;
    const pages = Object.fromEntries(d.query.pages.map((p) => [p.title, p]));
    for (const j of chunk) {
      let t = j.title; for (let k = 0; k < 3 && map[t]; k++) t = map[t];
      j.file = pages[t]?.pageimage;
      if (!j.file) console.log('NO IMAGE:', j.key, j.wiki);
    }
    await sleep(1500);
  }
}

// 2) 파일 정보(썸네일 URL, 저작자, 라이선스)
const withFile = jobs.filter((j) => j.file);
for (let i = 0; i < withFile.length; i += 40) {
  const chunk = withFile.slice(i, i + 40);
  const d = await api('en.wikipedia.org', {
    action: 'query', prop: 'imageinfo', iiprop: 'url|extmetadata|mime', iiurlwidth: '960',
    iiextmetadatafilter: 'Artist|LicenseShortName|Credit', redirects: '1', titles: chunk.map((j) => 'File:' + j.file.replace(/_/g, ' ')).join('|'),
  });
  const norm = {};
  for (const n of d.query.normalized || []) norm[n.from] = n.to;
  const redir = {};
  for (const n of d.query.redirects || []) redir[n.from] = n.to;
  const pages = Object.fromEntries(d.query.pages.map((p) => [p.title, p]));
  for (const j of chunk) {
    const t0 = 'File:' + j.file.replace(/_/g, ' ');
    const t1 = norm[t0] || t0; const p = pages[redir[t1] || t1];
    if (redir[t1]) j.file = redir[t1].replace(/^File:/, '');
    const ii = p?.imageinfo?.[0];
    if (!ii) { console.log('NO INFO (not on commons?):', j.key, j.file); continue; }
    j.thumb = ii.thumburl.replace('//thumb.wikimedia.org/', '//upload.wikimedia.org/').split('?')[0]; j.mime = ii.mime;
    const strip = (s) => (s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);
    j.credit = {
      file: j.file.replace(/_/g, ' '),
      author: strip(ii.extmetadata?.Artist?.value) || strip(ii.extmetadata?.Credit?.value) || 'Wikimedia Commons',
      license: strip(ii.extmetadata?.LicenseShortName?.value) || '',
      source: ii.descriptionurl,
    };
  }
  await sleep(1500);
}

// 3) 내려받기 → JPEG 로 통일
for (const j of withFile) {
  if (!j.thumb) continue;
  fs.mkdirSync(path.dirname(j.dest), { recursive: true });
  let ok = false;
  for (let i = 0; i < 30 && !ok; i++) {
    // thumb.php 경로가 가장 안정적이고, 안 되면 원래 썸네일 주소로 받는다
    const viaPhp = 'https://en.wikipedia.org/w/thumb.php?' + new URLSearchParams({ f: j.credit.file.replace(/ /g, '_'), width: '960' });
    const r = await fetch(i % 2 === 0 ? viaPhp : j.thumb, { headers: { 'User-Agent': UA } }).catch(() => null);
    if (r?.ok && (r.headers.get('content-type') || '').startsWith('image/')) {
      const tmp = j.dest + '.tmp';
      fs.writeFileSync(tmp, Buffer.from(await r.arrayBuffer()));
      execFileSync('convert', [tmp + '[0]', '-auto-orient', '-background', 'white', '-flatten', '-resize', '960x960>', '-strip', '-quality', '80', j.dest]);
      fs.unlinkSync(tmp);
      ok = true;
    } else await sleep(i % 2 === 0 ? 500 : 11000);
  }
  if (ok) { credits[j.key] = j.credit; console.log('ok', j.key, '<=', j.credit.file); }
  else console.log('DOWNLOAD FAILED:', j.key, j.thumb);
  fs.writeFileSync(CREDITS, JSON.stringify(credits, null, 1));
  await sleep(400);
}
