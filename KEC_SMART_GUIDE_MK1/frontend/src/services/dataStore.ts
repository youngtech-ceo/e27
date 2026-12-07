import { DEFAULT_SYSTEM_SETTINGS } from '../utils/constants';
import {
  AuditLog,
  CampusLocation,
  Department,
  FaqItem,
  KnowledgeItem,
  KnowledgeStatus,
  SearchJob,
  SystemSettings,
  UserRecord,
  UserRole,
} from '../utils/types';
import {
  MOCK_AUDIT_LOGS,
  MOCK_DEPARTMENTS,
  MOCK_FAQS,
  MOCK_KNOWLEDGE_ITEMS,
  MOCK_LOCATIONS,
  MOCK_USERS,
} from './mockData';

export interface KnowledgeDraftInput {
  id?: string;
  title: string;
  content: string;
  category: string;
  department: string;
  keywords: string[];
  location: string;
  contactDetails?: string;
  sourceType: KnowledgeItem['sourceType'];
  sourceUrl?: string;
  sourceTitle?: string;
  language: KnowledgeItem['language'];
  status: KnowledgeStatus;
  notes?: string;
}

export interface Phase1State {
  isMockMode: boolean;
  currentUser: UserRecord;
  users: UserRecord[];
  knowledgeItems: KnowledgeItem[];
  departments: Department[];
  locations: CampusLocation[];
  faqs: FaqItem[];
  searchJobs: SearchJob[];
  auditLogs: AuditLog[];
  settings: SystemSettings;
}

export function createInitialPhase1State(): Phase1State {
  return {
    isMockMode: true,
    currentUser: MOCK_USERS[0],
    users: [...MOCK_USERS],
    knowledgeItems: [...MOCK_KNOWLEDGE_ITEMS],
    departments: [...MOCK_DEPARTMENTS],
    locations: [...MOCK_LOCATIONS],
    faqs: [...MOCK_FAQS],
    searchJobs: [],
    auditLogs: [...MOCK_AUDIT_LOGS],
    settings: { ...DEFAULT_SYSTEM_SETTINGS },
  };
}

export function canUserApprove(role: UserRole): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN';
}

export function canUserEdit(role: UserRole): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'EDITOR';
}

export function findDuplicateKnowledge(
  items: KnowledgeItem[],
  title: string,
  sourceUrl?: string,
  excludeId?: string
): KnowledgeItem | undefined {
  const normalizedTitle = title.trim().toLowerCase();
  const normalizedUrl = sourceUrl?.trim().toLowerCase();
  return items.find((item) => {
    if (excludeId && item.id === excludeId) return false;
    if (item.status === 'ARCHIVED') return false;
    if (item.title.trim().toLowerCase() === normalizedTitle) return true;
    if (normalizedUrl && item.sourceUrl?.trim().toLowerCase() === normalizedUrl) return true;
    return false;
  });
}
