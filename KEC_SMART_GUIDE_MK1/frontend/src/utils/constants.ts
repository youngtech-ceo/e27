import { AdminSectionId, SystemSettings, UserRole } from './types';

export const ROBOT_GREETING_EN =
  'Hi! Welcome to Kongu Engineering College. I am your KEC Smart Guide. How can I assist you today?';

export const ROBOT_GREETING_TA =
  'வணக்கம்! கொங்கு பொறியியல் கல்லூரிக்கு நல்வரவு. நான் உங்கள் KEC ஸ்மார்ட் வழிகாட்டி. இன்று நான் உங்களுக்கு எவ்வாறு உதவ முடியும்?';

export const UNVERIFIED_FALLBACK_ANSWER =
  'I do not have verified information about this yet. Please contact the appropriate college office.';

export const UNVERIFIED_FALLBACK_ANSWER_TA =
  'இதைப் பற்றிய சரிபார்க்கப்பட்ட தகவல் என்னிடம் இன்னும் இல்லை. தயவுசெய்து சம்பந்தப்பட்ட கல்லூரி அலுவலகத்தைத் தொடர்பு கொள்ளவும்.';

export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  esp32BaseUrl: import.meta.env.VITE_ESP32_BASE_URL || 'http://192.168.4.1',
  approachThresholdCm: 100,
  hysteresisCm: 15,
  greetingCooldownSec: 15,
  obstacleStopCm: 30,
  commandLeaseMs: 800,
  defaultLanguage: 'en',
  tamilSupportReady: true,
  webSearchProvider: 'gemini_grounding',
  appCheckEnabled: false,
  optionalCameraVerification: false,
};

export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  SUPER_ADMIN: [
    'Full Firebase database control & user role management',
    'Add, edit, approve, reject, archive, and delete campus records',
    'Configure AI / Google fallback & system settings',
  ],
  ADMIN: [
    'Add, edit, approve, reject, and archive campus records',
    'Test Firebase + Google AI fallback queries',
  ],
  EDITOR: [
    'Add and edit DRAFT or PENDING campus records',
    'Cannot self-approve records without Admin review',
  ],
  VIEWER: [
    'Read approved campus records only',
    'No write or approval permissions',
  ],
};

export const ADMIN_NAV_ITEMS: Array<{
  id: AdminSectionId;
  label: string;
  shortLabel: string;
}> = [
  { id: 'overview', label: 'Overview & DB Flow', shortLabel: 'Overview' },
  { id: 'quick-add', label: 'Add Campus Info', shortLabel: 'Add Info' },
  { id: 'database', label: 'Database Manager', shortLabel: 'Database' },
  { id: 'approvals', label: 'Pending Approvals', shortLabel: 'Approvals' },
  { id: 'ai-tester', label: 'AI & Google Tester', shortLabel: 'AI Tester' },
  { id: 'settings', label: 'Firebase & Settings', shortLabel: 'Settings' },
];

export const KNOWLEDGE_CATEGORIES = [
  'Departments',
  'Admissions',
  'Library',
  'Hostel & Dining',
  'Placements',
  'Campus Directions',
  'Contact & Offices',
  'Academic Rules',
  'General Campus',
] as const;

export const OFFICIAL_KEC_DOMAINS = ['kongu.ac.in', 'kongu.edu'];
