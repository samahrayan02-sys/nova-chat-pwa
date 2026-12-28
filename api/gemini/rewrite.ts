import { classifyGeminiError, getGeminiClient, resolveSafeTextModel } from '../../server/geminiClient.js';

interface ReqLike {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: { text?: unknown; model?: unknown };
}

interface ResLike {
  status: (code: number) => ResLike;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: ReqLike, res: ResLike) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ code: 'MODEL_ERROR', message: 'Method not allowed' });
    return;
  }

  const headerVal = req.headers['x-user-gemini-key'];
  const userKey = typeof headerVal === 'string' ? headerVal.trim() : '';
  const ai = getGeminiClient(userKey || undefined);
  if (!ai) {
    res.status(503).json({
      code: 'INVALID_KEY',
      message: 'عذراً، الخدمة قيد التحديث حالياً وستعود للعمل قريباً. يرجى المحاولة مرة أخرى لاحقاً.',
    });
    return;
  }

  const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 10000) : '';
  if (!text) {
    res.status(400).json({ code: 'MODEL_ERROR', message: 'Text to rewrite is required.' });
    return;
  }

  const model = resolveSafeTextModel(
    typeof req.body?.model === 'string' ? req.body.model : undefined,
  );

  try {
    const result = await ai.interactions.create({
      model,
      input: text,
      system_instruction:
        'Rewrite the provided message in a noticeably warmer, positive, encouraging, and supportive tone while strictly preserving its core meaning, facts, and structure (including code blocks if present). ALWAYS reply in the EXACT same language as the input message. Output ONLY the rewritten message with no preamble or quotes.',
      store: false,
    });
    const rewritten = (result.output_text || '').trim();
    if (!rewritten) {
      res.status(502).json({ code: 'MODEL_ERROR', message: 'Could not generate a rewritten version.' });
      return;
    }
    res.status(200).json({ rewritten });
  } catch (err) {
    const info = classifyGeminiError(err);
    res.status(info.status).json({ code: info.code, message: info.message });
  }
}
