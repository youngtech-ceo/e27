import React, { useState } from 'react';
import {
  ArrowRight,
  Cloud,
  Database,
  Globe,
  LogOut,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { FormattedAnswer } from '../components/FormattedAnswer';
import { RoleBadge } from '../components/StatusBadge';
import { useAppState } from '../hooks/useAppState';
import { askSmartGuide } from '../services/aiService';
import { ROLE_PERMISSIONS } from '../utils/constants';
import { ConversationMessage, SupportedLanguage, UserRole } from '../utils/types';

export const OverviewView: React.FC<{
  onNavigate: (sec: 'quick-add' | 'database' | 'approvals' | 'ai-tester' | 'settings') => void;
}> = ({ onNavigate }) => {
  const { state, conversations, firebaseLive } = useAppState();
  const approvedCount = state.knowledgeItems.filter((i) => i.status === 'APPROVED').length;
  const pendingCount = state.knowledgeItems.filter((i) => i.status === 'PENDING').length;

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rd-card p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Live Firebase Answers
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-400">{approvedCount}</p>
          <p className="mt-1 text-xs text-slate-300">Approved &amp; searchable by visitors</p>
        </div>

        <div className="rd-card p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Pending Review
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-300">{pendingCount}</p>
          <p className="mt-1 text-xs text-slate-300">Waiting for admin approval</p>
        </div>

        <div className="rd-card p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Database Mode
          </p>
          <p className="mt-2 font-mono text-lg font-bold text-electric-400">
            {firebaseLive ? 'FIRESTORE LIVE' : 'LOCAL DEV MOCK'}
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {firebaseLive ? 'Connected to Cloud Firestore' : 'Add VITE_FIREBASE_* keys to switch'}
          </p>
        </div>

        <div className="rd-card p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Google AI Fallback
          </p>
          <p className="mt-2 font-mono text-lg font-bold text-electric-300">/api/ask</p>
          <p className="mt-1 text-xs text-slate-300">Runs on Vercel Serverless when DB misses</p>
        </div>
      </div>

      {/* How the Database & AI Flow Works */}
      <div className="rd-card space-y-4 p-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-electric-300">
          How Database Control &amp; Two-Tier AI Answering Work
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-navy-600 bg-navy-950/80 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
              <Database className="h-4 w-4 text-emerald-400" />
              1. Admin Stores in Firebase
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Use <strong>Add Campus Info</strong> to save verified KEC facts into Firestore
              collection <code className="text-electric-300">knowledgeItems</code>. Only{' '}
              <strong>APPROVED</strong> items are visible to visitors.
            </p>
          </div>

          <div className="rounded-xl border border-navy-600 bg-navy-950/80 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
              <Sparkles className="h-4 w-4 text-electric-400" />
              2. Visitor Taps Ask → DB First
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              On <code className="text-electric-300">index.html</code> (the blinking eyes page),
              tapping Ask searches approved Firebase records first and speaks the verified answer.
            </p>
          </div>

          <div className="rounded-xl border border-navy-600 bg-navy-950/80 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
              <Globe className="h-4 w-4 text-cyan-400" />
              3. Not Found → Google AI Fallback
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              If Firebase has no match, the app calls <code className="text-electric-300">/api/ask</code>{' '}
              on Vercel to search Google + Gemini AI securely and label the answer with source
              links.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button type="button" onClick={() => onNavigate('quick-add')} className="rd-btn-primary">
            Add Campus Info Now
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('database')}
            className="rd-btn-secondary"
          >
            Browse Database Records
          </button>
          <button
            type="button"
            onClick={() => onNavigate('ai-tester')}
            className="rd-btn-secondary"
          >
            Test AI &amp; Google Fallback
          </button>
        </div>
      </div>

      {/* Stored Visitor Conversations */}
      <div className="rd-card space-y-3 p-5">
        <h3 className="text-sm font-bold text-white">
          Stored Visitor Conversations ({conversations.length})
        </h3>
        {conversations.length === 0 ? (
          <p className="text-xs text-slate-400">
            No visitor questions logged yet in this browser. Ask questions on the AI Eye Face to
            inspect details here.
          </p>
        ) : (
          <div className="max-h-72 space-y-2 overflow-y-auto">
            {conversations.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-navy-700 bg-navy-950/80 p-3 text-xs"
              >
                <div className="flex items-center justify-between text-electric-300">
                  <span className="font-semibold">Q: {c.question}</span>
                  <span className="font-mono text-[10px]">
                    {c.language.toUpperCase()} • {c.sourceTier}
                  </span>
                </div>
                <p className="mt-1 text-slate-300">{c.answer}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const AiGoogleTesterView: React.FC = () => {
  const { state } = useAppState();
  const [prompt, setPrompt] = useState('');
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<ConversationMessage[]>([]);

  const handleTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    const response = await askSmartGuide(prompt, state.knowledgeItems, state.faqs, language);
    setHistory((prev) => [response, ...prev]);
    setPrompt('');
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <div className="rd-card space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-electric-400" />
            <h2 className="text-base font-bold text-white">
              Two-Tier Query Tester (Firebase First → Google AI Fallback)
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/10 px-2.5 py-0.5 text-xs text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified Priority
          </span>
        </div>

        <form onSubmit={(e) => void handleTest(e)} className="flex flex-col gap-2.5 sm:flex-row">
          <select
            aria-label="Assistant language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
            className="rd-input sm:w-36"
          >
            <option value="en">English</option>
            <option value="ta">Tamil (தமிழ்)</option>
          </select>
          <input
            className="rd-input flex-1"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask something in Firebase or something requiring Google fallback..."
          />
          <button type="submit" disabled={loading} className="rd-btn-primary">
            <Send className="h-4 w-4" />
            {loading ? 'Searching...' : 'Test Query'}
          </button>
        </form>
      </div>

      <div className="space-y-3">
        {history.map((item) => (
          <div key={item.id} className="rd-card space-y-2 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Q: {item.question}</span>
              <span className="font-mono text-electric-300">
                {item.sourceTier} • {item.language.toUpperCase()}
              </span>
            </div>
            <FormattedAnswer text={item.answer} className="text-sm" />
            {item.sources.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {item.sources.map((s) => (
                  <span
                    key={s.id}
                    className="rounded border border-electric-500/30 bg-electric-500/10 px-2 py-0.5 text-[11px] text-electric-300"
                  >
                    {s.title}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const FirebaseSettingsView: React.FC = () => {
  const {
    state,
    firebaseLive,
    firebaseAuthenticated,
    firebaseError,
    signInAdmin,
    signOutAdmin,
    updateUserRole,
    updateSettings,
  } = useAppState();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const isSuperAdmin = state.currentUser.role === 'SUPER_ADMIN';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await signInAdmin(email, password);
    setAuthMsg(res.ok ? 'Signed in to Firebase!' : res.error ?? 'Login failed');
  };

  return (
    <div className="space-y-4">
      {/* Firebase Auth Card */}
      <div className="rd-card space-y-3 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">Firebase Authentication &amp; Control</h2>
          <span className="font-mono text-xs text-electric-300">
            {firebaseLive ? 'Configured' : 'Env Vars Not Set Yet'}
          </span>
        </div>

        {firebaseLive ? (
          firebaseAuthenticated ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 text-xs">
              <span>
                Signed in as <strong>{state.currentUser.email}</strong> (Role:{' '}
                <strong>{state.currentUser.role}</strong>)
              </span>
              <button
                type="button"
                onClick={() => void signOutAdmin()}
                className="rd-btn-secondary py-1.5 text-xs"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleLogin(e)} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="email"
                className="rd-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Admin Email"
                required
              />
              <input
                type="password"
                className="rd-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                required
              />
              <button type="submit" className="rd-btn-primary">
                Sign In to Firebase
              </button>
            </form>
          )
        ) : (
          <p className="text-xs text-slate-300">
            Add <code className="text-electric-300">VITE_FIREBASE_API_KEY</code>,{' '}
            <code className="text-electric-300">VITE_FIREBASE_AUTH_DOMAIN</code>,{' '}
            <code className="text-electric-300">VITE_FIREBASE_PROJECT_ID</code>, and{' '}
            <code className="text-electric-300">VITE_FIREBASE_APP_ID</code> in{' '}
            <code className="text-electric-300">.env</code> or Vercel Environment Variables to enable
            live Firestore sync.
          </p>
        )}

        {(authMsg || firebaseError) && (
          <p className="text-xs text-amber-200">{authMsg || firebaseError}</p>
        )}
      </div>

      {/* Vercel Deployment Card */}
      <div className="rd-card space-y-2.5 p-5">
        <div className="flex items-center gap-2">
          <Cloud className="h-4 w-4 text-electric-400" />
          <h3 className="text-sm font-bold text-white">Vercel Publishing &amp; Google AI Keys</h3>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-xs text-slate-300">
          <li>
            Set Vercel <strong>Root Directory</strong> to{' '}
            <code className="text-electric-300">KEC_SMART_GUIDE_MK1/frontend</code>.
          </li>
          <li>
            Add server-only Vercel Env Vars for Google fallback:{' '}
            <code className="text-electric-300">GEMINI_API_KEY</code> and{' '}
            <code className="text-electric-300">WEB_SEARCH_PROVIDER=gemini_grounding</code> (or{' '}
            <code className="text-electric-300">google_cse</code> /{' '}
            <code className="text-electric-300">serper</code>).
          </li>
          <li>
            <code className="text-electric-300">vercel.json</code> handles both{' '}
            <code className="text-electric-300">/api/ask</code> and SPA routes like{' '}
            <code className="text-electric-300">/admin</code>.
          </li>
        </ul>
      </div>

      {/* Role Permissions Matrix */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {(Object.keys(ROLE_PERMISSIONS) as UserRole[]).map((role) => (
          <div key={role} className="rd-card space-y-2 p-4">
            <RoleBadge role={role} />
            <ul className="list-disc space-y-1 pl-4 text-xs text-slate-300">
              {ROLE_PERMISSIONS[role].map((perm) => (
                <li key={perm}>{perm}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Default Language Setting */}
      <div className="rd-card grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-slate-300">Default Visitor Language</label>
          <select
            className="rd-input"
            value={state.settings.defaultLanguage}
            onChange={(e) =>
              updateSettings({ defaultLanguage: e.target.value as SupportedLanguage })
            }
          >
            <option value="en">English (en)</option>
            <option value="ta">Tamil (ta)</option>
          </select>
        </div>
        {!firebaseLive && isSuperAdmin && (
          <div>
            <label className="mb-1 block text-xs text-slate-300">
              Quick Mock User Role Check
            </label>
            <select
              className="rd-input"
              value={state.users[2]?.role ?? 'EDITOR'}
              onChange={(e) =>
                updateUserRole(state.users[2].uid, e.target.value as UserRole)
              }
            >
              <option value="EDITOR">Student Editor: EDITOR</option>
              <option value="ADMIN">Student Editor: ADMIN</option>
              <option value="VIEWER">Student Editor: VIEWER</option>
            </select>
          </div>
        )}
      </div>
    </div>
  );
};
