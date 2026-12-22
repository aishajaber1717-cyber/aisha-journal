import { esc } from './markdown.mjs';

const MOON = '<svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';
const SUN = '<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

// أيقونة اخترعتها: كتاب مفتوح تحيط به نجوم تومض
const BOOK = `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><g class="flt"><path class="bk" d="M32 24C26 20 17 20 10 22V47C17 45 26 45 32 49Z"/><path class="bk" d="M32 24C38 20 47 20 54 22V47C47 45 38 45 32 49Z"/><path d="M32 24V49"/><path d="M15 28C19 27 23 27.5 27 29M15 34C19 33 23 33.5 27 35" stroke-width="1.4"/><path d="M49 28C45 27 41 27.5 37 29M49 34C45 33 41 33.5 37 35" stroke-width="1.4"/></g><g class="stars"><g transform="translate(32 9)"><path class="tw" d="M0-7 2-2 7 0 2 2 0 7-2 2-7 0-2-2Z"/></g><g transform="translate(15 14)"><path class="tw d1" d="M0-5 1.4-1.4 5 0 1.4 1.4 0 5-1.4 1.4-5 0-1.4-1.4Z"/></g><g transform="translate(50 13)"><path class="tw d2" d="M0-5 1.4-1.4 5 0 1.4 1.4 0 5-1.4 1.4-5 0-1.4-1.4Z"/></g></g></svg>`;

export let assetVersion = '1';
export const setAssetVersion = (v) => { assetVersion = v; };

export function layout({ cfg, title, desc, path, body, ogImage = '', type = 'website', jsonld = '', noindex = false, nav = '' }) {
  const url = cfg.siteUrl.replace(/\/$/, '') + path;
  const full = title ? `${title} | ${cfg.name}` : `${cfg.name} — ${cfg.tagline}`;
  const navItems = [['/', 'الرئيسية'], ['/articles/', 'المقالات'], ['/friends/', 'مساحة الأصدقاء'], ['/about/', 'من أنا'], ['/write/', 'اكتب معنا']];
  return `<!doctype html>
<html lang="ar" dir="rtl" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc || cfg.description)}">
<meta name="theme-color" content="#332A27">
<link rel="icon" href="data:,">
<link rel="canonical" href="${url}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="${type}">
<meta property="og:locale" content="ar_AR">
<meta property="og:site_name" content="${esc(cfg.name)}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(desc || cfg.description)}">
<meta property="og:url" content="${url}">
${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">\n<meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'}
<link rel="alternate" type="application/atom+xml" href="/feed.xml" title="${esc(cfg.name)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alexandria:wght@500;600&family=IBM+Plex+Sans+Arabic:wght@400;500&display=swap">
<link rel="stylesheet" href="/assets/css/main.css?v=${assetVersion}">
<script src="/assets/js/theme.js?v=${assetVersion}"></script>
${jsonld ? `<script type="application/ld+json">${jsonld}</script>` : ''}
</head>
<body>
<a class="skip" href="#main">تخطَّ إلى المحتوى</a>
<div class="wrap">
<header class="site-head">
<a class="brand" href="/"><i aria-hidden="true">ع</i><span>${esc(cfg.name)}</span></a>
<nav class="nav" aria-label="التنقل الرئيسي">
${navItems.map(([h, t]) => `<a href="${h}"${nav === h ? ' aria-current="page"' : ''}>${t}</a>`).join('\n')}
<button class="theme-btn" type="button">${MOON}${SUN}<span class="theme-txt">فاتح</span></button>
</nav>
</header>
</div>
<main id="main">
${body}
</main>
<footer class="site-foot"><div class="wrap"><span>© ${new Date().getFullYear()} ${esc(cfg.name)}</span><span><a href="/categories/">التصنيفات</a> · <a href="/feed.xml">الخلاصة</a></span></div></footer>
<script src="/assets/js/main.js?v=${assetVersion}" defer></script>
</body>
</html>`;
}

const thumb = (p) => p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<b aria-hidden="true">ع</b>';

export function card(p, { data = false } = {}) {
  const attrs = data ? ` data-cat="${p.category}" data-date="${p.date}" data-text="${esc(p.search)}"` : '';
  return `<a class="card rv" href="/articles/${p.slug}/"${attrs}>
<div class="thumb">${thumb(p)}</div>
<div><span class="tag">${esc(p.categoryName)}</span><h3>${esc(p.title)}</h3><div class="meta">${p.guest ? `بقلم ${esc(p.author)} · ` : ''}${p.dateText} · ${p.reading}</div></div>
</a>`;
}

export function comment(c, p) {
  return `<article class="cm" data-id="${c.id}"><p>${esc(c.body)}</p><footer><b>${esc(c.name)}</b>${p ? `<a class="tag" href="/articles/${p.slug}/">على: ${esc(p.title)}</a>` : ''}</footer></article>`;
}

export function commentForm(posts, fixed = '') {
  return `<form class="form" data-api="comments" novalidate>
<div class="hp" aria-hidden="true"><label>لا تملأ هذا الحقل<input name="website" tabindex="-1" autocomplete="off"></label></div>
${fixed ? `<input type="hidden" name="post" value="${fixed}">` : `<div><label for="cm-post">على أي مقال؟</label><select class="fld" id="cm-post" name="post" required>${posts.map((p) => `<option value="${p.slug}">${esc(p.title)}</option>`).join('')}</select></div>`}
<div><label for="cm-name">الاسم (اختياري)</label><input class="fld" id="cm-name" name="name" maxlength="60" autocomplete="name"></div>
<div><label for="cm-body">تعليقك</label><textarea class="fld" id="cm-body" name="body" required maxlength="1200"></textarea></div>
<div><button class="btn" type="submit">أرسلي التعليق</button></div>
<p class="status" role="status" aria-live="polite"></p>
</form>`;
}

export function home({ cfg, posts, guests = [], comments, byslug }) {
  const [feat, ...rest] = posts;
  const latest = rest.slice(0, 4);
  const cats = cfg.categories.map((c) => ({ ...c, n: posts.filter((p) => p.category === c.slug).length }));
  const cms = [...comments].sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="wrap">
<section class="hero"><span class="blob b1"></span><span class="blob b2"></span>
<h1 class="rv">${esc(cfg.name)}</h1>
<p class="rv d1">${esc(cfg.tagline)}</p></section>

<section aria-labelledby="h-feat"><h2 class="sec-title rv" id="h-feat">مقال مميز</h2>
<a class="featured rv" href="/articles/${feat.slug}/"><div class="pic">${feat.image ? `<img src="${esc(feat.image)}" alt="" referrerpolicy="no-referrer">` : '<b aria-hidden="true">ع</b>'}</div>
<div><span class="tag">${esc(feat.categoryName)}</span><h2>${esc(feat.title)}</h2><p>${esc(feat.excerpt)}</p><div class="eyebrow">${feat.dateText} · ${feat.reading}</div></div></a></section>

<section aria-labelledby="h-latest"><h2 class="sec-title rv" id="h-latest"><span>أحدث المقالات</span><a href="/articles/">كل المقالات</a></h2>
<div class="cards">${latest.map((p) => card(p)).join('\n')}</div></section>

${guests.length ? `<section aria-labelledby="h-friends"><h2 class="sec-title rv" id="h-friends"><span>مساحة الأصدقاء</span><a href="/friends/">كل النصوص</a></h2>
<div class="cards">${guests.slice(0, 4).map((p) => card(p)).join('\n')}</div></section>` : ''}

<section aria-labelledby="h-cats"><h2 class="sec-title rv" id="h-cats">التصنيفات</h2>
<div class="cats">${cats.map((c) => `<a class="cat rv" href="/articles/?cat=${c.slug}"><strong>${esc(c.name)}</strong><span>${c.n} ${c.n === 1 ? 'مقال' : c.n === 2 ? 'مقالان' : c.n <= 10 ? 'مقالات' : 'مقالًا'}</span></a>`).join('\n')}</div></section>

<section aria-labelledby="h-cm"><h2 class="sec-title rv" id="h-cm">تعليقاتكم</h2>
<div class="carousel" id="carousel" tabindex="0" aria-label="تعليقات القراء" data-posts="${esc(JSON.stringify(Object.fromEntries(posts.map((p) => [p.slug, p.title]))))}">${cms.map((c) => comment(c, byslug[c.post])).join('\n')}</div>
<div class="carousel-nav"><button class="circle-btn" type="button" data-scroll="1" aria-label="السابق">→</button><button class="circle-btn" type="button" data-scroll="-1" aria-label="التالي">←</button></div>
<details class="rv cm-toggle"><summary class="btn">اكتبي تعليقًا</summary><div>${commentForm(posts)}</div></details></section>

<section aria-labelledby="h-sub"><div class="sub-box rv"><h2 id="h-sub">نرسل لك بريدًا عند نشر مقال جديد</h2>
<form data-api="subscribe" novalidate><div class="hp" aria-hidden="true"><label>لا تملأ هذا الحقل<input name="website" tabindex="-1" autocomplete="off"></label></div>
<div class="sub-row"><label class="sr" for="sub-email">البريد الإلكتروني</label><input class="fld" id="sub-email" name="email" type="email" required placeholder="بريدك الإلكتروني" autocomplete="email" dir="ltr"><button class="btn" type="submit">اشتراك</button></div>
<p class="status" role="status" aria-live="polite"></p></form></div></section>

${contact(cfg)}
</div>`;
}

export function contact(cfg) {
  return `<section class="contact" aria-labelledby="h-contact">
<div class="orbit-stage rv"><span class="orbit o1" aria-hidden="true"></span><span class="orbit o2" aria-hidden="true"></span>${BOOK}<h2 id="h-contact">للتواصل</h2></div>
<div class="channels rv">
<a class="channel" href="mailto:${cfg.email}"><small>البريد</small><span>${cfg.email}</span></a>
<a class="channel" href="${cfg.portfolio}" rel="noopener"><small>ملف أعمالي</small><span>${cfg.portfolio.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span></a>
<a class="channel" href="${cfg.x}" rel="noopener"><small>X</small><span>${cfg.xHandle}</span></a>
</div></section>`;
}

export function archive({ cfg, posts }) {
  return `<div class="wrap"><div class="page-head"><h1>المقالات</h1><p>${posts.length} مقالًا، ابحثي أو صفّي حسب التصنيف.</p></div>
<div class="tools"><label class="sr" for="q">بحث</label><input class="fld" id="q" type="search" placeholder="ابحثي في المقالات"><label class="sr" for="sort">الترتيب</label><select class="fld" id="sort"><option value="new">الأحدث أولًا</option><option value="old">الأقدم أولًا</option></select></div>
<div class="chips"><button class="chip" type="button" data-cat="" aria-pressed="true">الكل</button>${cfg.categories.map((c) => `<button class="chip" type="button" data-cat="${c.slug}" aria-pressed="false">${esc(c.name)}</button>`).join('')}${posts.some((p) => p.guest) ? '<button class="chip" type="button" data-cat="friends" aria-pressed="false">مساحة الأصدقاء</button>' : ''}</div>
<div class="cards" id="post-list">${posts.map((p) => card(p, { data: true })).join('\n')}</div>
<p class="empty" id="empty" hidden>لا توجد نتائج مطابقة.</p></div>`;
}

export function categories({ cfg, posts }) {
  return `<div class="wrap"><div class="page-head"><h1>التصنيفات</h1></div>
${cfg.categories.map((c) => `<div class="group"><h2>${esc(c.name)}</h2><div class="cards">${posts.filter((p) => p.category === c.slug).map((p) => card(p)).join('\n')}</div></div>`).join('\n')}</div>`;
}

export function article({ cfg, p, prev, next, related, comments, posts }) {
  const url = encodeURIComponent(cfg.siteUrl.replace(/\/$/, '') + `/articles/${p.slug}/`);
  const t = encodeURIComponent(p.title);
  return `${p.image ? `<div class="wrap"><div class="cover"><img src="${esc(p.image)}" alt="" referrerpolicy="no-referrer"></div></div>` : ''}
<div class="wrap"><article class="article"><header><span class="tag">${esc(p.categoryName)}</span><h1>${esc(p.title)}</h1><div class="meta">${p.guest ? `<span>بقلم ${p.authorLink ? `<a href="${esc(p.authorLink)}" rel="noopener">${esc(p.author)}</a>` : esc(p.author)}</span>` : ''}<time datetime="${p.date}">${p.dateText}</time><span>${p.reading} للقراءة</span></div></header>
<div class="prose">${p.html}</div>
<div class="share"><span>شاركي:</span><a href="https://x.com/intent/post?text=${t}&url=${url}" rel="noopener">X</a><a href="https://wa.me/?text=${t}%20${url}" rel="noopener">واتساب</a><a href="https://t.me/share/url?url=${url}&text=${t}" rel="noopener">تيليجرام</a><button type="button" id="copy-link">نسخ الرابط</button><button type="button" id="native-share" hidden>مشاركة</button></div>
<nav class="pn" aria-label="المقالات المجاورة">${next ? `<a class="nx" href="/articles/${next.slug}/"><small>→ الأحدث</small><span>${esc(next.title)}</span></a>` : '<span></span>'}${prev ? `<a class="pv" href="/articles/${prev.slug}/"><small>الأقدم ←</small><span>${esc(prev.title)}</span></a>` : '<span></span>'}</nav>
</article></div>
<div class="wrap"><section id="post-comments" data-post="${p.slug}"${comments.length ? '' : ' hidden'}><h2 class="sec-title">تعليقات على هذا المقال</h2><div class="carousel" id="carousel">${comments.map((c) => comment(c)).join('')}</div></section></div>
<div class="wrap"><section><h2 class="sec-title">اكتبي تعليقًا</h2>${commentForm(posts, p.slug)}</section>
<section><h2 class="sec-title">قد يعجبك أيضًا</h2><div class="cards">${related.map((r) => card(r)).join('\n')}</div></section></div>`;
}

export function simple({ title, html, extra = '' }) {
  return `<div class="wrap"><div class="page-head"><h1>${esc(title)}</h1></div><div class="prose about">${html}</div>${extra}</div>`;
}

export function notFound() {
  return `<div class="wrap"><div class="page-head"><h1>الصفحة غير موجودة</h1><p><a href="/">العودة إلى الرئيسية</a></p></div></div>`;
}

export function friends({ guests }) {
  return `<div class="wrap"><div class="page-head"><h1>مساحة الأصدقاء</h1><p>نصوص كتبها أصدقاء المجلة.</p></div>
${guests.length ? `<div class="cards">${guests.map((p) => card(p)).join('\n')}</div>` : '<p class="empty">لا توجد نصوص هنا بعد. <a href="/write/">اكتبي معنا</a>.</p>'}
<p class="note">تريدين أن يكون نصك هنا؟ <a href="/write/">اكتبي معنا</a>.</p></div>`;
}

export function write({ cfg }) {
  const chk = (n, t) => `<label class="chk"><input type="checkbox" name="${n}" required><span>${t}</span></label>`;
  return `<div class="wrap"><div class="page-head"><h1>اكتب معنا</h1><p>مساحة الأصدقاء تفتح لنصوصكم. النص يصلني بالبريد أولًا، وأحرره معك قبل أن ينشر.</p></div>
<form class="form write" id="write-form" data-email="${cfg.email}" novalidate>
<fieldset><legend>عنك</legend>
<div><label for="w-name">الاسم كما تريد أن يظهر</label><input class="fld" id="w-name" name="name" required maxlength="60" autocomplete="name"></div>
<div class="radios"><label><input type="radio" name="nameType" value="الاسم الحقيقي" checked> اسمي الحقيقي</label><label><input type="radio" name="nameType" value="اسم مستعار"> اسم مستعار</label></div>
<div><label for="w-link">رابط حسابك (اختياري)</label><input class="fld" id="w-link" name="link" dir="ltr" placeholder="https://" autocomplete="url"></div>
</fieldset>
<fieldset><legend>عن النص</legend>
<div><label for="w-title">عنوان النص</label><input class="fld" id="w-title" name="title" required maxlength="120"></div>
<div><label for="w-kind">نوعه</label><select class="fld" id="w-kind" name="kind"><option>تأمل</option><option>يوميات</option><option>رسالة</option><option>نص أو قراءة</option><option>غير ذلك</option></select></div>
</fieldset>
<fieldset><legend>موافقتك</legend>
${chk('own', 'النص من كتابتي، ولم أنقله من أحد.')}
${chk('publish', 'أوافق على نشره في «مساحة الأصدقاء» على هذا الموقع بالاسم الذي اخترته.')}
${chk('edit', 'أفهم أن النص قد يُحرَّر لغويًا بغرض التأكد ، وأنني سأطّلع على النسخة المحرّرة وأوافق عليها قبل النشر.')}
${chk('remove', 'أعلم أنني أستطيع طلب حذف نصي في أي وقت.')}
${chk('rights', 'حقوق النص تبقى لي، ولا يُعاد نشره في مكان آخر بدون إذني.')}
</fieldset>
<div><button class="btn" type="submit">جهّزي رسالتي</button></div>
<p class="status" role="status" aria-live="polite"></p>
<div class="next" id="write-next" hidden><p><strong>رسالتك جاهزة.</strong> اختاري طريقة الإرسال، ثم الصقي نصّك في الرسالة (أو أرفقيه) واضغطي إرسال. لا يصلنا شيء قبل أن ترسليها أنتِ.</p><div class="next-btns"><a class="btn" id="w-gmail" target="_blank" rel="noopener">افتحي Gmail</a><a class="btn alt" id="w-mailto">تطبيق البريد</a><button type="button" class="btn alt" id="w-copy">انسخي الإجابات</button></div></div>
<p class="note">لا يُرسل شيء من هذه الصفحة مباشرة. إن لم تنجح الطرق أعلاه، راسلي <a href="mailto:${cfg.email}">${cfg.email}</a> وأرفقي الإجابات.</p>
</form></div>`;
}
