// v2.2.377 エリア別LP のビルド。src/ の原稿から dist/area/<エリア>/index.html と dist/area/assets/ を作る。
//   使い方：node lp/area/build.mjs  → lp/area/dist/area/ の中身を kh-house.jp/area/ にアップロードする。
//   v2.2.378 店舗・モデルハウスの地図を Google マップにするときは、Dashboard と同じキーを環境変数 LP_GOOGLE_MAPS_KEY に入れてビルドする
//     （例：LP_GOOGLE_MAPS_KEY=キー node lp/area/build.mjs）。⚠️ キーはリポジトリに書かない（dist はコミットしない）。
//     ⚠️ Google Cloud のキーの「ウェブサイトの制限」に https://kh-house.jp/* を足すこと。キーが無いときの地図は Leaflet ＋ 地理院タイル。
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

const gmapsKey = (process.env.LP_GOOGLE_MAPS_KEY || '').trim();
if (gmapsKey !== '' && !/^[A-Za-z0-9_-]+$/.test(gmapsKey)) throw new Error('LP_GOOGLE_MAPS_KEY の形が正しくありません');
const build = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
rmSync(join(here, 'dist'), { recursive: true, force: true });
const template = readFileSync(join(src, 'index.html'), 'utf8');
for (const [area, pref] of Object.entries(AREAS)) {
  const html = template
    .replaceAll('{{AREA}}', area)
    .replaceAll('{{AREA_EN}}', area.toUpperCase())
    .replaceAll('{{AREA_SHORT}}', pref.replace(/県$/, ''))
    .replaceAll('{{PREF}}', pref)
    .replaceAll('{{TITLE}}', `${pref}で注文住宅を建てるなら｜鹿児島・宮崎 着工棟数No.1｜【公式】国分ハウジング`)
    .replaceAll('{{DESCRIPTION}}', `${pref}で家づくりをお考えの方へ。鹿児島・宮崎 着工棟数No.1の国分ハウジング。平屋・2階建て・Fit のラインナップ、高性能な標準仕様、オーナー様の声、お近くの店舗への来場予約。`)
    .replaceAll('{{BUILD}}', build)
    .replaceAll('{{GMAPS_KEY}}', gmapsKey);
  if (/{{[A-Z]+}}/.test(html)) throw new Error('置き換え忘れ: ' + html.match(/{{[A-Z]+}}/)[0]);
  mkdirSync(join(out, area), { recursive: true });
  writeFileSync(join(out, area, 'index.html'), html);
}
mkdirSync(join(out, 'assets'), { recursive: true });
for (const f of readdirSync(join(src, 'assets'))) copyFileSync(join(src, 'assets', f), join(out, 'assets', f));
console.log(`built ${Object.keys(AREAS).length} areas → ${out}（版 ${build}・地図 ${gmapsKey ? 'Google マップ' : 'Leaflet＋地理院タイル'}）`);
