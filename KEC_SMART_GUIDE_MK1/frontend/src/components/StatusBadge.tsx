import React from 'react';
import { KnowledgeStatus, UserRole } from '../utils/types';

const STATUS_STYLES: Record<KnowledgeStatus, string> = {
  APPROVED: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300',
  PENDING: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
  DRAFT: 'border-slate-400/40 bg-slate-500/15 text-slate-300',
  REJECTED: 'border-rose-400/40 bg-rose-500/15 text-rose-300',
  ARCHIVED: 'border-indigo-400/30 bg-indigo-500/10 text-indigo-300',
};

const ROLE_STYLES: Record<UserRole, string> = {
  SUPER_ADMIN: 'border-electric-400/50 bg-electric-500/20 text-electric-300',
  ADMIN: 'border-cyan-400/40 bg-cyan-500/15 text-cyan-300',
  EDITOR: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
  VIEWER: 'border-slate-400/40 bg-slate-500/15 text-slate-300',
};

export const KnowledgeStatusBadge: React.FC<{ status: KnowledgeStatus }> = ({ status }) => (
  <span
    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${STATUS_STYLES[status]}`}
  >
    {status}
  </span>
);

export const RoleBadge: React.FC<{ role: UserRole }> = ({ role }) => (
  <span
    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${ROLE_STYLES[role]}`}
  >
    {role}
  </span>
);

export const MockBadge: React.FC<{ label?: string }> = ({ label = 'DEV MOCK DATA' }) => (
  <span className="inline-flex items-center rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-300">
    {label}
  </span>
);
