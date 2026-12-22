// GET  /api/comments[?post=slug]  → التعليقات المقبولة فقط
// POST /api/comments              → يحفظ التعليق وينشره فورًا (approved = 1) مع حماية من الإغراق والروابط
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const SLUG = /^[a-z0-9-]{1,80}$/;

export async function onRequestGet({ env, request }) {
  if (!env.DB) return json([]);
  const post = new URL(request.url).searchParams.get('post');
  const q = post && SLUG.test(post)
    ? env.DB.prepare('SELECT id, post, name, body FROM comments WHERE approved = 1 AND post = ? ORDER BY id DESC LIMIT 100').bind(post)
    : env.DB.prepare('SELECT id, post, name, body FROM comments WHERE approved = 1 ORDER BY id DESC LIMIT 100');
  const { results } = await q.all();
  return json(results.map((r) => ({ ...r, id: 'd' + r.id })));
}

export async function onRequestPost({ env, request }) {
  if (!env.DB) return json({ error: 'التعليقات غير مفعّلة بعد.' }, 503);
  if (!(request.headers.get('content-type') || '').includes('application/json')) return json({ error: 'طلب غير صالح.' }, 415);
  let d; try { d = await request.json(); } catch { return json({ error: 'طلب غير صالح.' }, 400); }
  if (d.website) return json({ ok: true }); // فخّ للروبوتات: نتظاهر بالنجاح
  const post = String(d.post || ''), body = String(d.body || '').trim(), name = String(d.name || '').trim().slice(0, 60) || 'مجهول';
  if (!SLUG.test(post)) return json({ error: 'اختاري مقالًا.' }, 400);
  if (body.length < 2 || body.length > 1200) return json({ error: 'اكتبي تعليقًا بين حرفين و1200 حرف.' }, 400);
  if (/https?:\/\/|www\.|\.(com|net|org|ru|xyz|top|info|sa)\b/i.test(body + ' ' + name)) return json({ error: 'لا نقبل الروابط في التعليقات.' }, 400);
  // حماية من الإغراق: حدّ أقصى للتعليقات في الدقيقة والساعة على مستوى الموقع كله
  const lim = await env.DB.prepare("SELECT SUM(created_at > datetime('now','-1 minute')) AS m, COUNT(*) AS h FROM comments WHERE created_at > datetime('now','-1 hour')").first();
  if ((lim && lim.m || 0) >= 5 || (lim && lim.h || 0) >= 40) return json({ error: 'تعليقات كثيرة الآن، جرّبي بعد قليل.' }, 429);
  await env.DB.prepare('INSERT INTO comments (post, name, body, approved) VALUES (?, ?, ?, 1)').bind(post, name, body).run();
  return json({ ok: true }, 201);
}
