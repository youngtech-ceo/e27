import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bot,
  CheckSquare,
  Database,
  FilePlus2,
  LayoutDashboard,
  Menu,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { MockDataBanner } from '../components/MockDataBanner';
import { RoleBadge } from '../components/StatusBadge';
import { useAppState } from '../hooks/useAppState';
import { ADMIN_NAV_ITEMS } from '../utils/constants';
import { AdminSectionId, UserRole } from '../utils/types';

const SECTION_ICONS: Record<AdminSectionId, React.ReactNode> = {
  overview: <LayoutDashboard className="h-4 w-4" />,
  'quick-add': <FilePlus2 className="h-4 w-4" />,
  database: <Database className="h-4 w-4" />,
  approvals: <CheckSquare className="h-4 w-4" />,
  'ai-tester': <Sparkles className="h-4 w-4" />,
  settings: <Settings className="h-4 w-4" />,
};

interface AdminLayoutProps {
  activeSection: AdminSectionId;
  onSelectSection: (section: AdminSectionId) => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeSection,
  onSelectSection,
  children,
}) => {
  const { state, firebaseLive, firebaseAuthenticated, switchMockUserRole } = useAppState();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const pendingCount = state.knowledgeItems.filter((i) => i.status === 'PENDING').length;

  const renderNavButtons = () => (
    <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4" aria-label="Admin sections">
      {ADMIN_NAV_ITEMS.map((item) => {
        const isActive = item.id === activeSection;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onSelectSection(item.id);
              setMobileNavOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
              isActive
                ? 'border border-electric-400/50 bg-electric-500/15 text-electric-300 shadow-glow'
                : 'border border-transparent text-slate-300 hover:bg-navy-800/80 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <span className={isActive ? 'text-electric-400' : 'text-slate-400'}>
                {SECTION_ICONS[item.id]}
              </span>
              <span>{item.label}</span>
            </span>
            {item.id === 'approvals' && pendingCount > 0 && (
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                {pendingCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-navy-950 bg-rd-grid text-white lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-72 shrink-0 flex-col border-r border-electric-500/20 bg-navy-900/90 backdrop-blur-md lg:flex">
        <div className="border-b border-navy-700 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-electric-400/40 bg-electric-500/15 text-electric-400">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-wide text-white">
                KEC SMART GUIDE MK1
              </div>
              <div className="text-[11px] text-electric-300">Admin Database Panel</div>
            </div>
          </div>
        </div>

        {renderNavButtons()}

        <div className="space-y-3 border-t border-navy-700 p-4">
          <div className="rounded-xl border border-navy-600 bg-navy-950/80 p-3 text-xs">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-slate-400">
                {firebaseLive ? 'Firebase Role' : 'Active Role (Mock)'}
              </span>
              <RoleBadge role={state.currentUser.role} />
            </div>
            {!firebaseLive ? (
              <select
                aria-label="Preview RBAC role"
                value={state.currentUser.role}
                onChange={(e) => switchMockUserRole(e.target.value as UserRole)}
                className="rd-input py-1.5 text-xs"
              >
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                <option value="ADMIN">ADMIN</option>
                <option value="EDITOR">EDITOR</option>
                <option value="VIEWER">VIEWER</option>
              </select>
            ) : (
              <p className="text-[11px] text-slate-300">
                {firebaseAuthenticated
                  ? `Signed in: ${state.currentUser.email}`
                  : 'Public read-only (Sign in under Settings)'}
              </p>
            )}
          </div>
          <Link to="/" className="rd-btn-secondary w-full text-xs">
            <Bot className="h-4 w-4 text-electric-400" />
            Open AI Eye Face
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col border-r border-electric-500/25 bg-navy-900">
            <div className="flex items-center justify-between border-b border-navy-700 px-4 py-3.5">
              <span className="text-sm font-bold text-white">KEC Admin Panel</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-navy-800"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavButtons()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-electric-500/20 bg-navy-950/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-xl border border-navy-600 bg-navy-900 p-2 text-slate-200 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-bold text-white sm:text-lg">
                {ADMIN_NAV_ITEMS.find((i) => i.id === activeSection)?.label}
              </h1>
              <p className="text-xs text-slate-400">
                User-friendly Firebase Database &amp; AI Fallback Control
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`rounded-full border px-3 py-1 font-mono text-xs ${
                firebaseLive
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-400/40 bg-amber-500/15 text-amber-200'
              }`}
            >
              {firebaseLive ? 'FIREBASE LIVE' : 'LOCAL DEV MOCK'}
            </span>
            <Link to="/" className="rd-btn-secondary px-3 py-1.5 text-xs lg:hidden">
              AI Face
            </Link>
          </div>
        </header>

        <main className="flex-1 space-y-5 p-4 sm:p-6">
          {!firebaseLive && <MockDataBanner />}
          {children}
        </main>
      </div>
    </div>
  );
};
