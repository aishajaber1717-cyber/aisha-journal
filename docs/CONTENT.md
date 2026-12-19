# إضافة مقال وتعديله

أضيفي ملفًا في `content/posts/اسم-إنجليزي.md`:

```
---
title: "عنوان المقال"
slug: اسم-إنجليزي
date: 2026-01-15T10:00:00Z
category: reflections   # reflections | diaries | letters | texts-readings
image: ""               # رابط صورة الغلاف أو فارغ
excerpt: "مقتطف قصير"
---
نص المقال. سطر فارغ بين الفقرات.
للأبيات: أنهي السطر بمسافتين ليبقى في سطر مستقل.
## عنوان فرعي
```
ثم `npm run build`. عند الدفع إلى GitHub يعيد Cloudflare البناء تلقائيًا.
التصنيفات والبريد والروابط في `site.config.json`.
