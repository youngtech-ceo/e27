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
  // Generic college-name words should not trigger false positive KB matches on unrelated questions
  'kongu',
  'engineering',
  'college',
  'kec',
]);

export function detectQuestionLanguage(text: string): SupportedLanguage {
  const tamilRange = /[\u0B80-\u0BFF]/;
  return tamilRange.test(text) ? 'ta' : 'en';
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
}

function scoreTokenOverlap(
  queryTokens: string[],
  documentTokens: Set<string>,
  keywords: string[]
): number {
  const keywordSet = new Set(keywords.map((k) => k.toLowerCase()));
  let score = 0;
  for (const token of queryTokens) {
    if (keywordSet.has(token)) {
      score += 3;
    } else if (documentTokens.has(token)) {
      score += 1.5;
    }
  }
  return score;
}

/**
 * Tier 1: Search ONLY approved Firebase knowledge items & verified FAQs.
 */
export function answerFromVerifiedKnowledge(
  question: string,
  knowledgeItems: KnowledgeItem[],
  faqs: FaqItem[],
  preferredLanguage?: SupportedLanguage
): ConversationMessage {
  const trimmed = question.trim();
  const detectedLang = preferredLanguage ?? detectQuestionLanguage(trimmed);
  const queryTokens = tokenize(trimmed);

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
      const docTokens = new Set(
        tokenize(
          `${item.title} ${item.content} ${item.category} ${item.department} ${item.keywords.join(' ')}`
        )
      );
      let score = scoreTokenOverlap(queryTokens, docTokens, item.keywords);
      if (score > 0 && item.language === detectedLang) score += 0.5;
      return { item, score };
    })
    .filter((entry) => entry.score >= 3)
    .sort((a, b) => b.score - a.score);

  if (scoredKnowledge.length > 0) {
    const topMatches = scoredKnowledge.slice(0, 2).map((entry) => entry.item);
    return {
      id: `conv-${Date.now()}`,
      question: trimmed,
      answer: topMatches.map((m) => m.content).join('\n\n'),
      language: detectedLang,
      grounded: true,
      fallbackUsed: false,
      sourceTier: 'FIREBASE_VERIFIED',
      sources: topMatches.map((m) => ({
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
      const docTokens = new Set(
        tokenize(`${faq.question} ${faq.answer} ${faq.keywords.join(' ')}`)
      );
      let score = scoreTokenOverlap(queryTokens, docTokens, faq.keywords);
      if (score > 0 && faq.language === detectedLang) score += 0.5;
      return { faq, score };
    })
    .filter((entry) => entry.score >= 3)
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
 * Two-Tier Ask Flow:
 * 1. Search Firebase approved records (+ local FAQ).
 * 2. If not found in Firebase, call secure `/api/ask` backend (Google Search + Gemini AI).
 */
export async function askSmartGuide(
  question: string,
  knowledgeItems: KnowledgeItem[],
  faqs: FaqItem[],
  preferredLanguage?: SupportedLanguage
): Promise<ConversationMessage> {
  const localMatch = answerFromVerifiedKnowledge(
    question,
    knowledgeItems,
    faqs,
    preferredLanguage
  );

  if (localMatch.grounded) {
    return localMatch;
  }

  const detectedLang = preferredLanguage ?? detectQuestionLanguage(question);

  try {
    const endpoint = import.meta.env.VITE_ASK_API_URL || '/api/ask';
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: question.trim(),
        language: detectedLang,
      }),
    });

    if (!resp.ok) {
      return localMatch;
    }

    const data = (await resp.json()) as {
      ok?: boolean;
      configured?: boolean;
      answer?: string;
      sources?: Array<{ title: string; url?: string }>;
    };

    if (data.ok && data.answer) {
      return {
        id: `conv-${Date.now()}`,
        question: question.trim(),
        answer: data.answer,
        language: detectedLang,
        grounded: true,
        fallbackUsed: true,
        sourceTier: 'GOOGLE_AI',
        sources: (data.sources ?? []).map((s, idx) => ({
          id: `web-${idx}`,
          title: s.title,
          sourceUrl: s.url,
        })),
        timestamp: new Date().toISOString(),
      };
    }

    if (data.configured === false && data.answer) {
      return {
        ...localMatch,
        answer: `${localMatch.answer}\n\n[Google/AI Fallback Status: ${data.answer}]`,
      };
    }
  } catch {
    // Local Vite dev without Vercel CLI or offline mode falls back gracefully
  }

  return localMatch;
}
