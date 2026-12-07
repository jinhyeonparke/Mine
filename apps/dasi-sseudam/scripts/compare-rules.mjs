// 새 규칙 파일에서 기존 부분(맨 위 잠금 + 기존 앱)이 원본과 한 글자도 다르지 않은지 확인한다.
import fs from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
const a = JSON.parse(fs.readFileSync('rules/shared-rules.original.json', 'utf8')).rules;
const b = JSON.parse(fs.readFileSync('rules/shared-rules.json', 'utf8')).rules;
let ok = true;
const check = (name, x, y) => { const same = isDeepStrictEqual(x, y) && JSON.stringify(x) === JSON.stringify(y); console.log(`${same ? '✅ 같음' : '❌ 다름'}  ${name}`); ok &&= same; };
check('맨 위 .read', a['.read'], b['.read']);
check('맨 위 .write', a['.write'], b['.write']);
check('rules 최상위 키 목록', Object.keys(a), Object.keys(b));
for (const k of Object.keys(a.apps)) check(`apps/${k}`, a.apps[k], b.apps[k]);
const added = Object.keys(b.apps).filter(k => !(k in a.apps));
console.log('새로 추가된 앱:', added.join(', '));
check('추가된 앱이 dasi-sseudam 하나뿐', added, ['dasi-sseudam']);
check('기존 앱 순서 유지', Object.keys(a.apps), Object.keys(b.apps).slice(0, Object.keys(a.apps).length));
process.exit(ok ? 0 : 1);
