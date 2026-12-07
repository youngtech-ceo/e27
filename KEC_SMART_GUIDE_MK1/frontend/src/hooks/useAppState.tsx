import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isFirebaseConfigured } from '../firebase/config';
import {
  deleteFirestoreKnowledge,
  saveFirestoreConversation,
  saveFirestoreKnowledge,
  signInFirebaseAdmin,
  signOutFirebaseAdmin,
  subscribeAllKnowledge,
  subscribeFirebaseUser,
  subscribePublicApprovedKnowledge,
  updateFirestoreKnowledgeStatus,
} from '../firebase/knowledgeRepository';
import {
  canUserApprove,
  canUserEdit,
  createInitialPhase1State,
  findDuplicateKnowledge,
  KnowledgeDraftInput,
  Phase1State,
} from '../services/dataStore';
import {
  AuditLog,
  ConversationMessage,
  KnowledgeItem,
  KnowledgeStatus,
  SystemSettings,
  UserRole,
} from '../utils/types';

const CONVERSATIONS_STORAGE_KEY = 'kec_smart_guide_conversations_v1';

function loadStoredConversations(): ConversationMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ConversationMessage[]).slice(0, 30) : [];
  } catch {
    return [];
  }
}

interface AppContextValue {
  state: Phase1State;
  conversations: ConversationMessage[];
  firebaseLive: boolean;
  firebaseAuthenticated: boolean;
  firebaseError: string | null;
  recordConversation: (message: ConversationMessage) => void;
  clearConversations: () => void;
  switchMockUserRole: (role: UserRole) => void;
  updateUserRole: (uid: string, role: UserRole) => void;
  signInAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOutAdmin: () => Promise<void>;
  saveKnowledgeItem: (
    input: KnowledgeDraftInput
  ) => Promise<{ ok: boolean; error?: string; item?: KnowledgeItem }>;
  transitionKnowledgeStatus: (
    id: string,
    nextStatus: KnowledgeStatus,
    reason?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteKnowledgeItem: (id: string) => Promise<{ ok: boolean; error?: string }>;
  updateSettings: (partial: Partial<SystemSettings>) => void;
}

const AppStateContext = createContext<AppContextValue | null>(null);

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<Phase1State>(() => createInitialPhase1State());
  const [conversations, setConversations] = useState<ConversationMessage[]>(() =>
    loadStoredConversations()
  );
  const firebaseLive = isFirebaseConfigured();
  const [firebaseAuthenticated, setFirebaseAuthenticated] = useState(false);
  const [firebaseError, setFirebaseError] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseLive) return;

    let unsubKnowledge = () => {};
    const unsubAuth = subscribeFirebaseUser((authUser) => {
      unsubKnowledge();
      if (authUser) {
        setFirebaseAuthenticated(true);
        setState((prev) => ({
          ...prev,
          isMockMode: false,
          currentUser: authUser,
        }));
        unsubKnowledge = subscribeAllKnowledge(
          (items) => {
            setFirebaseError(null);
            setState((prev) => ({ ...prev, isMockMode: false, knowledgeItems: items }));
          },
          (err) => setFirebaseError(err.message)
        );
      } else {
        setFirebaseAuthenticated(false);
        setState((prev) => ({
          ...prev,
          isMockMode: false,
        }));
        unsubKnowledge = subscribePublicApprovedKnowledge(
          (items) => {
            setFirebaseError(null);
            setState((prev) => ({ ...prev, isMockMode: false, knowledgeItems: items }));
          },
          (err) => setFirebaseError(err.message)
        );
      }
    });

    return () => {
      unsubKnowledge();
      unsubAuth();
    };
  }, [firebaseLive]);

  const recordConversation = useCallback(
    (message: ConversationMessage) => {
      setConversations((prev) => {
        const next = [message, ...prev].slice(0, 30);
        try {
          window.localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });
      if (firebaseLive) {
        void saveFirestoreConversation(message);
      }
    },
    [firebaseLive]
  );

  const clearConversations = useCallback(() => {
    setConversations([]);
    try {
      window.localStorage.removeItem(CONVERSATIONS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const appendAudit = useCallback(
    (action: string, targetType: string, targetId: string, details: string): AuditLog => ({
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor: state.currentUser.email,
      actorRole: state.currentUser.role,
      action,
      targetType,
      targetId,
      details,
      timestamp: new Date().toISOString(),
    }),
    [state.currentUser.email, state.currentUser.role]
  );

  const switchMockUserRole = useCallback((role: UserRole) => {
    setState((prev) => {
      const found = prev.users.find((u) => u.role === role) ?? prev.currentUser;
      return { ...prev, currentUser: found };
    });
  }, []);

  const updateUserRole = useCallback(
    (uid: string, role: UserRole) => {
      if (state.currentUser.role !== 'SUPER_ADMIN') return;
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.uid === uid ? { ...u, role } : u)),
        auditLogs: [
          appendAudit('UPDATE_USER_ROLE', 'users', uid, `Changed role to ${role}`),
          ...prev.auditLogs,
        ],
      }));
    },
    [appendAudit, state.currentUser.role]
  );

  const signInAdmin = useCallback(async (email: string, password: string) => {
    try {
      await signInFirebaseAdmin(email, password);
      setFirebaseError(null);
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Firebase login failed';
      setFirebaseError(msg);
      return { ok: false, error: msg };
    }
  }, []);

  const signOutAdmin = useCallback(async () => {
    await signOutFirebaseAdmin();
  }, []);

  const saveKnowledgeItem = useCallback(
    async (input: KnowledgeDraftInput) => {
      if (!canUserEdit(state.currentUser.role)) {
        return { ok: false, error: 'Current role lacks edit permissions.' };
      }
      if (input.status === 'APPROVED' && !canUserApprove(state.currentUser.role)) {
        return {
          ok: false,
          error: 'Editors cannot self-approve records. Submit as PENDING instead.',
        };
      }
      const duplicate = findDuplicateKnowledge(
        state.knowledgeItems,
        input.title,
        input.sourceUrl,
        input.id
      );
      if (duplicate) {
        return {
          ok: false,
          error: `Duplicate record detected ("${duplicate.title}"). Update existing record instead.`,
        };
      }

      if (firebaseLive) {
        try {
          await saveFirestoreKnowledge(input, state.currentUser.email);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : 'Failed to save to Firebase.',
          };
        }
      }

      const now = new Date().toISOString();
      let savedItem: KnowledgeItem | undefined;

      setState((prev) => {
        const existing = input.id
          ? prev.knowledgeItems.find((item) => item.id === input.id)
          : undefined;
        if (existing) {
          savedItem = {
            ...existing,
            ...input,
            id: existing.id,
            updatedAt: now,
            version: existing.version + 1,
            approvedBy:
              input.status === 'APPROVED' ? prev.currentUser.email : existing.approvedBy,
            approvedAt: input.status === 'APPROVED' ? now : existing.approvedAt,
          };
          return {
            ...prev,
            knowledgeItems: prev.knowledgeItems.map((item) =>
              item.id === existing.id ? savedItem! : item
            ),
            auditLogs: [
              appendAudit(
                'UPDATE_KNOWLEDGE',
                'knowledgeItems',
                existing.id,
                `Updated "${savedItem.title}" (${savedItem.status})`
              ),
              ...prev.auditLogs,
            ],
          };
        }

        savedItem = {
          id: `kb-${Date.now()}`,
          title: input.title.trim(),
          content: input.content.trim(),
          category: input.category,
          keywords: input.keywords,
          department: input.department.trim() || 'All',
          location: input.location.trim() || 'Campus',
          contactDetails: input.contactDetails?.trim() || undefined,
          notes: input.notes?.trim() || undefined,
          sourceType: input.sourceType,
          sourceUrl: input.sourceUrl?.trim() || undefined,
          sourceTitle: input.sourceTitle?.trim() || undefined,
          createdAt: now,
          updatedAt: now,
          createdBy: prev.currentUser.email,
          approvedBy: input.status === 'APPROVED' ? prev.currentUser.email : undefined,
          approvedAt: input.status === 'APPROVED' ? now : undefined,
          status: input.status,
          language: input.language,
          version: 1,
          isMock: true,
        };

        return {
          ...prev,
          knowledgeItems: [savedItem, ...prev.knowledgeItems],
          auditLogs: [
            appendAudit(
              'CREATE_KNOWLEDGE',
              'knowledgeItems',
              savedItem.id,
              `Created "${savedItem.title}" (${savedItem.status})`
            ),
            ...prev.auditLogs,
          ],
        };
      });

      return { ok: true, item: savedItem };
    },
    [appendAudit, firebaseLive, state.currentUser.email, state.currentUser.role, state.knowledgeItems]
  );

  const transitionKnowledgeStatus = useCallback(
    async (id: string, nextStatus: KnowledgeStatus, reason?: string) => {
      if (
        (nextStatus === 'APPROVED' || nextStatus === 'REJECTED') &&
        !canUserApprove(state.currentUser.role)
      ) {
        return { ok: false, error: 'Only ADMIN or SUPER_ADMIN can approve or reject records.' };
      }

      if (firebaseLive) {
        try {
          await updateFirestoreKnowledgeStatus(id, nextStatus, state.currentUser.email, reason);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : 'Firebase status update failed.',
          };
        }
      }

      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        knowledgeItems: prev.knowledgeItems.map((item) => {
          if (item.id !== id) return item;
          return {
            ...item,
            status: nextStatus,
            updatedAt: now,
            approvedBy: nextStatus === 'APPROVED' ? prev.currentUser.email : item.approvedBy,
            approvedAt: nextStatus === 'APPROVED' ? now : item.approvedAt,
            rejectedReason: nextStatus === 'REJECTED' ? reason : item.rejectedReason,
          };
        }),
        auditLogs: [
          appendAudit(
            `STATUS_${nextStatus}`,
            'knowledgeItems',
            id,
            reason ? `Status -> ${nextStatus}: ${reason}` : `Status -> ${nextStatus}`
          ),
          ...prev.auditLogs,
        ],
      }));
      return { ok: true };
    },
    [appendAudit, firebaseLive, state.currentUser.email, state.currentUser.role]
  );

  const deleteKnowledgeItem = useCallback(
    async (id: string) => {
      if (!canUserApprove(state.currentUser.role)) {
        return { ok: false, error: 'Only ADMIN or SUPER_ADMIN can permanently delete records.' };
      }

      if (firebaseLive) {
        try {
          await deleteFirestoreKnowledge(id);
          return { ok: true };
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : 'Firebase delete failed.',
          };
        }
      }

      setState((prev) => ({
        ...prev,
        knowledgeItems: prev.knowledgeItems.filter((item) => item.id !== id),
        auditLogs: [
          appendAudit('DELETE_KNOWLEDGE', 'knowledgeItems', id, `Deleted item ${id}`),
          ...prev.auditLogs,
        ],
      }));
      return { ok: true };
    },
    [appendAudit, firebaseLive, state.currentUser.role]
  );

  const updateSettings = useCallback(
    (partial: Partial<SystemSettings>) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...partial },
        auditLogs: [
          appendAudit('UPDATE_SETTINGS', 'systemSettings', 'default', 'Updated settings'),
          ...prev.auditLogs,
        ],
      }));
    },
    [appendAudit]
  );

  return (
    <AppStateContext.Provider
      value={{
        state,
        conversations,
        firebaseLive,
        firebaseAuthenticated,
        firebaseError,
        recordConversation,
        clearConversations,
        switchMockUserRole,
        updateUserRole,
        signInAdmin,
        signOutAdmin,
        saveKnowledgeItem,
        transitionKnowledgeStatus,
        deleteKnowledgeItem,
        updateSettings,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
};

export function useAppState(): AppContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used inside AppStateProvider');
  }
  return ctx;
}
