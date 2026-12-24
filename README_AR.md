# Tota AI | عالم توتة الدراسي 🚀

مشروع جاهز للنشر مباشرة كرابط حي (`https://...`) مع:
- شات ذكاء اصطناعي حقيقي (يدعم المحادثة + تحليل الصور وملفات PDF حتى 4 MB) باستخدام **Gemini API** (`gemini-3.5-flash-lite`) عبر سيرفر آمن بحيث مفتاح الـ API عمره ما يظهر جوه ملف HTML.
- Fallback تلقائي للوضع المحلي لو الموقع اتفتح بدون مفتاح API.
- ملفات وإعدادات **SEO** كاملة (`meta tags`, `Open Graph`, `JSON-LD`, `robots.txt`, `sitemap.xml`) علشان يظهر في جوجل ولما تبعت اللينك على واتساب أو تيليجرام يطلع بكارت معاينة شيك.

---

## محتويات المجلد
- `index.html` — الموقع كامل (الواجهة + الكويزات + المؤقت + جدول الامتحانات + ربط `/api/study`).
- `functions/api/study.js` — الباك اند الجاهز لـ **Cloudflare Pages**.
- `api/study.js` — الباك اند الجاهز لـ **Vercel**.
- `vercel.json` — إعدادات Vercel.
- `robots.txt` و `sitemap.xml` — ملفات الفهرسة لجوجل.

---

## خطوة 1: احصل على مفتاح Gemini API مجانًا
1. افتح [Google AI Studio](https://aistudio.google.com/apikey) وسجل بحساب جوجل.
2. اضغط **Create API Key** وانسخ المفتاح.
3. **مهم:** إوعى تحط المفتاح جوه `index.html` أو ترفعه على GitHub! هنضيفه جوه إعدادات الاستضافة (Environment Variables).

---

## خطوة 2: ارفع الموقع وخد لينك مجاني (اختار طريقة واحدة)

### الطريقة الأسهل: Vercel
1. ارفع محتويات مجلد `tota-ai-site` على **GitHub** (مستودع جديد).
2. افتح [Vercel](https://vercel.com) → **Add New Project** → اختار المستودع.
3. قبل ما تضغط Deploy، افتح **Environment Variables** وأضف:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** (المفتاح بتاعك)
   - *(اختياري)* **Name:** `GEMINI_MODEL` — الافتراضي `gemini-3.5-flash-lite`.
4. اضغط **Deploy** — في دقيقة واحدة هيكون عندك رابط زي `https://tota-ai.vercel.app` تقدر تبعته لتوتة فورًا!

### البديل الممتاز: Cloudflare Pages
1. ارفع المجلد على GitHub.
2. افتح [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. بعد النشر، افتح **Settings** → **Variables and Secrets** وأضف `GEMINI_API_KEY` كـ **Secret**.
4. اعمل **Retry deployment** علشان يتفعل الـ `/api/study`.

---

## خطوة 3: إزاي يظهر لما تبحث عنه في جوجل؟
1. بعد ما تاخد اللينك النهائي بتاعك، استبدل `https://tota-ai.vercel.app/` برابطك الفعلي في 3 أماكن:
   - `index.html` (سطر `rel="canonical"`)
   - `robots.txt`
   - `sitemap.xml`
2. افتح [Google Search Console](https://search.google.com/search-console) وأضف رابط موقعك.
3. بعد ما تأكد الملكية، ادخل على **Sitemaps** وأضف `sitemap.xml`، واضغط **Request Indexing** للصفحة الرئيسية.
4. جوجل بياخد عادة من كام يوم لكام أسبوع علشان يبدأ يظهر الموقع في نتائج البحث.

> **تنبيه خصوصية مهم:** لو خليت الموقع متاح لجوجل، أي حد يقدر يوصل لصفحة فيها اسمها وجدول امتحاناتها وكليتها. لو حابب إنه يبقى **لينك خاص بينكم فقط** وميظهرش في بحث جوجل، غيّر `content="index, follow"` في `index.html` إلى `content="noindex, nofollow"`.
