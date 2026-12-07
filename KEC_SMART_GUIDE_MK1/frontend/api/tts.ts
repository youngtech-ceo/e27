import { runNeuralTts } from './_ttsEngine';

interface ReqLike {
  method?: string;
  body?: unknown;
}

interface ResLike {
  status: (code: number) => ResLike;
  json: (payload: unknown) => void;
  send: (body: Buffer) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: ReqLike, res: ResLike): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as {
    text?: string;
    language?: string;
  };

  const result = await runNeuralTts(body?.text ?? '', body?.language, process.env);
  res.setHeader('Content-Type', result.contentType);
  if (result.audioBuffer) {
    res.status(result.statusCode).send(result.audioBuffer);
    return;
  }
  res.status(result.statusCode).json({ error: result.error ?? 'TTS unavailable' });
}
