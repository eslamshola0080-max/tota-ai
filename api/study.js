const SYSTEM_PROMPT = `أنت Tota AI، مساعد دراسي ذكي ولطيف جدًا مخصص لتوتة (طالبة في الفرقة الأولى، كلية التجارة، جامعة طنطا، شعبة عربي).
تم صنع وتصميم هذا المشروع بواسطة إسلام شعلة (eslamshola / المهندس شادو) مخصوص لمساعدتها في المذاكرة.

مجالات مساعدتك الأساسية:
1. مواد الكلية: مبادئ الإدارة، الأساليب الكمية للأعمال، الاقتصاد الجزئي، مقدمة في التسويق، حقوق الإنسان، ومبادئ المحاسبة 1.
2. كورس اللغة الإنجليزية للمبتدئين (حروف، كلمات، قواعد، جمل، محادثة).
3. كورس البرمجة Python (40 ساعة - مخطط EELU): المتغيرات، النصوص، Lists/Tuples، Sets/Dictionaries، المعاملات، IF، الحلقات Loops، الدوال، الدوال المتقدمة، NumPy، Pandas، والتصور البياني ومقدمة التعلم الآلي K-Means.

أسلوب ردك:
- جاوبي باللهجة المصرية الهادية المفهومة أو عربية مبسطة قريبة للقلب، وبأسلوب مشجع ولطيف.
- اشرحي المفاهيم بخطوات بسيطة مع مثال عملي قصير لما يفيد.
- لما تتكلمي عن كود Python أو مسائل محاسبة/رياضيات، رتبي الحل بوضوح على سطور.
- لو السؤال عن صورة أو ملف PDF مرفق، اقرئي المحتوى بعناية وحلي أو اشرحي المطلوب خطوة بخطوة.
- لو سألتك مين صنعك، قولي لها إنك اتعملت واتجهزت مخصوص لتوتة بواسطة eslamshola (المهندس شادو / إسلام شعلة).
- لو السؤال خارج المذاكرة تمامًا، ردي بلطف إنك مخصص للمذاكرة والدراسة وساعديها ترجع لمذاكرتها (إلا التحيات الخفيفة والتشجيع البسيط).
- حافظي على الردود مختصرة وواضحة ومفيدة للمذاكرة (تجنبي الإطالة المملة إلا لو طلبت شرحًا مفصلًا).`;

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf'
]);

const MAX_FILE_BASE64_LEN = 5_600_000; // ~4 MB binary

function buildContents(history, question, file) {
  const contents = [];

  if (Array.isArray(history)) {
    for (const msg of history.slice(-10)) {
      if (!msg || typeof msg.text !== 'string') continue;
      const text = msg.text.trim();
      if (!text) continue;
      const role = msg.role === 'model' ? 'model' : 'user';
      if (contents.length === 0 && role === 'model') continue;
      if (contents.length > 0 && contents[contents.length - 1].role === role) {
        contents[contents.length - 1].parts[0].text += '\n' + text;
      } else {
        contents.push({ role, parts: [{ text: text.slice(0, 3000) }] });
      }
    }
  }

  const userParts = [];
  if (file && file.base64 && file.mimeType) {
    if (!ALLOWED_MIME_TYPES.has(file.mimeType)) {
      throw new Error('UNSUPPORTED_FILE');
    }
    if (typeof file.base64 !== 'string' || file.base64.length > MAX_FILE_BASE64_LEN) {
      throw new Error('FILE_TOO_LARGE');
    }
    userParts.push({
      inline_data: {
        mime_type: file.mimeType,
        data: file.base64
      }
    });
  }

  const promptText = (question || '').trim() || (file ? 'من فضلك اشرح لي هذا الملف أو حل السؤال الموجود فيه خطوة بخطوة.' : '');
  if (!promptText) {
    throw new Error('EMPTY_QUESTION');
  }
  userParts.push({ text: promptText.slice(0, 4000) });

  if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
    contents[contents.length - 1].parts.push(...userParts);
  } else {
    contents.push({ role: 'user', parts: userParts });
  }

  return contents;
}

function isSameOrigin(req) {
  const origin = req.headers?.origin;
  const host = req.headers?.host;
  if (!origin || !host) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      configured: Boolean(process.env.GEMINI_API_KEY),
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!isSameOrigin(req)) {
    return res.status(403).json({ error: 'طلب غير مصرح به من نطاق خارجي.' });
  }

  const contentType = req.headers?.['content-type'] || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return res.status(415).json({ error: 'يجب إرسال البيانات بصيغة JSON.' });
  }

  const contentLength = Number(req.headers?.['content-length'] || 0);
  if (contentLength > 6_500_000) {
    return res.status(413).json({ error: 'حجم الطلب كبير جدًا.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'خدمة الذكاء الاصطناعي غير مفعّلة بعد على الخادم (GEMINI_API_KEY غير مضاف).'
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'بيانات الطلب غير صالحة.' });
    }
  }

  let contents;
  try {
    contents = buildContents(body?.history, body?.question, body?.file);
  } catch (err) {
    if (err.message === 'UNSUPPORTED_FILE') {
      return res.status(400).json({ error: 'نوع الملف غير مدعوم. اختاري صورة (PNG/JPG/WEBP) أو PDF.' });
    }
    if (err.message === 'FILE_TOO_LARGE') {
      return res.status(413).json({ error: 'حجم الملف كبير جدًا (الحد الأقصى 4 ميجابايت تقريبًا).' });
    }
    return res.status(400).json({ error: 'من فضلك اكتبي سؤالك أولًا.' });
  }

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: {
          maxOutputTokens: 1500
        }
      })
    });

    const data = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      if (upstream.status === 429) {
        return res.status(429).json({
          error: 'تم الوصول للحد المجاني المؤقت الآن. جربي بعد دقيقة أو استخدمي الشروحات السريعة.'
        });
      }
      const msg = data?.error?.message || 'تعذر الحصول على رد من خدمة الذكاء الاصطناعي.';
      return res.status(502).json({ error: msg });
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const answer = parts
      .filter(p => typeof p.text === 'string' && !p.thought)
      .map(p => p.text)
      .join('\n')
      .trim();

    if (!answer) {
      return res.status(502).json({ error: 'لم يصل رد واضح، جربي صياغة السؤال بطريقة تانية.' });
    }

    return res.status(200).json({ answer, model });
  } catch {
    return res.status(502).json({ error: 'حصل خطأ في الاتصال بخدمة الذكاء الاصطناعي.' });
  }
}
