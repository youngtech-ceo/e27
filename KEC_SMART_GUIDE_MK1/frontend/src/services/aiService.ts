import {
  UNVERIFIED_FALLBACK_ANSWER,
  UNVERIFIED_FALLBACK_ANSWER_TA,
} from '../utils/constants';
import {
  ConversationMessage,
  FaqItem,
  KnowledgeItem,
  SupportedLanguage,
} from '../utils/types';

const STOPWORDS = new Set([
  'the',
  'is',
  'are',
  'was',
  'were',
  'what',
  'where',
  'when',
  'who',
  'why',
  'how',
  'for',
  'and',
  'or',
  'with',
  'from',
  'that',
  'this',
  'can',
  'you',
  'your',
  'about',
  'does',
  'have',
  'has',
  'tell',
  'give',
  'please',
  'into',
  'their',
  'our',
  'my',
  'explain',
  'detail',
  'details',
  'more',
  // Generic college-name words (including common typos)
  'kongu',
  'engineering',
  'college',
  'collage',
  'kec',
]);

const TYPO_MAP: Record<string, string> = {
  princple: 'principal',
  principel: 'principal',
  principle: 'principal',
  collage: 'college',
  libary: 'library',
  libray: 'library',
  placment: 'placement',
  placemnt: 'placement',
  hostle: 'hostel',
  departmnt: 'department',
  admisson: 'admission',
};

export function detectQuestionLanguage(text: string): SupportedLanguage {
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/\b(in tamil|speak tamil|tamil la|tamil)\b/i.test(text)) return 'ta';
  return 'en';
}

function isFollowUpTurn(question: string): boolean {
  const lower = question.trim().toLowerCase();
  if (lower.length <= 50) {
    return /\b(this|that|it|them|more|detail|details|elaborate|explain again|clarify|example|tamil|why|how)\b/.test(
      lower
    );
  }
  return /^(explain|tell me more|elaborate|more about|what about|and |also |in detail)/i.test(
    lower
  );
}

function isDetailedRequest(question: string): boolean {
  return /\b(detail|details|elaborate|full|everything|all|explain more)\b/i.test(question);
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((t) => TYPO_MAP[t] ?? t)
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
}

function scoreRecordMatch(
  queryTokens: string[],
  titleTokens: Set<string>,
  bodyTokens: Set<string>,
  keywords: string[]
): number {
  const keywordSet = new Set(keywords.map((k) => k.toLowerCase()));
  let score = 0;
  for (const token of queryTokens) {
    if (titleTokens.has(token)) score += 5;
    if (keywordSet.has(token)) {
      score += 3.5;
    } else if (bodyTokens.has(token)) {
      score += 1;
    }
  }
  return score;
}

/**
 * Tier 1: Search ONLY approved Firebase knowledge items & verified FAQs.
 * Returns ONLY the single direct answer unless the user explicitly asks "in detail".
 */
export function answerFromVerifiedKnowledge(
  question: string,
  knowledgeItems: KnowledgeItem[],
  faqs: FaqItem[],
  preferredLanguage?: SupportedLanguage
): ConversationMessage {
  const trimmed = question.trim();
  const detectedLang =
    detectQuestionLanguage(trimmed) === 'ta'
      ? 'ta'
      : preferredLanguage ?? 'en';
  const queryTokens = tokenize(trimmed);
  const detailed = isDetailedRequest(trimmed);

  if (queryTokens.length === 0) {
    return {
      id: `conv-${Date.now()}`,
      question: trimmed,
      answer:
        detectedLang === 'ta'
          ? UNVERIFIED_FALLBACK_ANSWER_TA
          : UNVERIFIED_FALLBACK_ANSWER,
      language: detectedLang,
      grounded: false,
      fallbackUsed: true,
      sourceTier: 'UNVERIFIED',
      sources: [],
      timestamp: new Date().toISOString(),
    };
  }

  const approvedItems = knowledgeItems.filter((item) => item.status === 'APPROVED');

  const scoredKnowledge = approvedItems
    .map((item) => {
      const titleTokens = new Set(tokenize(item.title));
      const bodyTokens = new Set(
        tokenize(`${item.content} ${item.category} ${item.department} ${item.location}`)
      );
      let score = scoreRecordMatch(queryTokens, titleTokens, bodyTokens, item.keywords);
      if (score > 0 && item.language === detectedLang) score += 0.5;
      return { item, score };
    })
    .filter((entry) => entry.score >= 3.5)
    .sort((a, b) => b.score - a.score);

  if (scoredKnowledge.length > 0) {
    const topItem = scoredKnowledge[0].item;
    const selected = detailed
      ? scoredKnowledge
          .slice(0, 3)
          .filter((entry, idx) => idx === 0 || entry.score >= scoredKnowledge[0].score * 0.65)
          .map((entry) => entry.item)
      : [topItem];

    return {
      id: `conv-${Date.now()}`,
      question: trimmed,
      answer: selected.map((m) => m.content).join('\n\n'),
      language: topItem.language,
      grounded: true,
      fallbackUsed: false,
      sourceTier: 'FIREBASE_VERIFIED',
      sources: selected.map((m) => ({
        id: m.id,
        title: m.title,
        sourceUrl: m.sourceUrl,
      })),
      timestamp: new Date().toISOString(),
    };
  }

  const scoredFaq = faqs
    .filter((f) => f.verified)
    .map((faq) => {
      const titleTokens = new Set(tokenize(faq.question));
      const bodyTokens = new Set(tokenize(faq.answer));
      let score = scoreRecordMatch(queryTokens, titleTokens, bodyTokens, faq.keywords);
      if (score > 0 && faq.language === detectedLang) score += 0.5;
      return { faq, score };
    })
    .filter((entry) => entry.score >= 3.5)
    .sort((a, b) => b.score - a.score);

  if (scoredFaq.length > 0) {
    const best = scoredFaq[0].faq;
    return {
      id: `conv-${Date.now()}`,
      question: trimmed,
      answer: best.answer,
      language: best.language,
      grounded: true,
      fallbackUsed: true,
      sourceTier: 'FAQ_FALLBACK',
      sources: [{ id: best.id, title: `FAQ: ${best.question}` }],
      timestamp: new Date().toISOString(),
    };
  }

  return {
    id: `conv-${Date.now()}`,
    question: trimmed,
    answer:
      detectedLang === 'ta'
        ? UNVERIFIED_FALLBACK_ANSWER_TA
        : UNVERIFIED_FALLBACK_ANSWER,
    language: detectedLang,
    grounded: false,
    fallbackUsed: true,
    sourceTier: 'UNVERIFIED',
    sources: [],
    timestamp: new Date().toISOString(),
  };
}

/**
 * Two-Tier Ask Flow with Conversation History:
 * 1. Search Firebase / verified kongu.ac.in knowledge first.
 * 2. If not found (or if user asked a follow-up / Tamil translation), call `/api/ask`.
 */
export async function askSmartGuide(
  question: string,
  knowledgeItems: KnowledgeItem[],
  faqs: FaqItem[],
  preferredLanguage?: SupportedLanguage,
  history: ConversationMessage[] = []
): Promise<ConversationMessage> {
  const trimmed = question.trim();
  const explicitLang = detectQuestionLanguage(trimmed);
  const targetLang: SupportedLanguage =
    explicitLang === 'ta' ? 'ta' : preferredLanguage ?? 'en';

  const followUp = history.length > 0 && isFollowUpTurn(trimmed);

  const localMatch = followUp
    ? null
    : answerFromVerifiedKnowledge(trimmed, knowledgeItems, faqs, targetLang);

  // If verified match exists in requested language and user didn't ask for AI elaboration, return immediately
  if (localMatch && localMatch.grounded && localMatch.language === targetLang && !isDetailedRequest(trimmed)) {
    return localMatch;
  }

  const recentTurns = history
    .slice(0, 6)
    .reverse()
    .map((turn) => ({
      question: turn.question,
      answer: turn.answer,
    }));

  const turnsWithContext =
    localMatch && localMatch.grounded
      ? [
          ...recentTurns,
          {
            question: `Verified KEC fact: ${localMatch.sources.map((s) => s.title).join(', ')}`,
            answer: localMatch.answer,
          },
        ]
      : recentTurns;

  try {
    const endpoint = import.meta.env.VITE_ASK_API_URL || '/api/ask';
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: trimmed,
        language: targetLang,
        history: turnsWithContext,
      }),
    });

    if (resp.ok) {
      const data = (await resp.json()) as {
        ok?: boolean;
        configured?: boolean;
        responseLanguage?: SupportedLanguage;
        answer?: string;
        sources?: Array<{ title: string; url?: string }>;
      };

      if (data.ok && data.answer) {
        return {
          id: `conv-${Date.now()}`,
          question: trimmed,
          answer: data.answer,
          language: data.responseLanguage ?? targetLang,
          grounded: true,
          fallbackUsed: true,
          sourceTier: localMatch?.grounded ? 'FIREBASE_VERIFIED' : 'GOOGLE_AI',
          sources: localMatch?.grounded
            ? localMatch.sources
            : (data.sources ?? []).map((s, idx) => ({
                id: `web-${idx}`,
                title: s.title,
                sourceUrl: s.url,
              })),
          timestamp: new Date().toISOString(),
        };
      }

      if (localMatch?.grounded) {
        return localMatch;
      }

      if (data.answer) {
        return {
          id: `conv-${Date.now()}`,
          question: trimmed,
          answer: data.answer,
          language: targetLang,
          grounded: false,
          fallbackUsed: true,
          sourceTier: 'GOOGLE_AI',
          sources: [],
          timestamp: new Date().toISOString(),
        };
      }
    }
  } catch {
    // Graceful fallback if offline
  }

  return (
    localMatch ?? {
      id: `conv-${Date.now()}`,
      question: trimmed,
      answer:
        targetLang === 'ta'
          ? UNVERIFIED_FALLBACK_ANSWER_TA
          : UNVERIFIED_FALLBACK_ANSWER,
      language: targetLang,
      grounded: false,
      fallbackUsed: true,
      sourceTier: 'UNVERIFIED',
      sources: [],
      timestamp: new Date().toISOString(),
    }
  );
}
