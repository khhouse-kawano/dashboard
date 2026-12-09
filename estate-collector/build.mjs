// 拡張機能のビルド。dist/ をそのまま「パッケージ化されていない拡張機能」として読み込める。
//   node build.mjs        … dist/ を作る
//   node build.mjs --zip  … dist/ を作り、配る用の estate-collector-<版>.zip も作る
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');

await build({
  entryPoints: {
    background: 'src/background.ts',
    listing: 'src/content/listing.ts',
    dashboardToken: 'src/content/dashboardToken.ts',
    popup: 'src/popup/popup.ts',
  },
  bundle: true,
  format: 'iife',
  target: 'chrome120',
  outdir: 'dist',
  logLevel: 'info',
});
copyFileSync('static/manifest.json', 'dist/manifest.json');
copyFileSync('static/popup.html', 'dist/popup.html');

if (process.argv.includes('--zip')) {
  const { version } = JSON.parse(readFileSync('static/manifest.json', 'utf8'));
  const zip = `estate-collector-${version}.zip`;
  rmSync(zip, { force: true });
  execFileSync('tar', ['-a', '-c', '-f', zip, '-C', 'dist', '.']);
  console.log(`${zip} を作りました`);
}
