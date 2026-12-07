import React, { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  Database,
  ExternalLink,
  Globe,
  History,
  Mic,
  MicOff,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MockDataBanner } from '../components/MockDataBanner';
import { useAppState } from '../hooks/useAppState';
import { useSpeech } from '../hooks/useSpeech';
import { askSmartGuide } from '../services/aiService';
import { ROBOT_GREETING_EN, ROBOT_GREETING_TA } from '../utils/constants';
import {
  ConversationMessage,
  RobotExpression,
  SupportedLanguage,
} from '../utils/types';
import { RobotFace } from './RobotFace';

export const RobotDashboardPage: React.FC = () => {
  const {
    state,
    conversations,
    firebaseLive,
    recordConversation,
    clearConversations,
  } = useAppState();

  const [language, setLanguage] = useState<SupportedLanguage>(state.settings.defaultLanguage);
  const [askDrawerOpen, setAskDrawerOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [lastExchange, setLastExchange] = useState<ConversationMessage | null>(
    () => conversations[0] ?? null
  );

  const {
    speechRecognitionSupported,
    speechSynthesisSupported,
    isListening,
    isSpeaking,
    speechError,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
  } = useSpeech(language);

  const greetingText = language === 'ta' ? ROBOT_GREETING_TA : ROBOT_GREETING_EN;

  const handleAskQuestion = useCallback(
    async (rawQuestion: string) => {
      const trimmed = rawQuestion.trim();
      if (!trimmed) return;
      // Barge-in: immediately stop any ongoing speech when a new question starts
      stopSpeaking();
      setIsThinking(true);
      setQuestionText('');

      const reply = await askSmartGuide(
        trimmed,
        state.knowledgeItems,
        state.faqs,
        language,
        conversations
      );
      setLastExchange(reply);
      recordConversation(reply);
      setIsThinking(false);
      speak(reply.answer, reply.language);
    },
    [
      conversations,
      language,
      recordConversation,
      speak,
      state.faqs,
      state.knowledgeItems,
      stopSpeaking,
    ]
  );

  const handleTapToAsk = () => {
    // Immediate barge-in when user taps Ask
    stopSpeaking();
    setAskDrawerOpen(true);
    if (isListening) {
      stopListening();
      return;
    }
    if (speechRecognitionSupported) {
      startListening((transcript) => {
        void handleAskQuestion(transcript);
      });
    }
  };

  let faceExpression: RobotExpression = 'idle';
  if (isListening) {
    faceExpression = 'listening';
  } else if (isThinking) {
    faceExpression = 'thinking';
  } else if (isSpeaking) {
    faceExpression = 'speaking';
  }

  return (
    <div className="min-h-screen bg-navy-950 bg-rd-grid text-white">
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-between gap-4 px-4 py-4 sm:py-6">
        {/* Clean Top Header */}
        <header className="rd-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-electric-400" />
            <div>
              <h1 className="text-sm font-bold tracking-wide text-white sm:text-base">
                KEC SMART GUIDE MK1
              </h1>
              <p className="text-[11px] text-slate-300">
                Kongu Engineering College • AI Campus Guide
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                firebaseLive
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-400/40 bg-amber-500/15 text-amber-200'
              }`}
            >
              <Database className="h-3 w-3" />
              {firebaseLive ? 'Firebase Live' : 'Local Dev DB'}
            </span>

            <div className="inline-flex rounded-xl border border-navy-600 bg-navy-950 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  language === 'en'
                    ? 'bg-electric-500 text-navy-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage('ta')}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  language === 'ta'
                    ? 'bg-electric-500 text-navy-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                தமிழ்
              </button>
            </div>

            <Link
              to="/admin"
              className="rd-btn-secondary px-3 py-1.5 text-xs"
              aria-label="Open Admin Panel"
            >
              <Settings2 className="h-3.5 w-3.5 text-electric-400" />
              Admin Panel
            </Link>
          </div>
        </header>

        {!firebaseLive && <MockDataBanner compact />}

        {/* Main Centerpiece: Blinking AI Eyes Face */}
        <main className="flex flex-1 flex-col items-center justify-center gap-5">
          <RobotFace expression={faceExpression} />

          <p className="max-w-xl text-center text-sm text-slate-200 sm:text-base">
            {greetingText}
          </p>

          {/* Stage 1 Primary Action: Tap to Ask */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleTapToAsk}
              className={`inline-flex items-center gap-2.5 rounded-2xl px-7 py-4 text-base font-bold transition active:scale-[0.98] ${
                isListening
                  ? 'bg-rose-500 text-white shadow-[0_0_28px_rgba(244,63,94,0.6)]'
                  : 'bg-electric-500 text-navy-950 shadow-glow-strong hover:bg-electric-400'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="h-5 w-5" />
                  Listening... Tap to Stop
                </>
              ) : (
                <>
                  <Mic className="h-5 w-5" />
                  Tap to Ask a Question
                </>
              )}
            </button>

            {!askDrawerOpen && (
              <button
                type="button"
                onClick={() => {
                  stopSpeaking();
                  setAskDrawerOpen(true);
                }}
                className="rd-btn-secondary px-4 py-4 text-sm"
              >
                Type Question
              </button>
            )}

            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeaking}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-4 text-sm font-medium text-rose-200"
              >
                <VolumeX className="h-4 w-4" />
                Stop Voice
              </button>
            )}
          </div>

          {/* Question Input Box */}
          {askDrawerOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAskQuestion(questionText);
              }}
              className="rd-card flex w-full gap-2 p-3"
            >
              <input
                type="text"
                value={questionText}
                onFocus={() => stopSpeaking()}
                onChange={(e) => {
                  if (isSpeaking) stopSpeaking();
                  setQuestionText(e.target.value);
                }}
                placeholder={
                  language === 'ta'
                    ? 'உங்கள் கேள்வியை இங்கே கேளுங்கள்...'
                    : 'Ask anything or follow up (e.g., "Explain this in detail" or "in Tamil")...'
                }
                className="rd-input flex-1"
              />
              <button
                type="submit"
                disabled={!questionText.trim() || isThinking}
                className="rd-btn-primary px-5"
                aria-label="Send question"
              >
                <Send className="h-4 w-4" />
                {isThinking ? '...' : 'Ask'}
              </button>
            </form>
          )}

          {speechError && (
            <p className="text-center text-xs text-amber-200">{speechError}</p>
          )}

          {/* Answer Display Card */}
          {lastExchange && (
            <section
              aria-label="AI Answer"
              className="rd-card w-full space-y-3 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-300">
                  <strong className="text-electric-300">Question:</strong>{' '}
                  {lastExchange.question}
                </span>

                {lastExchange.sourceTier === 'FIREBASE_VERIFIED' && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-300">
                    <Database className="h-3 w-3" />
                    Verified Firebase DB
                  </span>
                )}
                {lastExchange.sourceTier === 'GOOGLE_AI' && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-electric-400/40 bg-electric-500/15 px-2.5 py-0.5 font-semibold text-electric-300">
                    <Globe className="h-3 w-3" />
                    Google Search + AI
                  </span>
                )}
                {lastExchange.sourceTier === 'FAQ_FALLBACK' && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-0.5 font-semibold text-cyan-300">
                    Local FAQ
                  </span>
                )}
                {lastExchange.sourceTier === 'UNVERIFIED' && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-300">
                    Not in DB Yet
                  </span>
                )}
              </div>

              <p className="whitespace-pre-line text-sm leading-relaxed text-white sm:text-base">
                {lastExchange.answer}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy-700 pt-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {lastExchange.sources.map((src) =>
                    src.sourceUrl ? (
                      <a
                        key={src.id}
                        href={src.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-electric-500/30 bg-electric-500/10 px-2 py-0.5 text-[11px] text-electric-300 hover:underline"
                      >
                        {src.title}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span
                        key={src.id}
                        className="rounded-md border border-electric-500/30 bg-electric-500/10 px-2 py-0.5 text-[11px] text-electric-300"
                      >
                        {src.title}
                      </span>
                    )
                  )}
                </div>

                {speechSynthesisSupported && (
                  <button
                    type="button"
                    onClick={() => speak(lastExchange.answer, lastExchange.language)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-electric-300 hover:text-electric-200"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Replay Voice
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Stored Conversation History Toggle */}
          {conversations.length > 0 && (
            <div className="w-full space-y-2">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setHistoryOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-electric-300 hover:text-electric-200"
                >
                  <History className="h-3.5 w-3.5" />
                  Conversation History ({conversations.length})
                  {historyOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
                {historyOpen && (
                  <button
                    type="button"
                    onClick={() => {
                      clearConversations();
                      setLastExchange(null);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-rose-300 hover:text-rose-200"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear History
                  </button>
                )}
              </div>

              {historyOpen && (
                <div className="rd-card max-h-64 space-y-2 overflow-y-auto p-3">
                  {conversations.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-navy-700 bg-navy-950/80 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 text-electric-300">
                        <span className="font-semibold">Q: {item.question}</span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {item.language.toUpperCase()} • {item.sourceTier}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-slate-200">{item.answer}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>

        <footer className="text-center text-[11px] text-slate-500">
          Stage 1 (Model 1): AI Blinking Face • Follow-Up Memory • English &amp; Tamil Voice
        </footer>
      </div>
    </div>
  );
};
