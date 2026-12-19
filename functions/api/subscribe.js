// POST /api/subscribe {email} → يضيف المشترك في Buttondown.
// المفتاح سرّي: يوضع في Cloudflare كـ Secret باسم BUTTONDOWN_API_KEY ولا يظهر في الواجهة أبدًا.
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export async function onRequestPost({ env, request }) {
  if (!env.BUTTONDOWN_API_KEY) return json({ error: 'الاشتراك غير مفعّل بعد.' }, 503);
  let d; try { d = await request.json(); } catch { return json({ error: 'طلب غير صالح.' }, 400); }
  if (d.website) return json({ ok: true }); // فخّ للروبوتات
  const email = String(d.email || '').trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'اكتبي بريدًا صحيحًا.' }, 400);
  let res;
  try {
    res = await fetch('https://api.buttondown.email/v1/subscribers', {
      method: 'POST',
      headers: { Authorization: `Token ${env.BUTTONDOWN_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ email_address: email }),
    });
  } catch { return json({ error: 'تعذّر الاتصال، حاولي لاحقًا.' }, 502); }
  if (res.ok) return json({ ok: true }, 201);
  if (res.status === 400 || res.status === 409) return json({ error: 'تعذّر الاشتراك بهذا البريد. ربما هو مشترك بالفعل.' }, 400);
  return json({ error: 'تعذّر الاشتراك الآن، حاولي لاحقًا.' }, 502);
}
