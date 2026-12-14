import React, { useState } from 'react';
import {
  Archive,
  CheckCircle2,
  ExternalLink,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { KnowledgeStatusBadge, MockBadge } from '../components/StatusBadge';
import { useAppState } from '../hooks/useAppState';
import { canUserApprove, canUserEdit } from '../services/dataStore';
import { KEC_VERIFIED_KNOWLEDGE } from '../services/kecVerifiedKnowledge';
import { KNOWLEDGE_CATEGORIES } from '../utils/constants';
import {
  KnowledgeItem,
  KnowledgeStatus,
  SourceType,
  SupportedLanguage,
} from '../utils/types';

export const DatabaseManagerView: React.FC<{
  onEditItem: (item: KnowledgeItem) => void;
}> = ({ onEditItem }) => {
  const {
    state,
    firebaseLive,
    firebaseAuthenticated,
    saveKnowledgeItem,
    transitionKnowledgeStatus,
    deleteKnowledgeItem,
  } = useAppState();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<KnowledgeStatus | 'ALL'>('ALL');
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const handleImportKecVerified = async () => {
    setImporting(true);
    let added = 0;
    for (const item of KEC_VERIFIED_KNOWLEDGE) {
      const res = await saveKnowledgeItem({
        title: item.title,
        content: item.content,
        category: item.category,
        department: item.department,
        keywords: item.keywords,
        location: item.location,
        contactDetails: item.contactDetails,
        sourceType: item.sourceType,
        sourceUrl: item.sourceUrl,
        sourceTitle: item.sourceTitle,
        language: item.language,
        status: 'APPROVED',
      });
      if (res.ok) added += 1;
    }
    setImporting(false);
    setActionMsg(`Imported ${added} verified kongu.ac.in records into database.`);
  };

  const filtered = state.knowledgeItems.filter((item) => {
    if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.content.toLowerCase().includes(q) ||
      item.department.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });

  const canApprove = canUserApprove(state.currentUser.role);
  const canEdit = canUserEdit(state.currentUser.role);

  const handleStatusChange = async (id: string, status: KnowledgeStatus) => {
    const res = await transitionKnowledgeStatus(id, status);
    setActionMsg(res.ok ? `Updated record status to ${status}.` : res.error ?? 'Action failed.');
  };

  const handleDelete = async (id: string) => {
    const res = await deleteKnowledgeItem(id);
    setActionMsg(res.ok ? 'Record deleted.' : res.error ?? 'Delete failed.');
  };

  return (
    <div className="space-y-4">
      <div className="rd-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Firebase database by title, answer, department, or keyword..."
            className="rd-input pl-9"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as KnowledgeStatus | 'ALL')}
          className="rd-input sm:w-48"
        >
          <option value="ALL">All Statuses</option>
          <option value="APPROVED">APPROVED (Live)</option>
          <option value="PENDING">PENDING</option>
          <option value="DRAFT">DRAFT</option>
          <option value="REJECTED">REJECTED</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>
        {canApprove && (!firebaseLive || firebaseAuthenticated) && (
          <button
            type="button"
            disabled={importing}
            onClick={() => void handleImportKecVerified()}
            className="rd-btn-secondary shrink-0 text-xs"
          >
            {importing ? 'Syncing...' : 'Sync kongu.ac.in Data'}
          </button>
        )}
      </div>

      {actionMsg && (
        <div className="rounded-xl border border-electric-500/30 bg-electric-500/10 px-4 py-2 text-xs text-electric-200">
          {actionMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3">
        {filtered.map((item) => (
          <article key={item.id} className="rd-card space-y-2.5 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-white">{item.title}</h3>
                  <KnowledgeStatusBadge status={item.status} />
                  {item.isMock && <MockBadge />}
                </div>
                <p className="text-xs text-slate-400">
                  {item.category} • Dept: {item.department} • Location: {item.location} •{' '}
                  {item.language.toUpperCase()}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {canApprove && item.status !== 'APPROVED' && (
                  <button
                    type="button"
                    onClick={() => void handleStatusChange(item.id, 'APPROVED')}
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                )}
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => onEditItem(item)}
                    className="rd-btn-secondary px-3 py-1.5 text-xs"
                  >
                    Edit
                  </button>
                )}
                {canApprove && item.status !== 'ARCHIVED' && (
                  <button
                    type="button"
                    onClick={() => void handleStatusChange(item.id, 'ARCHIVED')}
                    className="rd-btn-secondary px-2.5 py-1.5 text-xs text-indigo-300"
                    title="Archive record"
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                )}
                {canApprove && (
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    className="rd-btn-secondary px-2.5 py-1.5 text-xs text-rose-300"
                    title="Delete record"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-200">{item.content}</p>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-navy-700 pt-2 text-[11px] text-slate-400">
              <span>
                Keywords: {item.keywords.join(', ') || 'none'} • Added by {item.createdBy}
              </span>
              {item.sourceUrl && (
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-electric-300 hover:underline"
                >
                  Source Link
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </article>
        ))}

        {filtered.length === 0 && (
          <div className="rd-card p-8 text-center text-sm text-slate-400">
            No database records match your search.
          </div>
        )}
      </div>
    </div>
  );
};

export const QuickAddInfoView: React.FC<{
  editingItem?: KnowledgeItem | null;
  onClearEditing: () => void;
}> = ({ editingItem, onClearEditing }) => {
  const { state, saveKnowledgeItem } = useAppState();
  const canApprove = canUserApprove(state.currentUser.role);
  const canEdit = canUserEdit(state.currentUser.role);

  const [title, setTitle] = useState(editingItem?.title ?? '');
  const [category, setCategory] = useState(editingItem?.category ?? KNOWLEDGE_CATEGORIES[0]);
  const [department, setDepartment] = useState(editingItem?.department ?? '');
  const [content, setContent] = useState(editingItem?.content ?? '');
  const [keywordsText, setKeywordsText] = useState(editingItem?.keywords.join(', ') ?? '');
  const [location, setLocation] = useState(editingItem?.location ?? '');
  const [contactDetails, setContactDetails] = useState(editingItem?.contactDetails ?? '');
  const [sourceType, setSourceType] = useState<SourceType>(
    editingItem?.sourceType ?? 'MANUAL_ENTRY'
  );
  const [sourceUrl, setSourceUrl] = useState(editingItem?.sourceUrl ?? '');
  const [language, setLanguage] = useState<SupportedLanguage>(editingItem?.language ?? 'en');
  const [notes, setNotes] = useState(editingItem?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const submitWithStatus = async (targetStatus: KnowledgeStatus) => {
    if (!title.trim() || !content.trim()) {
      setFeedback({ ok: false, text: 'Please fill in both Question/Title and Answer Details.' });
      return;
    }
    setSaving(true);
    const result = await saveKnowledgeItem({
      id: editingItem?.id,
      title,
      category,
      department,
      content,
      keywords: keywordsText
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean),
      location,
      contactDetails,
      sourceType,
      sourceUrl,
      language,
      status: targetStatus,
      notes,
    });
    setSaving(false);

    if (!result.ok) {
      setFeedback({ ok: false, text: result.error ?? 'Failed to save entry.' });
      return;
    }

    setFeedback({
      ok: true,
      text: `Saved "${title}" (${targetStatus}) to database! Visitors can query it immediately if APPROVED.`,
    });
    if (!editingItem) {
      setTitle('');
      setContent('');
      setKeywordsText('');
      setLocation('');
      setContactDetails('');
      setSourceUrl('');
      setNotes('');
    }
  };

  return (
    <div className="rd-card space-y-5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-white">
            {editingItem ? `Edit Record: ${editingItem.title}` : 'Add Campus Information to Firebase'}
          </h2>
          <p className="text-xs text-slate-400">
            Any detail published as <strong>APPROVED</strong> is searched first when visitors tap
            Ask on the AI Eye Face.
          </p>
        </div>
        {editingItem && (
          <button type="button" onClick={onClearEditing} className="rd-btn-secondary text-xs">
            Cancel Edit
          </button>
        )}
      </div>

      {!canEdit && (
        <div className="rounded-xl border border-rose-400/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          Current role ({state.currentUser.role}) is read-only. Switch to EDITOR, ADMIN, or
          SUPER_ADMIN.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Topic / Question Title *
          </label>
          <input
            className="rd-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Central Library Working Hours"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">Category *</label>
          <select
            className="rd-input"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {KNOWLEDGE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Verified Answer / Information *
          </label>
          <textarea
            rows={4}
            className="rd-input"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write the exact verified answer the AI robot should speak to visitors..."
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Search Keywords (comma-separated)
          </label>
          <input
            className="rd-input"
            value={keywordsText}
            onChange={(e) => setKeywordsText(e.target.value)}
            placeholder="library, timings, open, books"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">Department</label>
          <input
            className="rd-input"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="e.g., ECE, CSE, Admissions"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">Campus Location</label>
          <input
            className="rd-input"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Block / Building / Floor"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">Language</label>
          <select
            className="rd-input"
            value={language}
            onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
          >
            <option value="en">English (en)</option>
            <option value="ta">Tamil (ta)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Source URL (optional)
          </label>
          <input
            type="url"
            className="rd-input"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://www.kongu.ac.in/..."
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Contact Details (optional)
          </label>
          <input
            className="rd-input"
            value={contactDetails}
            onChange={(e) => setContactDetails(e.target.value)}
            placeholder="Office phone or email"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">Source Type</label>
          <select
            className="rd-input"
            value={sourceType}
            onChange={(e) => setSourceType(e.target.value as SourceType)}
          >
            <option value="MANUAL_ENTRY">MANUAL_ENTRY</option>
            <option value="ADMIN_IMPORT">ADMIN_IMPORT</option>
            <option value="WEB_RESEARCH">WEB_RESEARCH</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">Notes (optional)</label>
          <input
            className="rd-input"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Internal note"
          />
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs ${
            feedback.ok
              ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
              : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        {canApprove && (
          <button
            type="button"
            disabled={saving}
            onClick={() => void submitWithStatus('APPROVED')}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/25 px-5 py-2.5 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-500/35"
          >
            <CheckCircle2 className="h-4 w-4" />
            Save &amp; Publish (Live)
          </button>
        )}
        <button
          type="button"
          disabled={!canEdit || saving}
          onClick={() => void submitWithStatus('PENDING')}
          className="rd-btn-primary"
        >
          Submit for Approval
        </button>
        <button
          type="button"
          disabled={!canEdit || saving}
          onClick={() => void submitWithStatus('DRAFT')}
          className="rd-btn-secondary"
        >
          Save as Draft
        </button>
      </div>
    </div>
  );
};

export const PendingApprovalsView: React.FC = () => {
  const { state, transitionKnowledgeStatus } = useAppState();
  const [rejectReasonMap, setRejectReasonMap] = useState<Record<string, string>>({});
  const canApprove = canUserApprove(state.currentUser.role);
  const pendingItems = state.knowledgeItems.filter((item) => item.status === 'PENDING');

  return (
    <div className="space-y-4">
      {!canApprove && (
        <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          Approval actions require <strong>ADMIN</strong> or <strong>SUPER_ADMIN</strong> role.
        </div>
      )}

      {pendingItems.map((item) => (
        <article key={item.id} className="rd-card space-y-3 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-white">{item.title}</h3>
                <KnowledgeStatusBadge status={item.status} />
                {item.isMock && <MockBadge />}
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Submitted by {item.createdBy} • {item.category}
              </p>
            </div>
            {item.sourceUrl && (
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-electric-300 hover:underline"
              >
                Source
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          <p className="rounded-xl border border-navy-700 bg-navy-950/70 p-3 text-sm text-slate-200">
            {item.content}
          </p>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              value={rejectReasonMap[item.id] ?? ''}
              onChange={(e) =>
                setRejectReasonMap((prev) => ({ ...prev, [item.id]: e.target.value }))
              }
              placeholder="Optional rejection note..."
              className="rd-input flex-1 py-2 text-xs"
            />
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!canApprove}
                onClick={() => void transitionKnowledgeStatus(item.id, 'APPROVED')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40"
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve &amp; Publish
              </button>
              <button
                type="button"
                disabled={!canApprove}
                onClick={() =>
                  void transitionKnowledgeStatus(
                    item.id,
                    'REJECTED',
                    rejectReasonMap[item.id] || 'Needs verified source'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/50 bg-rose-500/20 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/30 disabled:opacity-40"
              >
                <XCircle className="h-4 w-4" />
                Reject
              </button>
            </div>
          </div>
        </article>
      ))}

      {pendingItems.length === 0 && (
        <div className="rd-card p-8 text-center text-sm text-slate-400">
          No pending records awaiting review.
        </div>
      )}
    </div>
  );
};
