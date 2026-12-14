// Ensambla src/ en un único index.html y actualiza la caché del service worker.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8');
const concat = (dir, ext) =>
  readdirSync(join(root, dir)).filter((f) => f.endsWith(ext)).sort().map((f) => read(join(dir, f))).join('');

const template = read('src/template.html');
for (const m of ['<!--@STYLE-->\n', '<!--@SCRIPT-->\n']) {
  if (!template.includes(m)) throw new Error('Falta el marcador ' + m.trim() + ' en src/template.html');
}
// Reemplazo con función para que "$" en el código no se interprete como patrón.
// Quita comentarios de CSS y líneas que son solo comentario en JS (ahorra ~35 KB; el tope es 1.6 MB).
const lean = (css, js) => [css.replace(/\/\*[\s\S]*?\*\//g, ''), js.replace(/^[ \t]*(\/\*.*\*\/|\/\/.*)[ \t]*\r?\n/gm, '')];
const [css, js] = lean(concat('src/styles', '.css'), concat('src/js', '.js'));
const html = template
  .replace('<!--@STYLE-->\n', () => css)
  .replace('<!--@SCRIPT-->\n', () => js);
writeFileSync(join(root, 'index.html'), html);

const hash = createHash('sha256').update(html).digest('hex').slice(0, 8);
const sw = read('sw.js');
const sw2 = sw.replace(/const CACHE = 'codequest-[^']*';/, `const CACHE = 'codequest-v7-${hash}';`);
if (sw2 === sw && !sw.includes(`codequest-v7-${hash}`)) throw new Error('No se encontró const CACHE en sw.js');
writeFileSync(join(root, 'sw.js'), sw2);
console.log(`index.html (${html.length} bytes), cache codequest-v7-${hash}`);
