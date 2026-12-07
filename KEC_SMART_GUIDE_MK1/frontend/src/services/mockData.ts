import {
  AuditLog,
  CampusLocation,
  Department,
  FaqItem,
  KnowledgeItem,
  UserRecord,
} from '../utils/types';

/**
 * PHASE 1 DEVELOPMENT MOCK DATA
 * ---------------------------------------------------------
 * All records below are clearly marked with `isMock: true`
 * and `[DEV MOCK]` indicators for Phase 1 UI development only.
 * Replace via Firestore + Cloud Functions in Phases 2-6.
 */

export const MOCK_USERS: UserRecord[] = [
  {
    uid: 'mock-super-admin-01',
    email: 'lead.engineer@kec-mk1.local',
    displayName: 'Project Lead (Mock Super Admin)',
    role: 'SUPER_ADMIN',
    active: true,
    lastLoginAt: '2026-12-01T09:00:00Z',
  },
  {
    uid: 'mock-admin-02',
    email: 'faculty.reviewer@kec-mk1.local',
    displayName: 'Faculty Reviewer (Mock Admin)',
    role: 'ADMIN',
    active: true,
    lastLoginAt: '2026-12-01T08:30:00Z',
  },
  {
    uid: 'mock-editor-03',
    email: 'student.editor@kec-mk1.local',
    displayName: 'Student Data Editor (Mock Editor)',
    role: 'EDITOR',
    active: true,
    lastLoginAt: '2026-11-30T17:15:00Z',
  },
  {
    uid: 'mock-viewer-04',
    email: 'guest.viewer@kec-mk1.local',
    displayName: 'Lab Observer (Mock Viewer)',
    role: 'VIEWER',
    active: true,
    lastLoginAt: '2026-11-29T11:45:00Z',
  },
];

export const MOCK_DEPARTMENTS: Department[] = [
  {
    id: 'dept-ece-mock',
    code: 'ECE',
    name: 'Electronics and Communication Engineering [DEV MOCK]',
    block: 'ECE Block (Placeholder — verify with campus office)',
    hodOffice: 'Verify exact room number before publishing',
    contactEmail: 'verify-official-site@example.invalid',
    summary:
      '[DEV MOCK] Sample department entry for Phase 1 UI testing. Replace with verified KEC ECE department details from kongu.ac.in.',
    isMock: true,
  },
  {
    id: 'dept-cse-mock',
    code: 'CSE',
    name: 'Computer Science and Engineering [DEV MOCK]',
    block: 'IT Park / CSE Block (Placeholder)',
    hodOffice: 'Verify exact room number before publishing',
    contactEmail: 'verify-official-site@example.invalid',
    summary:
      '[DEV MOCK] Sample department entry for Phase 1 UI testing. Replace with verified KEC CSE department details.',
    isMock: true,
  },
  {
    id: 'dept-eee-mock',
    code: 'EEE',
    name: 'Electrical and Electronics Engineering [DEV MOCK]',
    block: 'EEE Block (Placeholder)',
    hodOffice: 'Verify exact room number before publishing',
    summary:
      '[DEV MOCK] Sample department entry for Phase 1 UI testing. Replace with verified KEC EEE department details.',
    isMock: true,
  },
];

export const MOCK_LOCATIONS: CampusLocation[] = [
  {
    id: 'loc-admin-mock',
    name: 'Administrative Office [DEV MOCK]',
    category: 'ADMIN',
    building: 'Main Administrative Block (Placeholder)',
    floor: 'Ground Floor (Verify)',
    directionsFromMainGate:
      '[DEV MOCK] Sample navigation placeholder. Enter verified walking directions from Main Gate in Phase 3.',
    timings: 'Verify official working hours before publishing',
    isMock: true,
  },
  {
    id: 'loc-library-mock',
    name: 'Central Library [DEV MOCK]',
    category: 'LIBRARY',
    building: 'Central Library Complex (Placeholder)',
    floor: 'Verify floors',
    directionsFromMainGate:
      '[DEV MOCK] Sample navigation placeholder. Replace with verified campus route.',
    timings: 'Verify official library timings before publishing',
    isMock: true,
  },
  {
    id: 'loc-placement-mock',
    name: 'Placement & Training Cell [DEV MOCK]',
    category: 'PLACEMENT',
    building: 'Placement Block (Placeholder)',
    floor: 'Verify floor',
    directionsFromMainGate:
      '[DEV MOCK] Sample navigation placeholder. Replace with verified campus route.',
    isMock: true,
  },
];

export const MOCK_FAQS: FaqItem[] = [
  {
    id: 'faq-welcome-mock',
    question: 'What is KEC Smart Guide MK1?',
    answer:
      '[DEV MOCK] KEC Smart Guide MK1 is an AI-powered mobile campus guide prototype built for Kongu Engineering College visitors, combining an ESP32 mobile chassis with a verified campus knowledge assistant.',
    category: 'General Campus',
    language: 'en',
    keywords: ['smart guide', 'mk1', 'robot', 'kec', 'about'],
    verified: true,
    isMock: true,
  },
  {
    id: 'faq-fallback-mock',
    question: 'Where is Kongu Engineering College located?',
    answer:
      '[DEV MOCK] Kongu Engineering College is located in Perundurai, Erode District, Tamil Nadu. Please verify exact campus block directions with the main reception desk.',
    category: 'Campus Directions',
    language: 'en',
    keywords: ['location', 'where', 'perundurai', 'erode', 'address', 'campus'],
    verified: true,
    isMock: true,
  },
  {
    id: 'faq-ta-mock',
    question: 'KEC ஸ்மார்ட் வழிகாட்டி என்றால் என்ன?',
    answer:
      '[DEV MOCK] KEC ஸ்மார்ட் வழிகாட்டி MK1 என்பது கொங்கு பொறியியல் கல்லூரி பார்வையாளர்களுக்கு உதவும் AI வழிகாட்டி ரோபோ ஆகும்.',
    category: 'General Campus',
    language: 'ta',
    keywords: ['வழிகாட்டி', 'kec', 'ரோபோ'],
    verified: true,
    isMock: true,
  },
];

export const MOCK_KNOWLEDGE_ITEMS: KnowledgeItem[] = [
  {
    id: 'kb-001-mock',
    title: 'KEC Smart Guide MK1 Visitor Capabilities [DEV MOCK]',
    content:
      '[DEV MOCK] KEC Smart Guide MK1 greets approaching visitors, listens to voice or text questions, searches approved Kongu Engineering College records, and responds via on-screen text and speech synthesis.',
    category: 'General Campus',
    keywords: ['capabilities', 'robot', 'visitor', 'help', 'guide', 'kec'],
    department: 'All',
    location: 'Main Reception Lobby (Placeholder)',
    contactDetails: 'Verify reception desk contact before publishing',
    notes: 'Phase 1 sample approved record for testing grounded retrieval UI.',
    sourceType: 'MANUAL_ENTRY',
    sourceUrl: 'https://www.kongu.ac.in',
    sourceTitle: 'Official KEC Portal (Mock Reference)',
    createdAt: '2026-11-28T10:00:00Z',
    updatedAt: '2026-11-28T10:30:00Z',
    createdBy: 'lead.engineer@kec-mk1.local',
    approvedBy: 'faculty.reviewer@kec-mk1.local',
    approvedAt: '2026-11-28T11:00:00Z',
    status: 'APPROVED',
    language: 'en',
    version: 1,
    isMock: true,
  },
  {
    id: 'kb-002-mock',
    title: 'Kongu Engineering College Overview [DEV MOCK]',
    content:
      '[DEV MOCK] Sample overview entry for Kongu Engineering College, Perundurai, Erode. Administrators should import or enter verified accreditation, department list, and office timings before field deployment.',
    category: 'Admissions',
    keywords: ['kongu', 'engineering', 'college', 'overview', 'perundurai', 'admission'],
    department: 'Admissions',
    location: 'Administrative Block (Placeholder)',
    notes: 'Phase 1 mock record — replace with verified facts.',
    sourceType: 'MANUAL_ENTRY',
    sourceUrl: 'https://www.kongu.ac.in',
    sourceTitle: 'KEC Main Portal (Mock Reference)',
    createdAt: '2026-11-29T09:15:00Z',
    updatedAt: '2026-11-29T09:20:00Z',
    createdBy: 'lead.engineer@kec-mk1.local',
    approvedBy: 'faculty.reviewer@kec-mk1.local',
    approvedAt: '2026-11-29T10:00:00Z',
    status: 'APPROVED',
    language: 'en',
    version: 1,
    isMock: true,
  },
  {
    id: 'kb-003-mock',
    title: 'Central Library Reference Draft [DEV MOCK]',
    content:
      '[DEV MOCK] Placeholder summary awaiting admin verification of exact weekday, Saturday, and exam-period library timings from official KEC circulars.',
    category: 'Library',
    keywords: ['library', 'timings', 'books', 'reading', 'hall'],
    department: 'Central Library',
    location: 'Library Block (Placeholder)',
    notes: 'Needs official circular verification.',
    sourceType: 'WEB_RESEARCH',
    sourceUrl: 'https://www.kongu.ac.in/facilities/library.php',
    sourceTitle: 'KEC Library Page (Mock Candidate)',
    createdAt: '2026-11-30T14:00:00Z',
    updatedAt: '2026-11-30T14:00:00Z',
    createdBy: 'student.editor@kec-mk1.local',
    status: 'PENDING',
    language: 'en',
    version: 1,
    isMock: true,
  },
  {
    id: 'kb-004-mock',
    title: 'ECE Robotics & Embedded Lab Notes [DEV MOCK]',
    content:
      '[DEV MOCK] Draft notes for ECE department labs. Pending faculty review for exact lab names and floor numbers.',
    category: 'Departments',
    keywords: ['ece', 'electronics', 'communication', 'lab', 'robotics'],
    department: 'ECE',
    location: 'ECE Block (Placeholder)',
    sourceType: 'MANUAL_ENTRY',
    createdAt: '2026-12-01T08:00:00Z',
    updatedAt: '2026-12-01T08:00:00Z',
    createdBy: 'student.editor@kec-mk1.local',
    status: 'DRAFT',
    language: 'en',
    version: 1,
    isMock: true,
  },
  {
    id: 'kb-005-mock',
    title: 'Old Hostel Fee Circular 2023 [DEV MOCK]',
    content: '[DEV MOCK] Superseded sample record kept in archive for audit history demonstration.',
    category: 'Hostel & Dining',
    keywords: ['hostel', 'archive', 'old'],
    department: 'Hostel Office',
    location: 'Hostel Office',
    sourceType: 'ADMIN_IMPORT',
    createdAt: '2025-06-01T08:00:00Z',
    updatedAt: '2026-01-10T08:00:00Z',
    createdBy: 'lead.engineer@kec-mk1.local',
    status: 'ARCHIVED',
    language: 'en',
    version: 2,
    isMock: true,
  },
];

export const MOCK_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'audit-01',
    actor: 'faculty.reviewer@kec-mk1.local',
    actorRole: 'ADMIN',
    action: 'APPROVE_KNOWLEDGE',
    targetType: 'knowledgeItems',
    targetId: 'kb-002-mock',
    details: '[DEV MOCK] Approved sample KEC overview record v1',
    timestamp: '2026-11-29T10:00:00Z',
  },
  {
    id: 'audit-02',
    actor: 'student.editor@kec-mk1.local',
    actorRole: 'EDITOR',
    action: 'SUBMIT_PENDING',
    targetType: 'knowledgeItems',
    targetId: 'kb-003-mock',
    details: '[DEV MOCK] Submitted library timings candidate for admin verification',
    timestamp: '2026-11-30T14:00:00Z',
  },
  {
    id: 'audit-03',
    actor: 'lead.engineer@kec-mk1.local',
    actorRole: 'SUPER_ADMIN',
    action: 'UPDATE_SAFETY_SETTINGS',
    targetType: 'systemSettings',
    targetId: 'default',
    details: '[DEV MOCK] Verified default approach threshold = 100 cm, cooldown = 15 s',
    timestamp: '2026-12-01T09:05:00Z',
  },
];
