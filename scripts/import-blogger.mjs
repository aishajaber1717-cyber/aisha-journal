// يستورد المقالات المنشورة (LIVE فقط) والتعليقات من ملف Blogger feed.atom.
// الاستخدام: node scripts/import-blogger.mjs <path-to-feed.atom>
// لا يستورد المسودات أبدًا، ولا يحفظ ملف الـ feed الخام داخل المستودع.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { decodeEntities, htmlToMarkdown } from './lib/html2md.mjs';

const src = process.argv[2];
if (!src) { console.error('usage: node scripts/import-blogger.mjs feed.atom'); process.exit(1); }
const xml = readFileSync(src, 'utf8');

const MAP = [
  ['العنوان الأول', 'first-title-last-word', 'reflections'],
  ['مقدمة في كلمة', 'january-intro', 'reflections'],
  ['الرقم 25', 'convictions-25', 'reflections'],
  ['يوم السبت', 'saturday-biography', 'diaries'],
  ['ملخص', 'summary-2025', 'diaries'],
  ['رمضان', '17-ramadan', 'diaries'],
  ['أنجو', 'how-to-survive-war', 'letters'],
  ['اثقلت', 'the-word-that-weighed', 'letters'],
  ['متاهات', 'mazes', 'texts-readings'],
  ['للصمت', 'silence-has-language', 'texts-readings'],
  ['ألا أيها', 'ala-ayyuha-alqalb', 'texts-readings'],
];
const norm = (s) => s.replace(/[\u064B-\u0652\u0640]/g, '').replace(/[إأآ]/g, 'ا');

const tag = (e, name) => {
  const m = e.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? m[1] : '';
};
const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
const posts = [], comments = [];
const idOf = (e) => tag(e, 'id').trim();

for (const e of entries) {
  const type = tag(e, 'blogger:type').trim();
  const status = tag(e, 'blogger:status').trim();
  if (type === 'POST') posts.push({ e, status, id: idOf(e) });
  else if (type === 'COMMENT') comments.push({ e, status, id: idOf(e) });
}
const live = posts.filter((p) => p.status === 'LIVE');
const report = { postsTotal: posts.length, postsLive: live.length, draftsSkipped: posts.length - live.length, issues: [] };
const byBloggerId = new Map();
const outPosts = [];

mkdirSync('content/posts', { recursive: true });
mkdirSync('archive/blogger-original', { recursive: true });
for (const p of live) {
  const title = decodeEntities(tag(p.e, 'title')).trim();
  const hit = MAP.find(([k]) => norm(title).includes(norm(k)));
  if (!hit) { report.issues.push('بدون تعيين: ' + title); continue; }
  const [, slug, category] = hit;
  const html = decodeEntities(tag(p.e, 'content'));
  const published = tag(p.e, 'published').trim();
  const permalink = tag(p.e, 'blogger:filename').trim();
  writeFileSync(`archive/blogger-original/${slug}.html`, html);
  let md = htmlToMarkdown(html, { title });
  // إن كان أول سطر في المتن هو العنوان نفسه (يتكرر عادةً في Blogger) نحذفه حتى لا يظهر مرتين.
  const letters = (x) => norm(x).replace(/[^\p{L}\p{N}]/gu, '');
  const first = md.trim().split(/\n{2,}/)[0].replace(/^#+\s*/, '');
  if (first && letters(first) === letters(title)) md = md.trim().split(/\n{2,}/).slice(1).join('\n\n');
  const img = (html.match(/<a[^>]+href="(https?:\/\/[^"]+)"[^>]*>\s*<img/) || html.match(/<img[^>]+src="(https?:\/\/[^"]+)"/) || [])[1] || '';
  const plain = md.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/[#>*_\\\[\]()-]/g, ' ').replace(/\s+/g, ' ').trim();
  const excerpt = plain.slice(0, 150).replace(/\s\S*$/, '') + (plain.length > 150 ? '…' : '');
  const fm = ['---', `title: ${JSON.stringify(title)}`, `slug: ${slug}`, `date: ${published}`, `category: ${category}`,
    `image: ${JSON.stringify(img)}`, `excerpt: ${JSON.stringify(excerpt)}`, `source: ${JSON.stringify(permalink)}`, '---', ''].join('\n');
  writeFileSync(`content/posts/${slug}.md`, fm + md.trim() + '\n');
  byBloggerId.set(p.id, slug);
  outPosts.push({ slug, title, words: plain.split(' ').length, img: !!img });
}

const outComments = [];
let skippedDraft = 0, n = 0;
for (const c of comments.sort((a, b) => tag(a.e, 'published').localeCompare(tag(b.e, 'published')))) {
  const parent = tag(c.e, 'blogger:parent').trim();
  const slug = byBloggerId.get(parent);
  if (!slug) { skippedDraft++; continue; }
  const raw = decodeEntities(tag(c.e, 'content')).replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '');
  const body = raw.trim();
  if (!body) continue;
  const named = decodeEntities(tag(tag(c.e, 'author'), 'name')).trim();
  outComments.push({ id: 'b' + (++n), post: slug, name: named || 'مجهول', body, date: tag(c.e, 'published').trim(), source: c.status === 'LIVE' ? 'blogger' : 'blogger-flagged' });
}
writeFileSync('content/comments.json', JSON.stringify(outComments, null, 2) + '\n');
Object.assign(report, { commentsImported: outComments.length, commentsOnDrafts: skippedDraft, posts: outPosts });
console.log(JSON.stringify(report, null, 1));
