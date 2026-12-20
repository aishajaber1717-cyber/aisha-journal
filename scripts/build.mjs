// مولّد الموقع: يقرأ content/ ويكتب dist/. بلا أي اعتمادات خارجية.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { renderMarkdown, parseFrontmatter, readingTime, normAr, esc } from './lib/markdown.mjs';
import * as T from './lib/templates.mjs';

const root = new URL('..', import.meta.url).pathname;
const R = (...p) => join(root, ...p);
const cfg = JSON.parse(readFileSync(R('site.config.json'), 'utf8'));
const base = cfg.siteUrl.replace(/\/$/, '');
const dist = R('dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

const fmt = new Intl.DateTimeFormat('ar-u-nu-latn-ca-gregory', { dateStyle: 'long', timeZone: 'Asia/Riyadh' });
const catName = Object.fromEntries(cfg.categories.map((c) => [c.slug, c.name]));
const write = (path, html) => {
  const out = path.endsWith('.html') || /\.\w+$/.test(path) ? join(dist, path) : join(dist, path, 'index.html');
  mkdirSync(join(out, '..'), { recursive: true });
  writeFileSync(out, html);
};

// المقالات
const posts = readdirSync(R('content/posts')).filter((f) => f.endsWith('.md')).map((f) => {
  const { data, body } = parseFrontmatter(readFileSync(R('content/posts', f), 'utf8'));
  const guest = data.type === 'guest';
  for (const k of ['title', 'slug', 'date']) if (!data[k]) throw new Error(`${f}: الحقل ${k} مفقود`);
  if (guest) { if (!data.author) throw new Error(`${f}: مقال مساحة الأصدقاء يحتاج حقل author`); data.category = 'friends'; }
  else { if (!data.category) throw new Error(`${f}: الحقل category مفقود`); if (!catName[data.category]) throw new Error(`${f}: تصنيف غير معروف ${data.category}`); }
  let md = body.trim();
  // إن بدأ المتن بنفس صورة الغلاف فاعرضها غلافًا فقط
  if (data.image) { const first = md.split(/\n{2,}/)[0]; if (first.trim() === `![](${data.image})`) md = md.split(/\n{2,}/).slice(1).join('\n\n'); }
  return {
    ...data, md, html: renderMarkdown(md), reading: readingTime(md),
    dateText: fmt.format(new Date(data.date)), guest, categoryName: guest ? 'مساحة الأصدقاء' : catName[data.category],
    search: normAr(`${data.title} ${data.excerpt || ''} ${data.author || ''} ${guest ? 'مساحة الأصدقاء' : catName[data.category]}`),
  };
}).sort((a, b) => b.date.localeCompare(a.date));
const own = posts.filter((p) => !p.guest), guests = posts.filter((p) => p.guest);
const byslug = Object.fromEntries(posts.map((p) => [p.slug, p]));
const comments = existsSync(R('content/comments.json')) ? JSON.parse(readFileSync(R('content/comments.json'), 'utf8')) : [];
for (const c of comments) if (!byslug[c.post]) throw new Error(`تعليق ${c.id} على مقال غير موجود: ${c.post}`);

// رقم نسخة للأنماط والسكربتات يتغير بتغيّر محتواها، فلا يبقى المتصفح على نسخة قديمة
T.setAssetVersion(createHash('md5').update(['css/main.css', 'js/main.js', 'js/theme.js'].map((f) => readFileSync(R('src/assets', f))).join('')).digest('hex').slice(0, 8));
const page = (path, o) => write(path, T.layout({ cfg, path, ...o }));

page('/', { body: T.home({ cfg, posts: own, guests, allPosts: posts, comments, byslug }), nav: '/',
  jsonld: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.name, url: base, inLanguage: 'ar' }) });
page('/articles/', { title: 'المقالات', desc: 'كل مقالات عائشة، مع بحث وتصفية.', body: T.archive({ cfg, posts }), nav: '/articles/' });
page('/friends/', { title: 'مساحة الأصدقاء', desc: 'نصوص كتبها أصدقاء المجلة.', body: T.friends({ guests }), nav: '/friends/' });
page('/write/', { title: 'اكتب معنا', desc: 'شاركينا نصك في مساحة الأصدقاء.', body: T.write({ cfg }), nav: '/write/' });
page('/categories/', { title: 'التصنيفات', desc: 'مقالات عائشة مرتبة بحسب التصنيف.', body: T.categories({ cfg, posts: own }), nav: '/categories/' });

posts.forEach((p, i) => {
  const related = [...posts.filter((x) => x.slug !== p.slug && x.category === p.category), ...posts.filter((x) => x.slug !== p.slug && x.category !== p.category)].slice(0, 2);
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, datePublished: p.date, inLanguage: 'ar', author: { '@type': 'Person', name: p.guest ? p.author : cfg.name }, mainEntityOfPage: `${base}/articles/${p.slug}/`, ...(p.image ? { image: p.image } : {}) };
  page(`/articles/${p.slug}/`, {
    title: p.title, desc: p.excerpt, type: 'article', ogImage: p.image, nav: '/articles/',
    jsonld: JSON.stringify(ld).replace(/</g, '\\u003c'),
    body: T.article({ cfg, p, prev: posts[i + 1], next: posts[i - 1], related, comments: comments.filter((c) => c.post === p.slug), posts }),
  });
});

const about = parseFrontmatter(readFileSync(R('content/pages/about.md'), 'utf8'));
page('/about/', { title: about.data.title, desc: 'من أنا', nav: '/about/',
  body: T.simple({ title: about.data.title, html: renderMarkdown(about.body.trim()) }) });
page('/404.html', { title: 'غير موجودة', body: T.notFound(), noindex: true });

// الخلاصة وخريطة الموقع وrobots
const iso = (d) => new Date(d).toISOString();
write('/feed.xml', `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="ar"><title>${esc(cfg.name)}</title><id>${base}/</id><link href="${base}/"/><link rel="self" href="${base}/feed.xml"/><updated>${iso(posts[0].date)}</updated>
${posts.map((p) => `<entry><title>${esc(p.title)}</title><id>${base}/articles/${p.slug}/</id><link href="${base}/articles/${p.slug}/"/><updated>${iso(p.date)}</updated><summary>${esc(p.excerpt || '')}</summary></entry>`).join('\n')}
</feed>`);
const urls = ['/', '/articles/', '/friends/', '/write/', '/categories/', '/about/', ...posts.map((p) => `/articles/${p.slug}/`)];
write('/sitemap.xml', `<?xml version="1.0" encoding="utf-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${base}${u}</loc></url>`).join('\n')}\n</urlset>`);
write('/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);

cpSync(R('src/assets'), join(dist, 'assets'), { recursive: true });
if (existsSync(R('public'))) cpSync(R('public'), dist, { recursive: true });
console.log(`✓ ${posts.length} مقالًا، ${comments.length} تعليقًا → dist/`);
