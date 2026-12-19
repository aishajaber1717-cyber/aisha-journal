// تحويل HTML الخاص بـ Blogger إلى Markdown نظيف، بلا أي تبعيات.
// القاعدة: لا نغيّر الكلمات، نغيّر التنسيق فقط (خطوط وألوان Blogger المضمّنة تُحذف).

const VOID = new Set(['br', 'img', 'hr', 'meta', 'link', 'input', 'wbr']);
const BLOCK = new Set(['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'ol', 'ul', 'li', 'table', 'hr']);

export function decodeEntities(s) {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function parseAttrs(str) {
  const attrs = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  while ((m = re.exec(str))) attrs[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  return attrs;
}

export function parseHTML(html) {
  const root = { tag: '#root', attrs: {}, children: [] };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s[^<>]*?)?)\s*(\/?)>|([^<]+|<)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[0].startsWith('<!--')) continue;
    if (m[5] !== undefined) {
      stack[stack.length - 1].children.push({ text: m[5] });
      continue;
    }
    const closing = m[1] === '/';
    const tag = m[2].toLowerCase();
    if (closing) {
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag === tag) { stack.length = i; break; }
      }
      continue;
    }
    const node = { tag, attrs: parseAttrs(m[3] || ''), children: [] };
    stack[stack.length - 1].children.push(node);
    if (!VOID.has(tag) && !m[4]) stack.push(node);
  }
  return root;
}

const isEl = (n) => n && n.tag;
const hasBlock = (n) => (n.children || []).some((c) => isEl(c) && (BLOCK.has(c.tag) || hasBlock(c)));

function escMd(t) {
  return t.replace(/\\/g, '\\\\').replace(/([*\[\]`<])/g, '\\$1');
}

const IMG_OPEN = '\u0002';
const IMG_CLOSE = '\u0003';
const BR = '\u0001';

function inline(nodes) {
  let out = '';
  for (const n of nodes) {
    if (!isEl(n)) { out += escMd(decodeEntities(n.text)).replace(/[\s\u00a0]+/g, ' '); continue; }
    const t = n.tag;
    if (t === 'br') { out += BR; continue; }
    if (t === 'img') {
      const src = n.attrs.src || '';
      if (src) out += IMG_OPEN + src + '\u0004' + (n.attrs.alt || '') + IMG_CLOSE;
      continue;
    }
    const inner = inline(n.children);
    if (t === 'a') {
      const href = n.attrs.href || '';
      const imgOnly = inner.replace(new RegExp(IMG_OPEN + '[^' + IMG_CLOSE + ']*' + IMG_CLOSE, 'g'), '').trim() === '';
      if (imgOnly) {
        // الصورة المرتبطة: نستعمل رابط الصورة الأصلية (href) لأنه الأكبر
        out += /googleusercontent\.com/.test(href)
          ? inner.replace(new RegExp(IMG_OPEN + '[^\\u0004]*\\u0004'), IMG_OPEN + href + '\u0004')
          : inner;
      } else if (/^https?:|^mailto:/.test(href) && inner.trim()) {
        out += `[${inner.trim().replace(/\]/g, '\\]')}](${href.replace(/\)/g, '%29')})`;
      } else out += inner;
      continue;
    }
    if (t === 'b' || t === 'strong' || t === 'i' || t === 'em') {
      const mark = t === 'b' || t === 'strong' ? '**' : '*';
      const lead = inner.match(/^\s*/)[0];
      const trail = inner.match(/\s*$/)[0];
      const core = inner.trim();
      out += core && !core.includes(BR) ? `${lead}${mark}${core}${mark}${trail}` : inner;
      continue;
    }
    out += inner;
  }
  return out;
}

function flushText(raw, kind, out) {
  // يفصل الصور عن النص ويحوّل علامات السطر الجديد
  const parts = raw.split(new RegExp('(' + IMG_OPEN + '[^' + IMG_CLOSE + ']*' + IMG_CLOSE + ')'));
  for (const part of parts) {
    if (part.startsWith(IMG_OPEN)) {
      const [src, alt] = part.slice(1, -1).split('\u0004');
      out.push({ type: 'img', src, alt: alt || '' });
      continue;
    }
    const lines = part.split(BR).map((l) => l.replace(/\s+/g, ' ').trim());
    const text = lines.join('\n').replace(/^\n+|\n+$/g, '').replace(/\n{2,}/g, '\n');
    if (text.replace(/\s/g, '')) out.push({ type: kind, text });
    else if (kind === 'line') out.push({ type: 'sep' });
  }
}

function plain(nodes) {
  return nodes.map((n) => (isEl(n) ? plain(n.children) : decodeEntities(n.text))).join('').replace(/\s+/g, ' ').trim();
}

function isAccentHeading(p) {
  const kids = p.children.filter((c) => isEl(c) || c.text.trim());
  if (kids.length !== 1 || !isEl(kids[0])) return false;
  return /#a64d79/i.test(kids[0].attrs.style || '') && plain([kids[0]]).length <= 70;
}

function walk(nodes, out, ctx) {
  let buf = [];
  const flush = () => {
    if (!buf.length) return;
    const raw = inline(buf);
    buf = [];
    flushText(raw, 'line', out);
  };
  for (const n of nodes) {
    if (!isEl(n)) { buf.push(n); continue; }
    const t = n.tag;
    if (!BLOCK.has(t)) {
      if (hasBlock(n)) { flush(); walk(n.children, out, ctx); } else buf.push(n);
      continue;
    }
    flush();
    if (t === 'hr') { out.push({ type: 'hr' }); continue; }
    if (t === 'p') {
      if (hasBlock(n)) { walk(n.children, out, ctx); continue; }
      const tmp = [];
      flushText(inline(n.children), 'p', tmp);
      if (!tmp.length) { out.push({ type: 'sep' }); continue; }
      for (const b of tmp) {
        if (b.type === 'p' && isAccentHeading(n)) out.push({ type: 'h3', text: b.text.replace(/\n/g, ' ').replace(/\*\*/g, '') });
        else out.push(b);
      }
      continue;
    }
    if (t === 'div') {
      if (hasBlock(n)) walk(n.children, out, ctx);
      else flushText(inline(n.children), 'line', out);
      continue;
    }
    if (/^h[1-6]$/.test(t)) {
      if (hasBlock(n)) { walk(n.children, out, ctx); continue; }
      const text = plain(n.children);
      if (!text || text === ctx.title) continue;
      const tmp = [];
      flushText(inline(n.children), 'p', tmp);
      for (const b of tmp) {
        if (b.type !== 'p') { out.push(b); continue; }
        if (text.length > 140) out.push({ type: 'quote', text: b.text });
        else out.push({ type: t === 'h1' || t === 'h2' ? 'h2' : 'h3', text: b.text.replace(/\n/g, ' ').replace(/\*\*/g, '') });
      }
      continue;
    }
    if (t === 'blockquote') {
      const inner = [];
      walk(n.children, inner, ctx);
      for (const b of inner) out.push(b.type === 'p' || b.type === 'line' ? { ...b, type: 'quote' } : b);
      continue;
    }
    if (t === 'ol' || t === 'ul') {
      const items = n.children.filter((c) => isEl(c) && c.tag === 'li').map((li) => inline(li.children).split(BR).join(' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
      if (items.length) out.push({ type: t, items });
      continue;
    }
    if (t === 'li' || t === 'table') walk(n.children, out, ctx);
  }
  flush();
}

// يدمج الأسطر القصيرة المتتالية في «مقطع شعري» ويكوّن Markdown نهائيًا
export function htmlToMarkdown(html, { title = '' } = {}) {
  const blocks = [];
  walk(parseHTML(html).children, blocks, { title });

  // دمج الفقرات القصيرة المتتالية (≥3 فقرات، كل منها ≤110 حرفًا) كأبيات
  const merged = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type === 'p' && !b.text.includes('\n') && b.text.length <= 110) {
      let j = i;
      const group = [];
      while (j < blocks.length && (blocks[j].type === 'p' || blocks[j].type === 'sep') && (blocks[j].type === 'sep' || (!blocks[j].text.includes('\n') && blocks[j].text.length <= 110))) {
        if (blocks[j].type === 'p') group.push(blocks[j].text);
        j++;
        if (blocks[j - 1].type === 'sep' && blocks[j] && blocks[j].type === 'sep') break;
      }
      if (group.length >= 3) { merged.push({ type: 'p', text: group.join('\n') }); i = j - 1; continue; }
    }
    merged.push(b);
  }

  const outParts = [];
  let verse = [];
  const flushVerse = () => { if (verse.length) { outParts.push(verse.join('\n')); verse = []; } };
  for (const b of merged) {
    if (b.type === 'line') { verse.push(b.text); continue; }
    if (b.type === 'sep') { flushVerse(); continue; }
    flushVerse();
    if (b.type === 'p') outParts.push(b.text);
    else if (b.type === 'h2') outParts.push('## ' + b.text);
    else if (b.type === 'h3') outParts.push('### ' + b.text);
    else if (b.type === 'quote') outParts.push(b.text.split('\n').map((l) => '> ' + l).join('\n'));
    else if (b.type === 'img') outParts.push(`![${(b.alt || '').replace(/[\[\]]/g, '')}](${b.src})`);
    else if (b.type === 'hr') outParts.push('---');
    else if (b.type === 'ol') outParts.push(b.items.map((x, i) => `${i + 1}. ${x}`).join('\n'));
    else if (b.type === 'ul') outParts.push(b.items.map((x) => `- ${x}`).join('\n'));
  }
  flushVerse();
  // أسطر الشعر: نهاية كل سطر بمسافتين (Markdown قياسي)
  return outParts.map((p) => (/^(#{2,3} |> |\d+\. |- |!\[|---$)/.test(p) ? p : p.split('\n').join('  \n'))).join('\n\n').trim() + '\n';
}
