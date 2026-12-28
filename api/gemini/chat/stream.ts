import {
  buildNovaSystemInstruction,
  classifyGeminiError,
  getGeminiClient,
  resolveSafeTextModel,
} from '../../../server/geminiClient.js';

interface ReqLike {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: {
    messages?: { role?: string; content?: string }[];
    model?: unknown;
    systemInstruction?: unknown;
  };
}

interface ResLike {
  status: (code: number) => ResLike;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
  write: (chunk: string) => boolean;
  end: () => void;
  writableEnded?: boolean;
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

  const messages = Array.isArray(req.body?.messages) ? req.body!.messages : [];
  if (!messages.length) {
    res.status(400).json({ code: 'MODEL_ERROR', message: 'Messages are required.' });
    return;
  }

  const model = resolveSafeTextModel(
    typeof req.body?.model === 'string' ? req.body.model : undefined,
  );
  const sys =
    typeof req.body?.systemInstruction === 'string' && req.body.systemInstruction.trim()
      ? req.body.systemInstruction
      : buildNovaSystemInstruction('Rayan Samah | Zynex AI');

  const inputPayload =
    messages.length === 1
      ? String(messages[0]?.content || '').slice(0, 16000)
      : messages.slice(-24).map((m) => ({
          type: (m.role === 'assistant' ? 'model_output' : 'user_input') as
            | 'model_output'
            | 'user_input',
          content: [{ type: 'text' as const, text: String(m.content || '').slice(0, 16000) }],
        }));

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  try {
    const stream = await ai.interactions.create({
      model,
      input: inputPayload,
      system_instruction: sys,
      stream: true,
      store: false,
    });

    for await (const event of stream) {
      if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
        res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
      }
    }
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err) {
    const info = classifyGeminiError(err);
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify({ error: { code: info.code, message: info.message } })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }
}
