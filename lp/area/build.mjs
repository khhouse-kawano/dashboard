// v2.2.377 エリア別LP のビルド。src/ の原稿から dist/area/<エリア>/index.html と dist/area/assets/ を作る。
//   使い方：node lp/area/build.mjs  → lp/area/dist/area/ の中身を kh-house.jp/area/ にアップロードする。
// ⚠️ エリアで変わるのは body の data-area とタイトル・説明文だけ（実績と店舗は assets/area.js がエリアから決める）。
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, 'src');
const out = join(here, 'dist', 'area');

const AREAS = {
  kagoshima: '鹿児島県',
  miyazaki: '宮崎県',
  kumamoto: '熊本県',
  oita: '大分県',
};

const build = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
rmSync(join(here, 'dist'), { recursive: true, force: true });
const template = readFileSync(join(src, 'index.html'), 'utf8');
for (const [area, pref] of Object.entries(AREAS)) {
  const html = template
    .replaceAll('{{AREA}}', area)
    .replaceAll('{{TITLE}}', `${pref}で注文住宅を建てるなら｜鹿児島・宮崎 着工棟数No.1｜【公式】国分ハウジング`)
    .replaceAll('{{DESCRIPTION}}', `${pref}で家づくりをお考えの方へ。鹿児島・宮崎 着工棟数No.1の国分ハウジング。平屋・2階建て・Fit のラインナップ、高性能な標準仕様、オーナー様の声、モデルハウスの来場予約。`)
    .replaceAll('{{BUILD}}', build);
  if (/{{[A-Z]+}}/.test(html)) throw new Error('置き換え忘れ: ' + html.match(/{{[A-Z]+}}/)[0]);
  mkdirSync(join(out, area), { recursive: true });
  writeFileSync(join(out, area, 'index.html'), html);
}
mkdirSync(join(out, 'assets'), { recursive: true });
for (const f of readdirSync(join(src, 'assets'))) copyFileSync(join(src, 'assets', f), join(out, 'assets', f));
console.log(`built ${Object.keys(AREAS).length} areas → ${out}（版 ${build}）`);
