import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const jsBundle = await esbuild.build({
  entryPoints: [path.join(root, 'ui', 'app.js')],
  bundle: true,
  minify: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2022'],
  write: false,
});

const rawCss = fs.readFileSync(path.join(root, 'ui', 'styles.css'), 'utf8');
const cssMin = esbuild.transformSync(rawCss, { loader: 'css', minify: true });

const safeJs = jsBundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const safeCss = cssMin.code.replace(/<\/style/gi, '<\\/style');

const html = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Antigravity Cockpit</title>
  <style>${safeCss}</style>
</head>
<body>
  <div id="app"></div>
  <script type="module">${safeJs}</script>
</body>
</html>
`;

const distDir = path.join(root, 'dist');
fs.mkdirSync(distDir, { recursive: true });
const outPath = path.join(distDir, 'app.html');
fs.writeFileSync(outPath, html, 'utf8');
console.log(`Built ${outPath} (${(Buffer.byteLength(html, 'utf8') / 1024).toFixed(1)} KB)`);
