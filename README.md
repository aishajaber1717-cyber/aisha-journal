# عائشة — aisha-journal

مجلة رقمية شخصية بالعربية (RTL)، موقع ثابت بلا اعتمادات، يُنشر على Cloudflare Pages.

## تشغيل محلي
```bash
npm run dev      # يبني ويفتح http://localhost:8788 (واجهة /api تجريبية)
npm run build    # ينتج dist/
npm run check    # فحص الروابط الداخلية وغياب الكود المضمّن (CSP)
```
يلزم Node 20+ فقط.

## البنية
- `content/posts/*.md` المقالات، `content/comments.json` تعليقات Blogger القديمة، `content/pages/about.md` صفحة «من أنا».
- `scripts/` المولّد والاستيراد والفحص. `src/assets/` الأنماط والسكربتات. `public/` ملفات تُنسخ كما هي (`_headers`).
- `functions/api/` وظائف Cloudflare (تعليقات واشتراك) و`migrations/` قاعدة D1.
- `archive/blogger-original/` النسخ الأصلية للمقالات الـ11 المنشورة فقط. المسودات والملف الخام لم يُحفظا هنا.

## الدليل
- [docs/CONTENT.md](docs/CONTENT.md) إضافة مقال وتعديله
- [docs/DEPLOY.md](docs/DEPLOY.md) النشر على Cloudflare وتفعيل التعليقات والاشتراك
- [docs/DECISIONS.md](docs/DECISIONS.md) القرارات المعتمدة
