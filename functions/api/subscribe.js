// POST /api/subscribe {email} → يحفظ البريد في D1
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export async function onRequestPost({ env, request }) {
  if (!env.DB) return json({ error: 'الاشتراك غير مفعّل بعد.' }, 503);
  let d; try { d = await request.json(); } catch { return json({ error: 'طلب غير صالح.' }, 400); }
  if (d.website) return json({ ok: true });
  const email = String(d.email || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'اكتبي بريدًا صحيحًا.' }, 400);
  await env.DB.prepare('INSERT OR IGNORE INTO subscribers (email) VALUES (?)').bind(email).run();
  return json({ ok: true }, 201);
}
