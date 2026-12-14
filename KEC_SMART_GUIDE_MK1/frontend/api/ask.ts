import { ConversationTurn, FirebaseContextItem, runAskFallback } from './_askEngine';

interface ReqLike {
  method?: string;
  body?: unknown;
}

interface ResLike {
  status: (code: number) => ResLike;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: ReqLike, res: ResLike): Promise<void> {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed. Use POST.' });
    return;
  }

  const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as {
    question?: string;
    language?: string;
    history?: ConversationTurn[];
    firebaseContext?: FirebaseContextItem[];
  };

  const result = await runAskFallback(
    body?.question ?? '',
    body?.language,
    process.env,
    body?.history ?? [],
    body?.firebaseContext ?? []
  );
  res.status(result.statusCode).json(result.payload);
}
