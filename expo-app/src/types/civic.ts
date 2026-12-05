export type UserRole = 'citizen' | 'authority' | 'worker';

export type ComplaintCategory =
  | 'Roads'
  | 'Garbage'
  | 'Streetlights'
  | 'Water'
  | 'Drainage'
  | 'Other';

export type SeverityLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export type ComplaintStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';

export interface CivicUser {
  userId: string;
  name: string;
  email: string;
  mobile: string;
  role: UserRole;
  createdAt?: string;
}

export interface AIAnalysisResult {
  detectedProblem: string;
  suggestedCategory: string;
  severity: SeverityLevel | string;
  shortExplanation: string;
  recommendedPriority: string;
  aiSource: string;
  isPreliminarySuggestion: boolean;
  disclaimer?: string;
}

export interface DuplicateCandidate {
  complaintId: string;
  similarityScore: number;
  distanceMeters: number;
  category: string;
  status: string;
}

export interface DuplicateReport {
  isDuplicateDetected: boolean;
  needsAuthorityReview: boolean;
  recommendedMasterTicketId: string | null;
  potentialDuplicateOf: string | null;
  associatedReportCount: number;
  message: string;
  candidates: DuplicateCandidate[];
}

export interface CivicComplaint {
  complaintId: string;
  citizenId: string;
  citizenName?: string;
  description: string;
  category: string;
  aiSuggestedCategory?: string;
  severity: string;
  status: string;
  latitude: number;
  longitude: number;
  address?: string;
  imageUrl?: string;
  masterTicketId?: string | null;
  potentialDuplicateOf?: string | null;
  needsDuplicateReview?: boolean;
  duplicateReportCount?: number;
  assignedWorkerId?: string | null;
  assignedWorkerName?: string | null;
  deadline?: string | null;
  isOverdue?: boolean;
  createdAt: string;
  updatedAt?: string;
  aiExplanation?: string;
}

export interface StatusHistoryEntry {
  historyId: string;
  complaintId: string;
  status?: string;
  newStatus?: string;
  oldStatus?: string;
  updatedBy: string;
  updaterRole?: string;
  updatedByRole?: string;
  note?: string;
  timestamp: string;
}

export interface RepairEvidence {
  evidenceId: string;
  complaintId: string;
  workerId: string;
  workerName?: string;
  workerNote?: string;
  afterImageUrl: string;
  aiVerification?: {
    repairVerified?: boolean;
    statusVerdict?: string;
    confidenceScore?: number;
    explanation?: string;
    aiSource?: string;
    autoResolveAllowed?: boolean;
  };
  authorityDecision?: string;
  authorityNote?: string;
  createdAt: string;
}

export interface CivicNotification {
  notificationId: string;
  userId: string;
  complaintId?: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
}

export interface PublicStats {
  totalComplaints: number;
  resolvedIssues: number;
  activeComplaints: number;
  communitiesServed: number;
}

export interface ContactSubmission {
  submissionId: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  category: 'contact' | 'support';
  status: string;
  createdAt: string;
}

export interface FeedbackSubmission {
  feedbackId: string;
  rating: number;
  category: string;
  message: string;
  email?: string;
  createdAt: string;
}

export interface RTIDraftResponse {
  complaintId: string;
  isOverdue: boolean;
  autoSubmitted: boolean;
  notice?: string;
  draftText: string;
}

export interface IntegrationStatusResponse {
  integrations: {
    gemini: { configured: boolean; model?: string; missing?: string[] };
    firebaseAdmin: { configured: boolean; missing?: string[] };
    whatsapp: { configured: boolean; missing?: string[] };
  };
  persistenceMode: string;
}
