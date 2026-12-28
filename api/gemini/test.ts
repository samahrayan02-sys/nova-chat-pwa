import { classifyGeminiError, getGeminiClient, resolveSafeTextModel } from '../../server/geminiClient.js';

interface ReqLike {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: { model?: unknown };
}

interface ResLike {
  status: (code: number) => ResLike;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: ReqLike, res: ResLike) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, code: 'MODEL_ERROR', message: 'Method not allowed' });
    return;
  }

  const headerVal = req.headers['x-user-gemini-key'];
  const userKey = typeof headerVal === 'string' ? headerVal.trim() : '';
  const ai = getGeminiClient(userKey || undefined);
  if (!ai) {
    res.status(503).json({
      ok: false,
      code: 'INVALID_KEY',
      message:
        'متغير البيئة GEMINI_API_KEY غير مضبوط على السيرفر حالياً، يمكنك إدخال مفتاح بديل هنا أو ضبطه في إعدادات Vercel.',
    });
    return;
  }

  const model = resolveSafeTextModel(
    typeof req.body?.model === 'string' ? req.body.model : undefined,
  );
  const start = Date.now();
  try {
    await ai.interactions.create({
      model,
      input: 'Reply with OK',
      store: false,
    });
    const latencyMs = Date.now() - start;
    res.status(200).json({
      ok: true,
      model,
      latencyMs,
      message: `تم الاتصال بنجاح بـ Google Gemini (${model}) عبر السيرفر خلال ${latencyMs} مللي ثانية.`,
    });
  } catch (err) {
    const info = classifyGeminiError(err);
    res.status(info.status).json({
      ok: false,
      code: info.code,
      message: info.message,
      latencyMs: Date.now() - start,
    });
  }
}
