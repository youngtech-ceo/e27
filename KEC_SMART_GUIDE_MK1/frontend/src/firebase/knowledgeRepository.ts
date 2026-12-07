import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { KnowledgeDraftInput } from '../services/dataStore';
import {
  ConversationMessage,
  KnowledgeItem,
  KnowledgeStatus,
  UserRecord,
  UserRole,
} from '../utils/types';
import { getFirebaseAuth, getFirebaseDb } from './config';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') {
    return val;
  }
  return new Date().toISOString();
}

function mapKnowledgeDoc(id: string, data: Record<string, unknown>): KnowledgeItem {
  return {
    id,
    title: String(data.title ?? ''),
    content: String(data.content ?? ''),
    category: String(data.category ?? 'General Campus'),
    keywords: Array.isArray(data.keywords) ? data.keywords.map(String) : [],
    department: String(data.department ?? 'All'),
    location: String(data.location ?? 'Campus'),
    contactDetails: data.contactDetails ? String(data.contactDetails) : undefined,
    notes: data.notes ? String(data.notes) : undefined,
    sourceType: (data.sourceType as KnowledgeItem['sourceType']) ?? 'MANUAL_ENTRY',
    sourceUrl: data.sourceUrl ? String(data.sourceUrl) : undefined,
    sourceTitle: data.sourceTitle ? String(data.sourceTitle) : undefined,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
    createdBy: String(data.createdBy ?? 'unknown'),
    approvedBy: data.approvedBy ? String(data.approvedBy) : undefined,
    approvedAt: data.approvedAt ? toIsoString(data.approvedAt) : undefined,
    rejectedReason: data.rejectedReason ? String(data.rejectedReason) : undefined,
    status: (data.status as KnowledgeStatus) ?? 'PENDING',
    language: data.language === 'ta' ? 'ta' : 'en',
    version: Number(data.version ?? 1),
    isMock: false,
  };
}

export function subscribePublicApprovedKnowledge(
  onData: (items: KnowledgeItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const q = query(
    collection(db, 'knowledgeItems'),
    where('status', '==', 'APPROVED'),
    orderBy('updatedAt', 'desc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        mapKnowledgeDoc(d.id, d.data() as Record<string, unknown>)
      );
      onData(items);
    },
    (error) => onError?.(error)
  );
}

export function subscribeAllKnowledge(
  onData: (items: KnowledgeItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  const db = getFirebaseDb();
  if (!db) return () => {};

  const q = query(collection(db, 'knowledgeItems'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        mapKnowledgeDoc(d.id, d.data() as Record<string, unknown>)
      );
      onData(items);
    },
    (error) => onError?.(error)
  );
}

export async function saveFirestoreKnowledge(
  input: KnowledgeDraftInput,
  actorEmail: string
): Promise<string> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase Firestore is not configured.');

  const payload: Record<string, unknown> = {
    title: input.title.trim(),
    content: input.content.trim(),
    category: input.category,
    keywords: input.keywords,
    department: input.department.trim() || 'All',
    location: input.location.trim() || 'Campus',
    contactDetails: input.contactDetails?.trim() || null,
    notes: input.notes?.trim() || null,
    sourceType: input.sourceType,
    sourceUrl: input.sourceUrl?.trim() || null,
    sourceTitle: input.sourceTitle?.trim() || null,
    language: input.language,
    status: input.status,
    updatedAt: serverTimestamp(),
  };

  if (input.status === 'APPROVED') {
    payload.approvedBy = actorEmail;
    payload.approvedAt = serverTimestamp();
  }

  if (input.id) {
    const ref = doc(db, 'knowledgeItems', input.id);
    await updateDoc(ref, payload);
    return input.id;
  }

  const createdRef = await addDoc(collection(db, 'knowledgeItems'), {
    ...payload,
    createdBy: actorEmail,
    createdAt: serverTimestamp(),
    version: 1,
  });
  return createdRef.id;
}

export async function updateFirestoreKnowledgeStatus(
  id: string,
  status: KnowledgeStatus,
  actorEmail: string,
  reason?: string
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase Firestore is not configured.');

  const updates: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (status === 'APPROVED') {
    updates.approvedBy = actorEmail;
    updates.approvedAt = serverTimestamp();
  }
  if (status === 'REJECTED' && reason) {
    updates.rejectedReason = reason;
  }
  await updateDoc(doc(db, 'knowledgeItems', id), updates);
}

export async function deleteFirestoreKnowledge(id: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase Firestore is not configured.');
  await deleteDoc(doc(db, 'knowledgeItems', id));
}

export async function saveFirestoreConversation(
  message: ConversationMessage
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  try {
    await addDoc(collection(db, 'conversations'), {
      question: message.question,
      answer: message.answer,
      language: message.language,
      grounded: message.grounded,
      sourceTier: message.sourceTier ?? 'UNVERIFIED',
      sources: message.sources,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal if conversation logging is blocked by rules/offline
  }
}

export async function signInFirebaseAdmin(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) throw new Error('Firebase Auth is not configured.');
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function signOutFirebaseAdmin(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await signOut(auth);
}

export function subscribeFirebaseUser(
  onUser: (user: UserRecord | null) => void
): () => void {
  const auth = getFirebaseAuth();
  const db = getFirebaseDb();
  if (!auth) return () => {};

  return onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      onUser(null);
      return;
    }

    let role: UserRole = 'VIEWER';
    if (db) {
      try {
        const snap = await getDoc(doc(db, 'users', fbUser.uid));
        if (snap.exists()) {
          const r = snap.data().role as UserRole | undefined;
          if (r) role = r;
        }
      } catch {
        // Fallback to token/default viewer if users doc is unreadable
      }
    }

    onUser({
      uid: fbUser.uid,
      email: fbUser.email ?? 'admin@kec',
      displayName: fbUser.displayName ?? fbUser.email ?? 'Authenticated User',
      role,
      active: true,
      lastLoginAt: new Date().toISOString(),
    });
  });
}
