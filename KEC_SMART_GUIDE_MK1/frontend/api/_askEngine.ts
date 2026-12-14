export interface SearchSnippet {
  title: string;
  url: string;
  snippet: string;
}

export interface ConversationTurn {
  question: string;
  answer: string;
}

export interface FirebaseContextItem {
  title: string;
  content: string;
}

export interface AskEngineEnv {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  OPENAI_API_KEY?: string;
  GROQ_API_KEY?: string;
  OPENROUTER_API_KEY?: string;
  WEB_SEARCH_PROVIDER?: string;
  WEB_SEARCH_API_KEY?: string;
  SERPER_API_KEY?: string;
  TAVILY_API_KEY?: string;
  GOOGLE_CSE_ID?: string;
}

export interface AskEngineResponse {
  statusCode: number;
  payload: {
    ok: boolean;
    configured?: boolean;
    providerUsed?: string;
    responseLanguage?: 'en' | 'ta';
    sourceType?: 'GOOGLE_AI_FALLBACK' | 'GOOGLE_SEARCH_ONLY' | 'UNCONFIGURED';
    answer?: string;
    sources?: Array<{ title: string; url?: string }>;
    error?: string;
  };
}

function getLiveDateTimeContext(): string {
  const now = new Date();
  const ist = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(now);
  return `Current real-world date and time (India / IST): ${ist} (ISO UTC: ${now.toISOString()}).`;
}

function detectRequestedLanguage(
  question: string,
  requested?: string
): 'en' | 'ta' {
  if (/[\u0B80-\u0BFF]/.test(question)) return 'ta';
  if (/\b(in tamil|speak tamil|tamil la|tamil)\b/i.test(question)) return 'ta';
  if (/\b(in english|speak english)\b/i.test(question)) return 'en';
  return requested === 'ta' ? 'ta' : 'en';
}

function isFollowUpQuestion(question: string): boolean {
  const trimmed = question.trim().toLowerCase();
  if (trimmed.length <= 45) {
    return /\b(this|that|it|them|more|detail|details|elaborate|explain again|clarify|example|examples|tamil|why|how)\b/.test(
      trimmed
    );
  }
  return /^(explain|tell me more|elaborate|more about|what about|and |also |in detail)/i.test(
    trimmed
  );
}

function rewriteCollegeReferences(raw: string): string {
  return raw
    .replace(/\b(our college|my college|this college|the college|our campus|our institute)\b/gi, 'Kongu Engineering College')
    .replace(/\bkec\b/gi, 'Kongu Engineering College');
}

function isCollegeSpecificQuestion(raw: string): boolean {
  return /\b(kongu|kec|our college|my college|this college|our campus|principal|correspondent|hod|hostel|placement|admission|department|library|canteen|bus)\b/i.test(
    raw
  );
}

function extractCleanTopic(raw: string): string {
  return rewriteCollegeReferences(raw)
    .replace(
      /\b(explain me about|explain about|tell me about|explain this in detail|explain in detail|explain this|who is the|who is|what is the|what is|define|elaborate on|in detail|in tamil|in english|please)\b/gi,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function buildSearchQuery(question: string, history: ConversationTurn[]): string {
  const cleaned = extractCleanTopic(question);
  if (history.length > 0 && (!cleaned || isFollowUpQuestion(question))) {
    for (let i = history.length - 1; i >= 0; i--) {
      const candidate = extractCleanTopic(history[i].question);
      if (candidate.length >= 3) {
        return candidate.slice(0, 140);
      }
    }
  }
  const base = cleaned || rewriteCollegeReferences(question);
  if (isCollegeSpecificQuestion(question) && !/kongu engineering college/i.test(base)) {
    return `${base} Kongu Engineering College`.slice(0, 160);
  }
  return base.slice(0, 160);
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs = 1500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function searchGoogleCse(
  query: string,
  apiKey: string,
  cseId: string
): Promise<SearchSnippet[]> {
  const url = new URL('https://www.googleapis.com/customsearch/v1');
  url.searchParams.set('key', apiKey);
  url.searchParams.set('cx', cseId);
  url.searchParams.set('q', query);
  url.searchParams.set('num', '4');

  const resp = await fetchWithTimeout(url.toString(), {}, 2500);
  if (!resp.ok) throw new Error(`Google CSE error: HTTP ${resp.status}`);
  const data = (await resp.json()) as {
    items?: Array<{ title?: string; link?: string; snippet?: string }>;
  };
  return (data.items ?? []).map((item) => ({
    title: item.title ?? 'Google Result',
    url: item.link ?? '',
    snippet: item.snippet ?? '',
  }));
}

async function searchSerper(query: string, apiKey: string): Promise<SearchSnippet[]> {
  const resp = await fetchWithTimeout(
    'https://google.serper.dev/search',
    {
      method: 'POST',
      headers: { 'X-API-KEY': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: query, num: 4 }),
    },
    2500
  );
  if (!resp.ok) throw new Error(`Serper API error: HTTP ${resp.status}`);
  const data = (await resp.json()) as {
    organic?: Array<{ title?: string; link?: string; snippet?: string }>;
  };
  return (data.organic ?? []).map((item) => ({
    title: item.title ?? 'Google Result',
    url: item.link ?? '',
    snippet: item.snippet ?? '',
  }));
}

async function searchTavily(query: string, apiKey: string): Promise<SearchSnippet[]> {
  const resp = await fetchWithTimeout(
    'https://api.tavily.com/search',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        max_results: 4,
        search_depth: 'basic',
      }),
    },
    2500
  );
  if (!resp.ok) throw new Error(`Tavily API error: HTTP ${resp.status}`);
  const data = (await resp.json()) as {
    results?: Array<{ title?: string; url?: string; content?: string }>;
  };
  return (data.results ?? []).map((item) => ({
    title: item.title ?? 'Web Result',
    url: item.url ?? '',
    snippet: item.content ?? '',
  }));
}

async function searchWikipediaAndDuckDuckGo(
  query: string,
  language: 'en' | 'ta'
): Promise<SearchSnippet[]> {
  const wikiHost = language === 'ta' ? 'ta.wikipedia.org' : 'en.wikipedia.org';
  const wikiUrl = `https://${wikiHost}/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
    query
  )}&gsrlimit=2&prop=extracts&exintro=1&explaintext=1&exchars=950&format=json&origin=*`;
  const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(
    query
  )}&format=json&no_html=1&skip_disambig=1`;

  const [wikiRes, ddgRes] = await Promise.allSettled([
    fetchWithTimeout(wikiUrl, {}, 1800),
    fetchWithTimeout(ddgUrl, {}, 1500),
  ]);

  const snippets: SearchSnippet[] = [];

  if (wikiRes.status === 'fulfilled' && wikiRes.value.ok) {
    try {
      const data = (await wikiRes.value.json()) as {
        query?: {
          pages?: Record<
            string,
            { pageid?: number; title?: string; extract?: string; index?: number }
          >;
        };
      };
      const pages = Object.values(data.query?.pages ?? {}).sort(
        (a, b) => (a.index ?? 99) - (b.index ?? 99)
      );
      for (const page of pages) {
        const cleanExtract = (page.extract ?? '').trim();
        if (cleanExtract) {
          snippets.push({
            title: page.title ?? 'Reference',
            url: page.pageid
              ? `https://${wikiHost}/?curid=${page.pageid}`
              : `https://${wikiHost}`,
            snippet: cleanExtract,
          });
        }
      }
    } catch {
      // Ignore parse error
    }
  }

  if (ddgRes.status === 'fulfilled' && ddgRes.value.ok) {
    try {
      const ddg = (await ddgRes.value.json()) as {
        Heading?: string;
        AbstractText?: string;
        AbstractURL?: string;
      };
      if (ddg.AbstractText) {
        snippets.push({
          title: ddg.Heading || 'Web Summary',
          url: ddg.AbstractURL || 'https://duckduckgo.com',
          snippet: ddg.AbstractText,
        });
      }
    } catch {
      // Ignore parse error
    }
  }

  // Filter out off-topic Wikipedia hits (e.g., "Victoria Principal" when asking about Kongu Engineering College)
  const requireKongu = isCollegeSpecificQuestion(query) && /kongu/i.test(query);
  const filtered = snippets.filter((s) => {
    const combined = `${s.title} ${s.snippet}`.toLowerCase();
    if (requireKongu && !combined.includes('kongu')) {
      return false;
    }
    return true;
  });

  return filtered;
}

const KEC_VERIFIED_FACT_SHEET = `
Verified Kongu Engineering College (https://kongu.ac.in/) Facts:
- Institution: Kongu Engineering College (KEC), Perundurai, Erode - 638 060, Tamil Nadu, India. Autonomous, Anna University affiliated, NAAC A++ accredited. Established 1984 under KVITT Trust.
- Route from Perundurai: Head along Perundurai Railway Station Road (Thoppupalayam route); campus is ~3 km from Perundurai Bus Stand (~10-12 minutes by bus, car, or auto).
- Principal: Dr. R. Parameshwaran (ME, PhD). Correspondent: Thiru. E.R.K. Krishnan (M.Com.).
- Office Timings & Contacts: Mon-Sat 9:00 AM - 5:00 PM | Phone: 04294-226555, 226666, 226500 | Email: principal@kongu.ac.in.
- Central Library: Working days 8:00 AM - 8:00 PM; Holidays 9:00 AM - 5:00 PM (101,000+ books, KOHA WebOPAC, RFID).
- Department HoDs: ECE - Dr. T. Meeradevi; CSE - Dr. S. Malliga; IT - Dr. S. Varadhaganapathy; EEE - Dr. M. Karthik; Mechanical - Dr. P. Selvakumar; Civil - Dr. S. Balaji.
- UG Programmes: Civil, Mechanical, ECE, CSE, EEE, EIE, Mechatronics, Automobile, CSD, VLSI Design & Tech, Chemical, IT, Food Tech, AI & ML, AI & DS, B.Arch.
- PG Programmes: M.E. (CSE, VLSI, Structural, Robotics & AI, Power & Energy, Material Science), M.Tech. (Food Tech, Cyber Security), MBA, MCA, Ph.D.
- Placement Cell: Dean Mr. C. Chandramohan (96778 51471), Placement Officer Mr. P. Dhakshinamoorthy (9790004095), Phone 04294-226644 / 226564, Email placement@kongu.ac.in.
- Hostels: 7 Boys hostels (incl. Dheeran, Valluvar, Ilango, Bharathi) & Girls hostels (Kaveri, Amaravathi, Bhavani); Associate Warden Dr. K. Kannan (04294-226602), Deputy Warden Dr. K. Manjula Rani.
- Admissions & Scholarships: UG via TNEA + Management quota; PG via GATE/TANCET/MAT; Top 5% academic fee waiver, First-Gen Graduate, Sports & Govt scholarships.
- Campus Facilities: Bus fleet (Erode ~20 buses, Gobi, Sathyamangalam), 24/7 medical dispensary & ambulance, indoor stadium & gym, TBI@KEC (DST startup incubator), 27+ clubs, NSS & NCC.
`.trim();

function buildSystemInstruction(
  language: 'en' | 'ta',
  detailed: boolean,
  snippets: SearchSnippet[],
  includeKecFacts: boolean,
  firebaseContext: FirebaseContextItem[] = []
): string {
  const lengthHint = detailed
    ? 'Provide a comprehensive, well-structured, deep explanation covering definition, how it works, key properties, and real-world details in clear paragraphs without markdown asterisks or hashtags.'
    : 'Answer ONLY what was specifically asked—directly, accurately, and concisely in 1-3 clear sentences without adding unrequested facts (e.g., if asked only for the Principal, give only the Principal, not the Correspondent or HoDs). Use plain readable text without markdown asterisks or hashtags.';

  const langInstruction =
    language === 'ta'
      ? `Respond strictly in natural, fluent Tamil (தமிழ்). ${lengthHint}`
      : `Respond in clear, natural English. ${lengthHint}`;

  const kecBlock = includeKecFacts ? `\n\n${KEC_VERIFIED_FACT_SHEET}` : '';

  const fbBlock =
    firebaseContext.length > 0
      ? `\n\nOptional Firebase Admin Notes (use ONLY if directly relevant to the user's question):\n${firebaseContext
          .map((f) => `- ${f.title}: ${f.content}`)
          .join('\n')}`
      : '';

  const contextBlock =
    snippets.length > 0
      ? `\n\nLive Web Context:\n${snippets
          .map((s, idx) => `[${idx + 1}] ${s.title} (${s.url}): ${s.snippet}`)
          .join('\n')}`
      : '';

  return (
    'You are KEC Smart Guide MK1, an accurate, friendly AI voice assistant at Kongu Engineering College (Perundurai, Erode, Tamil Nadu). ' +
    'Whenever the visitor says "our college", "my college", "this college", or "KEC", they mean Kongu Engineering College, Perundurai. ' +
    `${getLiveDateTimeContext()} ` +
    'Follow the conversation history carefully: if the visitor asks a follow-up like "explain this in detail", elaborate directly on the topic from the previous turn. ' +
    'Use Verified KEC Facts and Live Web Context to answer ONLY the exact question asked; never dump unrelated database paragraphs. ' +
    langInstruction +
    kecBlock +
    fbBlock +
    contextBlock
  );
}

async function callGeminiModel(
  model: string,
  systemInstruction: string,
  history: ConversationTurn[],
  question: string,
  apiKey: string,
  detailed: boolean,
  enableGoogleSearch: boolean
): Promise<{ answer: string; sources: Array<{ title: string; url?: string }> }> {
  const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

  for (const turn of history.slice(-6)) {
    if (turn.question.trim() && turn.answer.trim()) {
      contents.push({ role: 'user', parts: [{ text: turn.question.trim() }] });
      contents.push({ role: 'model', parts: [{ text: turn.answer.trim() }] });
    }
  }
  contents.push({ role: 'user', parts: [{ text: question }] });

  const generationConfig: Record<string, unknown> = {
    temperature: 0.35,
    maxOutputTokens: detailed ? 1050 : 750,
  };
  if (model.includes('gemini-3')) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  const body: Record<string, unknown> = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents,
    generationConfig,
  };

  if (enableGoogleSearch) {
    body.tools = [{ google_search: {} }];
  }

  let resp = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    6500
  );

  // Quick single retry on transient 503 overload
  if (resp.status === 503) {
    resp = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
      6500
    );
  }

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Gemini ${model} (${resp.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await resp.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
      groundingMetadata?: {
        groundingChunks?: Array<{ web?: { title?: string; uri?: string } }>;
      };
    }>;
  };

  const candidate = data.candidates?.[0];
  const answer = candidate?.content?.parts?.map((p) => p.text ?? '').join('').trim();
  if (!answer) {
    throw new Error(`Gemini ${model} returned empty answer`);
  }

  const groundingSources =
    candidate?.groundingMetadata?.groundingChunks
      ?.map((chunk) => ({
        title: chunk.web?.title || 'Google Search Source',
        url: chunk.web?.uri,
      }))
      .filter((s) => Boolean(s.url)) ?? [];

  return { answer, sources: groundingSources };
}

async function callOpenAiCompatible(
  url: string,
  apiKey: string,
  model: string,
  systemPrompt: string,
  history: ConversationTurn[],
  question: string,
  detailed: boolean,
  extraHeaders?: Record<string, string>
): Promise<string> {
  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemPrompt },
  ];

  for (const turn of history.slice(-6)) {
    if (turn.question.trim() && turn.answer.trim()) {
      messages.push({ role: 'user', content: turn.question.trim() });
      messages.push({ role: 'assistant', content: turn.answer.trim() });
    }
  }
  messages.push({ role: 'user', content: question });

  const resp = await fetchWithTimeout(
    url,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...(extraHeaders ?? {}),
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.35,
        max_tokens: detailed ? 1000 : 700,
      }),
    },
    10000
  );

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Provider ${model} (${resp.status}): ${errText.slice(0, 160)}`);
  }

  const data = (await resp.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const answer = data.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new Error(`Provider ${model} returned empty answer`);
  return answer;
}

export async function runAskFallback(
  questionRaw: string,
  languageRaw: string | undefined,
  env: AskEngineEnv,
  historyRaw: ConversationTurn[] = [],
  firebaseContextRaw: FirebaseContextItem[] = []
): Promise<AskEngineResponse> {
  const question = questionRaw.trim();
  const language = detectRequestedLanguage(question, languageRaw);
  const history = Array.isArray(historyRaw) ? historyRaw.slice(-6) : [];
  const detailed = /\b(detail|details|elaborate|deep|step by step|full|more)\b/i.test(question);

  if (!question) {
    return { statusCode: 400, payload: { ok: false, error: 'Question is required.' } };
  }

  const lower = question.toLowerCase();
  const isPureDateTimeQuery =
    /\b(date today|today'?s date|current date|what day is today|what time is it|current time)\b/.test(
      lower
    );

  if (isPureDateTimeQuery && language === 'en') {
    return {
      statusCode: 200,
      payload: {
        ok: true,
        configured: true,
        providerUsed: 'server-clock',
        responseLanguage: 'en',
        sourceType: 'GOOGLE_AI_FALLBACK',
        answer: getLiveDateTimeContext(),
        sources: [],
      },
    };
  }

  const geminiKey = env.GEMINI_API_KEY?.trim();
  const openaiKey = env.OPENAI_API_KEY?.trim();
  const groqKey = env.GROQ_API_KEY?.trim();
  const openrouterKey = env.OPENROUTER_API_KEY?.trim();
  const searchProvider = (env.WEB_SEARCH_PROVIDER || 'auto').toLowerCase();
  const searchKey = env.WEB_SEARCH_API_KEY?.trim() || '';
  const serperKey = env.SERPER_API_KEY?.trim() || (searchProvider === 'serper' ? searchKey : '');
  const tavilyKey = env.TAVILY_API_KEY?.trim() || (searchProvider === 'tavily' ? searchKey : '');
  const cseId = env.GOOGLE_CSE_ID?.trim() || '';

  const searchQuery = buildSearchQuery(question, history);

  // Step 1: Fetch web context quickly in parallel (max 1.5-2.5s)
  let snippets: SearchSnippet[] = [];
  try {
    if (serperKey) {
      snippets = await searchSerper(searchQuery, serperKey);
    } else if (tavilyKey) {
      snippets = await searchTavily(searchQuery, tavilyKey);
    } else if (searchProvider === 'google_cse' && searchKey && cseId) {
      snippets = await searchGoogleCse(searchQuery, searchKey, cseId);
    } else if (!isPureDateTimeQuery) {
      snippets = await searchWikipediaAndDuckDuckGo(searchQuery, language);
      if (snippets.length === 0 && language === 'ta') {
        snippets = await searchWikipediaAndDuckDuckGo(searchQuery, 'en');
      }
    }
  } catch {
    snippets = [];
  }

  const includeKecFacts =
    isCollegeSpecificQuestion(question) ||
    history.some((h) => isCollegeSpecificQuestion(h.question));
  const firebaseContext = Array.isArray(firebaseContextRaw)
    ? firebaseContextRaw.slice(0, 3)
    : [];
  const systemInstruction = buildSystemInstruction(
    language,
    detailed,
    snippets,
    includeKecFacts,
    firebaseContext
  );
  const errors: string[] = [];

  // Step 2: Primary Gemini call (fast multi-turn with context; only enable google_search if explicitly forced)
  if (geminiKey) {
    const primaryModel = env.GEMINI_MODEL || 'gemini-flash-lite-latest';
    const forceGrounding = searchProvider === 'gemini_grounding';

    if (forceGrounding) {
      try {
        const grounded = await callGeminiModel(
          primaryModel,
          systemInstruction,
          history,
          question,
          geminiKey,
          detailed,
          true
        );
        return {
          statusCode: 200,
          payload: {
            ok: true,
            configured: true,
            providerUsed: `${primaryModel}+google_search`,
            responseLanguage: language,
            sourceType: 'GOOGLE_AI_FALLBACK',
            answer: grounded.answer,
            sources: grounded.sources.length > 0
              ? grounded.sources
              : snippets.map((s) => ({ title: s.title, url: s.url })),
          },
        };
      } catch (err) {
        errors.push(err instanceof Error ? err.message : 'Gemini grounding failed');
      }
    }

    const modelCandidates = Array.from(
      new Set([
        primaryModel,
        'gemini-flash-lite-latest',
        'gemini-3-flash-preview',
        'gemini-flash-latest',
        'gemma-4-26b-a4b-it',
      ])
    );

    for (const modelCandidate of modelCandidates) {
      try {
        const res = await callGeminiModel(
          modelCandidate,
          systemInstruction,
          history,
          question,
          geminiKey,
          detailed,
          false
        );
        return {
          statusCode: 200,
          payload: {
            ok: true,
            configured: true,
            providerUsed: modelCandidate,
            responseLanguage: language,
            sourceType: 'GOOGLE_AI_FALLBACK',
            answer: res.answer,
            sources: snippets.map((s) => ({ title: s.title, url: s.url })),
          },
        };
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `${modelCandidate} failed`);
      }
    }
  }

  // Step 3: Secondary AI platform fallbacks (Groq, OpenAI, OpenRouter)
  if (groqKey) {
    try {
      const answer = await callOpenAiCompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        groqKey,
        'llama-3.3-70b-versatile',
        systemInstruction,
        history,
        question,
        detailed
      );
      return {
        statusCode: 200,
        payload: {
          ok: true,
          configured: true,
          providerUsed: 'groq/llama-3.3-70b',
          responseLanguage: language,
          sourceType: 'GOOGLE_AI_FALLBACK',
          answer,
          sources: snippets.map((s) => ({ title: s.title, url: s.url })),
        },
      };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'Groq failed');
    }
  }

  if (openaiKey) {
    try {
      const answer = await callOpenAiCompatible(
        'https://api.openai.com/v1/chat/completions',
        openaiKey,
        'gpt-4o-mini',
        systemInstruction,
        history,
        question,
        detailed
      );
      return {
        statusCode: 200,
        payload: {
          ok: true,
          configured: true,
          providerUsed: 'openai/gpt-4o-mini',
          responseLanguage: language,
          sourceType: 'GOOGLE_AI_FALLBACK',
          answer,
          sources: snippets.map((s) => ({ title: s.title, url: s.url })),
        },
      };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'OpenAI failed');
    }
  }

  if (openrouterKey) {
    try {
      const answer = await callOpenAiCompatible(
        'https://openrouter.ai/api/v1/chat/completions',
        openrouterKey,
        'google/gemini-2.0-flash-001',
        systemInstruction,
        history,
        question,
        detailed,
        { 'HTTP-Referer': 'https://kec-smart-guide-mk1.vercel.app' }
      );
      return {
        statusCode: 200,
        payload: {
          ok: true,
          configured: true,
          providerUsed: 'openrouter',
          responseLanguage: language,
          sourceType: 'GOOGLE_AI_FALLBACK',
          answer,
          sources: snippets.map((s) => ({ title: s.title, url: s.url })),
        },
      };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'OpenRouter failed');
    }
  }

  if (isPureDateTimeQuery) {
    return {
      statusCode: 200,
      payload: {
        ok: true,
        configured: true,
        providerUsed: 'server-clock',
        responseLanguage: language,
        sourceType: 'GOOGLE_AI_FALLBACK',
        answer: getLiveDateTimeContext(),
        sources: [],
      },
    };
  }

  // Only use raw web-snippets fallback if a snippet actually matches the core topic keyword (never return generic overview for specific questions)
  const coreTopicWords = extractCleanTopic(question)
    .toLowerCase()
    .replace(/\b(kongu|engineering|college|perundurai|erode)\b/g, '')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  const relevantSnippets =
    coreTopicWords.length === 0
      ? snippets
      : snippets.filter((s) => {
          const text = `${s.title} ${s.snippet}`.toLowerCase();
          return coreTopicWords.some((w) => {
            const stem = w.length > 6 ? w.slice(0, 6) : w;
            return text.includes(w) || text.includes(stem);
          });
        });

  if (relevantSnippets.length > 0) {
    const cleanAnswer = detailed
      ? relevantSnippets.map((s) => s.snippet).join('\n\n')
      : relevantSnippets[0].snippet;
    return {
      statusCode: 200,
      payload: {
        ok: true,
        configured: true,
        providerUsed: 'web-snippets',
        responseLanguage: language,
        sourceType: 'GOOGLE_SEARCH_ONLY',
        answer: cleanAnswer,
        sources: relevantSnippets.map((s) => ({ title: s.title, url: s.url })),
      },
    };
  }

  return {
    statusCode: 200,
    payload: {
      ok: false,
      configured: Boolean(geminiKey || openaiKey || groqKey || openrouterKey),
      responseLanguage: language,
      sourceType: 'UNCONFIGURED',
      answer: isCollegeSpecificQuestion(question)
        ? 'I could not verify that Kongu Engineering College detail right now because the live Google Search API (SERPER_API_KEY / TAVILY_API_KEY) is not configured and the AI quota is currently busy. Please add this record in the Admin Panel (/admin) or configure a Search/AI key in Vercel.'
        : errors.length > 0
        ? `AI service is temporarily busy (${errors[0]}). Please try again in a few seconds.`
        : 'No AI or Search API keys are configured on the server yet.',
      sources: [],
    },
  };
}
