export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'VIEWER';

export type KnowledgeStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'ARCHIVED';

export type SourceType = 'WEB_RESEARCH' | 'MANUAL_ENTRY' | 'ADMIN_IMPORT';

export type SupportedLanguage = 'en' | 'ta';

export type RobotExpression =
  | 'idle'
  | 'welcoming'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'alert';

export type MovementCommand = 'F' | 'B' | 'L' | 'R' | 'S';

export type AdminSectionId =
  | 'overview'
  | 'quick-add'
  | 'database'
  | 'approvals'
  | 'ai-tester'
  | 'settings';

export interface UserRecord {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  active: boolean;
  lastLoginAt: string;
}

export interface KnowledgeItem {
  id: string;
  title: string;
  content: string;
  category: string;
  keywords: string[];
  department: string;
  location: string;
  contactDetails?: string;
  notes?: string;
  sourceType: SourceType;
  sourceUrl?: string;
  sourceTitle?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectedReason?: string;
  status: KnowledgeStatus;
  language: SupportedLanguage;
  version: number;
  isMock?: boolean;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  block: string;
  hodOffice?: string;
  contactEmail?: string;
  contactPhone?: string;
  summary: string;
  isMock?: boolean;
}

export interface CampusLocation {
  id: string;
  name: string;
  category: 'ACADEMIC' | 'LIBRARY' | 'ADMIN' | 'HOSTEL' | 'AMENITY' | 'PLACEMENT';
  building: string;
  floor: string;
  directionsFromMainGate: string;
  timings?: string;
  isMock?: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  language: SupportedLanguage;
  keywords: string[];
  verified: boolean;
  isMock?: boolean;
}

export interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  retrievedAt: string;
  isOfficialKecDomain: boolean;
}

export interface SearchJob {
  id: string;
  query: string;
  provider: string;
  status: 'UNCONFIGURED' | 'COMPLETED' | 'FAILED';
  message?: string;
  results: SearchResultItem[];
  createdBy: string;
  createdAt: string;
}

export type AnswerSourceTier =
  | 'FIREBASE_VERIFIED'
  | 'FAQ_FALLBACK'
  | 'GOOGLE_AI'
  | 'UNVERIFIED';

export interface ConversationMessage {
  id: string;
  question: string;
  answer: string;
  language: SupportedLanguage;
  grounded: boolean;
  fallbackUsed: boolean;
  sourceTier?: AnswerSourceTier;
  sources: Array<{ id: string; title: string; sourceUrl?: string }>;
  timestamp: string;
}

export interface RobotTelemetry {
  connected: boolean;
  mode: 'SIMULATED_DEV' | 'HTTP_LIVE' | 'OFFLINE';
  esp32Ip: string;
  wifiSsid: string;
  rssiDbm: number;
  distanceCm: number;
  obstacleFrontBlocked: boolean;
  approachTriggered: boolean;
  currentCommand: MovementCommand;
  emergencyStopped: boolean;
  leaseRemainingMs: number;
  uptimeSec: number;
  motorDriverStatus: 'PROVISIONAL_BENCH_SIM' | 'STANDBY' | 'ACTIVE' | 'FAULT';
  lastUpdatedAt: string;
}

export interface RobotCommandLog {
  id: string;
  command: MovementCommand | 'E_STOP';
  source: 'MOBILE_UI' | 'ADMIN_UI' | 'VOICE' | 'SAFETY_WATCHDOG';
  accepted: boolean;
  reason?: string;
  timestamp: string;
}

export interface SystemSettings {
  esp32BaseUrl: string;
  approachThresholdCm: number;
  hysteresisCm: number;
  greetingCooldownSec: number;
  obstacleStopCm: number;
  commandLeaseMs: number;
  defaultLanguage: SupportedLanguage;
  tamilSupportReady: boolean;
  webSearchProvider: 'none' | 'gemini_grounding' | 'google_cse' | 'serper';
  appCheckEnabled: boolean;
  optionalCameraVerification: boolean;
}

export interface AuditLog {
  id: string;
  actor: string;
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  timestamp: string;
}
