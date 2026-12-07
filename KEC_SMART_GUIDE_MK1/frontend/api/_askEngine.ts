export interface SearchSnippet {
  title: string;
  url: string;
  snippet: string;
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

  const resp = await fetch(url.toString());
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
  const resp = await fetch('https://google.serper.dev/search', {
    method: 'POST',
    headers: { 'X-API-KEY': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: query, num: 4 }),
  });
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
  const resp = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      max_results: 4,
      search_depth: 'basic',
    }),
  });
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

async function searchWikipediaAndDuckDuckGo(query: string): Promise<SearchSnippet[]> {
  const snippets: SearchSnippet[] = [];
  try {
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      query
    )}&srlimit=3&format=json&origin=*`;
    const wikiResp = await fetch(wikiUrl);
    if (wikiResp.ok) {
      const data = (await wikiResp.json()) as {
        query?: {
          search?: Array<{ title?: string; snippet?: string; pageid?: number }>;
        };
      };
      for (const item of data.query?.search ?? []) {
        const cleanSnippet = (item.snippet ?? '').replace(/<[^>]+>/g, '').trim();
        if (cleanSnippet) {
          snippets.push({
            title: `Wikipedia: ${item.title ?? 'Article'}`,
            url: item.pageid
              ? `https://en.wikipedia.org/?curid=${item.pageid}`
              : 'https://en.wikipedia.org',
            snippet: cleanSnippet,
          });
        }
      }
    }
  } catch {
    // Non-fatal fallback
  }

  try {
    const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(
      query
    )}&format=json&no_html=1&skip_disambig=1`;
    const ddgResp = await fetch(ddgUrl);
    if (ddgResp.ok) {
      const ddg = (await ddgResp.json()) as {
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
    }
  } catch {
    // Non-fatal fallback
  }

  return snippets;
}

function buildSystemPrompt(language: 'en' | 'ta', snippets: SearchSnippet[]): string {
  const langInstruction =
    language === 'ta'
      ? 'Respond naturally and conversationally in Tamil (தமிழ்), suitable for spoken voice output.'
      : 'Respond naturally and conversationally in plain spoken English (no markdown asterisks or bullet lists), in 2-3 clear sentences.';

  const contextBlock =
    snippets.length > 0
      ? `\n\nLive Web Context:\n${snippets
          .map((s, idx) => `[${idx + 1}] ${s.title} (${s.url}): ${s.snippet}`)
          .join('\n')}`
      : '';

  return (
    'You are KEC Smart Guide MK1, a warm, friendly AI assistant for Kongu Engineering College (Perundurai, Erode, Tamil Nadu). ' +
    `${getLiveDateTimeContext()} ` +
    'Answer the visitor directly and naturally like a helpful voice assistant. ' +
    'Use the live date/time above for any date, day, or time questions. ' +
    'If answering general or campus questions using Live Web Context, summarize accurately without inventing unverified numbers or rules. ' +
    langInstruction +
    contextBlock
  );
}

async function callGeminiModel(
  model: string,
  promptText: string,
  apiKey: string,
  enableGoogleSearch: boolean
): Promise<{ answer: string; sources: Array<{ title: string; url?: string }> }> {
  const body: Record<string, unknown> = {
    contents: [{ role: 'user', parts: [{ text: promptText }] }],
  };
  if (enableGoogleSearch) {
    body.tools = [{ google_search: {} }];
  }

  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );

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
  question: string,
  extraHeaders?: Record<string, string>
): Promise<string> {
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...(extraHeaders ?? {}),
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: question },
      ],
      temperature: 0.4,
      max_tokens: 300,
    }),
  });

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
  env: AskEngineEnv
): Promise<AskEngineResponse> {
  const question = questionRaw.trim();
  const language: 'en' | 'ta' = languageRaw === 'ta' ? 'ta' : 'en';

  if (!question) {
    return { statusCode: 400, payload: { ok: false, error: 'Question is required.' } };
  }

  // Direct fast answer for date/time if offline or to ensure zero failure
  const lower = question.toLowerCase();
  const isPureDateTimeQuery =
    /\b(date today|today'?s date|current date|what day is today|what time is it|current time)\b/.test(
      lower
    );

  const geminiKey = env.GEMINI_API_KEY?.trim();
  const openaiKey = env.OPENAI_API_KEY?.trim();
  const groqKey = env.GROQ_API_KEY?.trim();
  const openrouterKey = env.OPENROUTER_API_KEY?.trim();
  const searchProvider = (env.WEB_SEARCH_PROVIDER || 'auto').toLowerCase();
  const searchKey = env.WEB_SEARCH_API_KEY?.trim() || '';
  const serperKey = env.SERPER_API_KEY?.trim() || (searchProvider === 'serper' ? searchKey : '');
  const tavilyKey = env.TAVILY_API_KEY?.trim() || (searchProvider === 'tavily' ? searchKey : '');
  const cseId = env.GOOGLE_CSE_ID?.trim() || '';

  // Step 1: Collect live web snippets from configured search APIs
  let snippets: SearchSnippet[] = [];
  try {
    if (serperKey) {
      snippets = await searchSerper(question, serperKey);
    } else if (tavilyKey) {
      snippets = await searchTavily(question, tavilyKey);
    } else if (searchProvider === 'google_cse' && searchKey && cseId) {
      snippets = await searchGoogleCse(question, searchKey, cseId);
    }
  } catch {
    snippets = [];
  }

  const errors: string[] = [];

  // Step 2: Try Gemini (first with google_search grounding if configured, then without grounding + live Wikipedia/DDG snippets)
  if (geminiKey) {
    const primaryModel = env.GEMINI_MODEL || 'gemini-3-flash-preview';
    const tryGrounding =
      snippets.length === 0 &&
      !isPureDateTimeQuery &&
      (searchProvider === 'gemini_grounding' || searchProvider === 'auto');

    if (tryGrounding) {
      try {
        const prompt = `${buildSystemPrompt(language, [])}\n\nVisitor Question: ${question}`;
        const grounded = await callGeminiModel(primaryModel, prompt, geminiKey, true);
        return {
          statusCode: 200,
          payload: {
            ok: true,
            configured: true,
            providerUsed: `${primaryModel}+google_search`,
            sourceType: 'GOOGLE_AI_FALLBACK',
            answer: grounded.answer,
            sources: grounded.sources,
          },
        };
      } catch (err) {
        errors.push(err instanceof Error ? err.message : 'Gemini grounding failed');
      }
    }

    // Populate Wikipedia/DDG snippets if paid search didn't run and query isn't pure date/time
    if (snippets.length === 0 && !isPureDateTimeQuery) {
      snippets = await searchWikipediaAndDuckDuckGo(question);
    }

    for (const modelCandidate of [primaryModel, 'gemma-4-26b-a4b-it']) {
      try {
        const prompt = `${buildSystemPrompt(language, snippets)}\n\nVisitor Question: ${question}`;
        const res = await callGeminiModel(modelCandidate, prompt, geminiKey, false);
        return {
          statusCode: 200,
          payload: {
            ok: true,
            configured: true,
            providerUsed: modelCandidate,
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
  if (snippets.length === 0 && !isPureDateTimeQuery) {
    snippets = await searchWikipediaAndDuckDuckGo(question);
  }
  const sysPrompt = buildSystemPrompt(language, snippets);

  if (groqKey) {
    try {
      const answer = await callOpenAiCompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        groqKey,
        'llama-3.3-70b-versatile',
        sysPrompt,
        question
      );
      return {
        statusCode: 200,
        payload: {
          ok: true,
          configured: true,
          providerUsed: 'groq/llama-3.3-70b',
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
        sysPrompt,
        question
      );
      return {
        statusCode: 200,
        payload: {
          ok: true,
          configured: true,
          providerUsed: 'openai/gpt-4o-mini',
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
        sysPrompt,
        question,
        { 'HTTP-Referer': 'https://kec-smart-guide-mk1.vercel.app' }
      );
      return {
        statusCode: 200,
        payload: {
          ok: true,
          configured: true,
          providerUsed: 'openrouter',
          sourceType: 'GOOGLE_AI_FALLBACK',
          answer,
          sources: snippets.map((s) => ({ title: s.title, url: s.url })),
        },
      };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'OpenRouter failed');
    }
  }

  // Step 4: Live Date/Time or Raw Web Snippet fallback if all LLMs failed/unconfigured
  if (isPureDateTimeQuery) {
    return {
      statusCode: 200,
      payload: {
        ok: true,
        configured: true,
        providerUsed: 'server-clock',
        sourceType: 'GOOGLE_AI_FALLBACK',
        answer: getLiveDateTimeContext(),
        sources: [],
      },
    };
  }

  if (snippets.length > 0) {
    return {
      statusCode: 200,
      payload: {
        ok: true,
        configured: true,
        providerUsed: 'web-snippets',
        sourceType: 'GOOGLE_SEARCH_ONLY',
        answer: snippets.map((s) => `${s.title}: ${s.snippet}`).join('\n\n'),
        sources: snippets.map((s) => ({ title: s.title, url: s.url })),
      },
    };
  }

  return {
    statusCode: 200,
    payload: {
      ok: false,
      configured: Boolean(geminiKey || openaiKey || groqKey || openrouterKey),
      sourceType: 'UNCONFIGURED',
      answer:
        errors.length > 0
          ? `AI providers encountered an error (${errors[0]}).`
          : 'No AI or Search API keys are configured on the server yet.',
      sources: [],
    },
  };
}
