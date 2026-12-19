// محوّل Markdown مصغّر يكفي مقالات المدونة (فقرات، عناوين، اقتباس، قوائم، صور، روابط، تمييز).
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(text) {
  // 1) احمِ الأحرف المهرّبة \x
  const keep = [];
  let t = text.replace(/\\([\\`*_{}\[\]()#+\-.!>|~<])/g, (_, c) => { keep.push(c); return `\uE000${keep.length - 1}\uE001`; });
  t = esc(t);
  t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, u) => `<img src="${u}" alt="${alt}" loading="lazy" referrerpolicy="no-referrer">`);
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, u) => /^(https?:|mailto:|\/)/.test(u) ? `<a href="${u}" rel="noopener">${a}</a>` : a);
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return t.replace(/\uE000(\d+)\uE001/g, (_, i) => esc(keep[+i]));
}

function lines2html(lines) {
  const txt = lines.map((l, i) => {
    const hard = / {2,}$/.test(l);
    return inline(l.trim()) + (hard && i < lines.length - 1 ? '<br>' : '');
  });
  const hasBr = txt.some((x) => x.endsWith('<br>'));
  return { html: txt.map((x, i) => (x.endsWith('<br>') ? x : i < txt.length - 1 ? x + ' ' : x)).join('\n'), verse: hasBr };
}

export function renderMarkdown(md) {
  const blocks = md.replace(/\r/g, '').split(/\n{2,}/).map((b) => b.replace(/^\n+|\n+$/g, '')).filter(Boolean);
  const out = [];
  for (const b of blocks) {
    const ls = b.split('\n');
    let m;
    if ((m = b.match(/^(#{2,3}) (.+)$/)) && ls.length === 1) out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`);
    else if (/^>/.test(b)) out.push(`<blockquote>${renderMarkdown(ls.map((l) => l.replace(/^>\s?/, '')).join('\n'))}</blockquote>`);
    else if (/^\d+\. /.test(b)) out.push(`<ol>${ls.map((l) => `<li>${inline(l.replace(/^\d+\.\s+/, ''))}</li>`).join('')}</ol>`);
    else if (/^[-*] /.test(b)) out.push(`<ul>${ls.map((l) => `<li>${inline(l.replace(/^[-*]\s+/, ''))}</li>`).join('')}</ul>`);
    else if ((m = b.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/))) out.push(`<figure><img src="${m[2]}" alt="${esc(m[1])}" loading="lazy" referrerpolicy="no-referrer"></figure>`);
    else if (/^---+$/.test(b)) out.push('<hr>');
    else { const { html, verse } = lines2html(ls); out.push(`<p${verse ? ' class="verse"' : ''}>${html}</p>`); }
  }
  return out.join('\n');
}

export function parseFrontmatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: src };
  const data = {};
  for (const line of m[1].split('\n')) {
    const k = line.match(/^([\w-]+):\s*(.*)$/);
    if (!k) continue;
    let v = k[2].trim();
    if (v.startsWith('"')) { try { v = JSON.parse(v); } catch { v = v.slice(1, -1); } }
    data[k[1]] = v;
  }
  return { data, body: m[2] };
}

// الأرقام: 200 كلمة في الدقيقة، مع صيغ المثنى والجمع العربية.
export function readingTime(md) {
  const words = md.replace(/!\[[^\]]*\]\([^)]*\)/g, '').split(/\s+/).filter(Boolean).length;
  const n = Math.max(1, Math.round(words / 200));
  if (n === 1) return 'دقيقة واحدة';
  if (n === 2) return 'دقيقتان';
  return n <= 10 ? `${n} دقائق` : `${n} دقيقة`;
}

// تطبيع عربي للبحث: يشيل التشكيل والتطويل ويوحّد الألف والياء والتاء المربوطة.
export const normAr = (s) => s.replace(/[\u064B-\u0652\u0640]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
