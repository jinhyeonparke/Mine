// 사용법: node tools/build.mjs        (배포용)
//        node tools/build.mjs --emu  (에뮬레이터 시험용, public-emu 에 만들어짐)
import * as esbuild from 'esbuild';
import fs from 'node:fs';
const emu = process.argv.includes('--emu');
const out = emu ? 'public-emu' : 'public';
fs.rmSync(`${out}/assets`, { recursive: true, force: true });
fs.mkdirSync(`${out}/assets`, { recursive: true });
const r = await esbuild.build({
  entryPoints: ['src/main.js', 'src/style.css'], bundle: true, splitting: true, format: 'esm', minify: true,
  target: ['es2020'], outdir: `${out}/assets`, entryNames: '[name]-[hash]', chunkNames: 'c-[hash]',
  metafile: true, define: { __EMU__: String(emu) }, legalComments: 'none',
});
const outs = Object.keys(r.metafile.outputs);
const js = outs.find((f) => /main-.*\.js$/.test(f)).split('/').pop();
const css = outs.find((f) => /style-.*\.css$/.test(f)).split('/').pop();
fs.writeFileSync(`${out}/index.html`, fs.readFileSync('src/index.html', 'utf8').replace('__JS__', js).replace('__CSS__', css));
if (emu) fs.copyFileSync('public/firebase-config.js', `${out}/firebase-config.js`);
for (const [f, o] of Object.entries(r.metafile.outputs)) if (!f.endsWith('.map')) console.log(String(o.bytes).padStart(8), f);
