// يفحص الروابط الداخلية في dist/ ويتأكد من عدم وجود style/script مضمّن (متوافق مع CSP).
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const dist = new URL('../dist', import.meta.url).pathname;
const files = []; (function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(p); } })(dist);
let bad = 0;
for (const f of files.filter((x) => x.endsWith('.html'))) {
  const h = readFileSync(f, 'utf8');
  for (const m of h.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    const t = m[1]; const p = join(dist, t.endsWith('/') ? t + 'index.html' : t);
    if (!existsSync(p)) { console.error('رابط مكسور', f.replace(dist, ''), '→', t); bad++; }
  }
  if (/\sstyle=|<style|<script(?![^>]*\ssrc=)[^>]*>[^<]/.test(h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, ''))) { console.error('كود مضمّن مخالف لـ CSP:', f.replace(dist, '')); bad++; }
}
console.log(bad ? `✗ ${bad} مشكلة` : `✓ ${files.length} ملفًا سليمة`);
process.exit(bad ? 1 : 0);
