import {
  AuditLog,
  CampusLocation,
  Department,
  FaqItem,
  KnowledgeItem,
  UserRecord,
} from '../utils/types';
import {
  KEC_VERIFIED_DEPARTMENTS,
  KEC_VERIFIED_FAQS,
  KEC_VERIFIED_KNOWLEDGE,
  KEC_VERIFIED_LOCATIONS,
} from './kecVerifiedKnowledge';

/**
 * Initial Knowledge Catalog:
 * - Approved KEC records are verified facts sourced from https://www.kongu.ac.in/
 * - Sample DRAFT / PENDING / ARCHIVED items & user accounts below are labeled
 *   `isMock: true` for local UI workflow testing when Firebase Auth is not connected.
 */

export const MOCK_USERS: UserRecord[] = [
  {
    uid: 'mock-super-admin-01',
    email: 'lead.engineer@kec-mk1.local',
    displayName: 'Project Lead (Local Admin)',
    role: 'SUPER_ADMIN',
    active: true,
    lastLoginAt: '2026-12-14T09:00:00Z',
  },
  {
    uid: 'mock-admin-02',
    email: 'faculty.reviewer@kec-mk1.local',
    displayName: 'Faculty Reviewer (Local Admin)',
    role: 'ADMIN',
    active: true,
    lastLoginAt: '2026-12-14T08:30:00Z',
  },
  {
    uid: 'mock-editor-03',
    email: 'student.editor@kec-mk1.local',
    displayName: 'Student Data Editor (Local Editor)',
    role: 'EDITOR',
    active: true,
    lastLoginAt: '2026-12-13T17:15:00Z',
  },
  {
    uid: 'mock-viewer-04',
    email: 'guest.viewer@kec-mk1.local',
    displayName: 'Lab Observer (Local Viewer)',
    role: 'VIEWER',
    active: true,
    lastLoginAt: '2026-12-12T11:45:00Z',
  },
];

export const MOCK_DEPARTMENTS: Department[] = [...KEC_VERIFIED_DEPARTMENTS];

export const MOCK_LOCATIONS: CampusLocation[] = [...KEC_VERIFIED_LOCATIONS];

export const MOCK_FAQS: FaqItem[] = [...KEC_VERIFIED_FAQS];

export const MOCK_KNOWLEDGE_ITEMS: KnowledgeItem[] = [
  ...KEC_VERIFIED_KNOWLEDGE,
  {
    id: 'kb-pending-sample-mock',
    title: 'KEC Annual Tech Symposium Schedule [DEV MOCK]',
    content:
      '[DEV MOCK] Sample pending entry awaiting admin review before publishing to visitors.',
    category: 'General Campus',
    keywords: ['symposium', 'event', 'schedule'],
    department: 'All',
    location: 'Convention Centre',
    sourceType: 'MANUAL_ENTRY',
    createdAt: '2026-12-13T14:00:00Z',
    updatedAt: '2026-12-13T14:00:00Z',
    createdBy: 'student.editor@kec-mk1.local',
    status: 'PENDING',
    language: 'en',
    version: 1,
    isMock: true,
  },
  {
    id: 'kb-draft-sample-mock',
    title: 'ECE Robotics Lab Workshop Notes [DEV MOCK]',
    content:
      '[DEV MOCK] Draft workshop entry saved by an editor prior to submission.',
    category: 'Departments',
    keywords: ['robotics', 'workshop', 'ece'],
    department: 'ECE',
    location: 'ECE Block',
    sourceType: 'MANUAL_ENTRY',
    createdAt: '2026-12-13T08:00:00Z',
    updatedAt: '2026-12-13T08:00:00Z',
    createdBy: 'student.editor@kec-mk1.local',
    status: 'DRAFT',
    language: 'en',
    version: 1,
    isMock: true,
  },
];

export const MOCK_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'audit-01',
    actor: 'kongu.ac.in-sync',
    actorRole: 'SUPER_ADMIN',
    action: 'IMPORT_KEC_PORTAL',
    targetType: 'knowledgeItems',
    targetId: 'kec-principal-leadership',
    details: 'Loaded verified Kongu Engineering College data from https://www.kongu.ac.in/',
    timestamp: '2026-12-14T09:00:00Z',
  },
];
