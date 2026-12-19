# النشر على Cloudflare Pages

1. Cloudflare → Workers & Pages → Create → Pages → Connect to Git → اختاري `aisha-journal`.
2. Build command: `npm run build`، Output directory: `dist`، متغير `NODE_VERSION` = `22`.
3. بعد النشر غيّري `siteUrl` في `site.config.json` إلى النطاق الحقيقي.

## التعليقات والاشتراك (D1)
```bash
npx wrangler d1 create aisha-journal        # انسخي database_id إلى wrangler.toml
npx wrangler d1 migrations apply aisha-journal --remote
```
ثم في إعدادات Pages → Functions → D1 bindings أضيفي `DB`.
لم تُجرَّب الوظائف على Cloudflare الفعلي بعد (جُرّب النموذج عبر خادم محلي تجريبي فقط).

## مراجعة التعليقات
التعليق الجديد يُحفظ `approved = 0`. للاطلاع والقبول:
```bash
npx wrangler d1 execute aisha-journal --remote --command "SELECT id,post,name,body FROM comments WHERE approved=0"
npx wrangler d1 execute aisha-journal --remote --command "UPDATE comments SET approved=1 WHERE id=3"
```
المشتركون: `SELECT email FROM subscribers`. لا يوجد إرسال بريد تلقائي بعد؛ يلزم اختيار خدمة بريد.

## اشتراك البريد (Buttondown)
1. أنشئي حسابًا في buttondown.com (الخطة المجانية تتسع لـ100 مشترك حسب موقعهم).
2. خذي مفتاح API من صفحة Settings → API.
3. في Cloudflare: Workers & Pages → aisha-journal → Settings → Variables and Secrets → Add → النوع Secret، الاسم `BUTTONDOWN_API_KEY`، والقيمة المفتاح. ثم أعيدي نشر آخر Deployment.
المشتركون وإرسال المقالات يُداران من لوحة Buttondown، لا من الموقع.
