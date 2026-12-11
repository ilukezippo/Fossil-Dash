// Builds the single-file game from src/: every script, style, font and 3D model inlined.
//   www/index.html               offline build for the desktop and Android apps (three.js embedded)
//   dist-web/fossil-arcade.html  web build (three.js from the jsDelivr CDN)
//   docs/play/index.html         the same web build, served by GitHub Pages
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = p => readFileSync(join(root, 'src', p), 'utf8');
const THREE_VER = JSON.parse(readFileSync(join(root, 'node_modules/three/package.json'), 'utf8')).version;
const safe = js => js.replace(/<\/script/gi, '<\\/script');

let page = src('index.html');
// styles (fonts become data URIs)
page = page.replace(/<link rel="stylesheet" href="([^"]+)">\n?/g, (_, f) => {
  let css = src(f).replace(/url\(fonts\/([^)]+)\)/g, (_, font) => `url(data:font/woff2;base64,${readFileSync(join(root, 'src/fonts', font)).toString('base64')})`);
  return `<style>\n${css}</style>\n`;
});
// game scripts, in the order listed
page = page.replace(/<!--SCRIPTS-->([\s\S]*?)<!--\/SCRIPTS-->/, (_, list) =>
  [...list.matchAll(/<script src="([^"]+)"><\/script>/g)].map(([, p]) => `<script>\n/* ${p} */\n${safe(src(p))}\n</script>`).join('\n'));

// (replacer functions, because three.min.js contains `$&`, which a replacement string would expand)
const offline = page.replace(/<!--THREE-->[\s\S]*?<!--\/THREE-->/, () => `<script>${safe(readFileSync(join(root, 'node_modules/three/build/three.min.js'), 'utf8'))}</script>`);
const web = page.replace(/<!--THREE-->[\s\S]*?<!--\/THREE-->/, () => `<script src="https://cdn.jsdelivr.net/npm/three@${THREE_VER}/build/three.min.js"></script>`);
const out = (p, s) => { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), s); console.log(p, Math.round(s.length / 1024), 'KB'); };
out('www/index.html', offline);
out('dist-web/fossil-arcade.html', web);
out('docs/play/index.html', web);
