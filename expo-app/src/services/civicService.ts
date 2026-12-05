import { apiRequest, appendImageToFormData, PickedImageAsset } from './apiClient';
import {
  AIAnalysisResult,
  CivicComplaint,
  CivicNotification,
  CivicUser,
  ContactSubmission,
  DuplicateReport,
  FeedbackSubmission,
  IntegrationStatusResponse,
  PublicStats,
  RepairEvidence,
  RTIDraftResponse,
  StatusHistoryEntry,
} from '../types/civic';

export const COMPLAINT_CATEGORIES = [
  'Roads',
  'Garbage',
  'Streetlights',
  'Water',
  'Drainage',
  'Other',
] as const;

export const COMPLAINT_STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Rejected',
] as const;

export const SEVERITY_LEVELS = ['Critical', 'High', 'Medium', 'Low'] as const;

export const civicService = {
  getPublicStats: () => apiRequest<PublicStats>('/api/stats/public'),

  getConfigStatus: () => apiRequest<IntegrationStatusResponse>('/api/config/status'),

  getMapComplaints: (params?: { lat?: number; lng?: number; radiusMeters?: number }) => {
    const query = new URLSearchParams();
    if (params?.lat !== undefined) query.set('lat', String(params.lat));
    if (params?.lng !== undefined) query.set('lng', String(params.lng));
    if (params?.radiusMeters !== undefined) query.set('radiusMeters', String(params.radiusMeters));
    const qs = query.toString();
    return apiRequest<{ complaints: CivicComplaint[] }>(`/api/complaints/map${qs ? `?${qs}` : ''}`);
  },

  getPublicComplaint: (complaintId: string) =>
    apiRequest<{
      complaint: CivicComplaint;
      history: StatusHistoryEntry[];
      repairEvidence: RepairEvidence[];
    }>(`/api/complaints/public/${encodeURIComponent(complaintId.trim())}`),

  getComplaints: () => apiRequest<{ complaints: CivicComplaint[] }>('/api/complaints'),

  getComplaintDetails: (complaintId: string) =>
    apiRequest<{
      complaint: CivicComplaint;
      citizen?: CivicUser | null;
      history: StatusHistoryEntry[];
      repairEvidence: RepairEvidence[];
    }>(`/api/complaints/${encodeURIComponent(complaintId)}`),

  getWorkers: () => apiRequest<{ workers: CivicUser[] }>('/api/auth/workers'),

  uploadImage: async (asset: PickedImageAsset, folder = 'complaints') => {
    const form = new FormData();
    await appendImageToFormData(form, 'file', asset);
    form.append('folder', folder);
    return apiRequest<{ imageUrl: string; sizeBytes: number }>('/api/upload', {
      method: 'POST',
      formData: form,
    });
  },

  analyzeComplaintAI: async (payload: {
    description: string;
    categoryHint?: string;
    image?: PickedImageAsset | null;
  }) => {
    const form = new FormData();
    form.append('description', payload.description);
    if (payload.categoryHint) {
      form.append('categoryHint', payload.categoryHint);
    }
    if (payload.image) {
      await appendImageToFormData(form, 'image', payload.image);
    }
    return apiRequest<{ analysis: AIAnalysisResult }>('/api/ai/analyze-complaint', {
      method: 'POST',
      formData: form,
    });
  },

  checkDuplicates: (payload: {
    description: string;
    latitude: number;
    longitude: number;
    category?: string;
  }) =>
    apiRequest<DuplicateReport>('/api/duplicates/check', {
      method: 'POST',
      body: payload,
    }),

  createComplaint: (payload: {
    description: string;
    category: string;
    latitude: number;
    longitude: number;
    address: string;
    imageUrl?: string;
    aiAnalysis?: AIAnalysisResult | null;
  }) =>
    apiRequest<{ complaint: CivicComplaint; duplicateReport?: DuplicateReport }>('/api/complaints', {
      method: 'POST',
      body: payload,
    }),

  authorityUpdateComplaint: (
    complaintId: string,
    payload: {
      status?: string;
      category?: string;
      severity?: string;
      assignedWorkerId?: string;
      deadline?: string;
      note?: string;
    }
  ) =>
    apiRequest<{ complaint: CivicComplaint }>(
      `/api/complaints/${encodeURIComponent(complaintId)}/authority-update`,
      { method: 'PATCH', body: payload }
    ),

  reviewDuplicate: (
    complaintId: string,
    action: 'link' | 'keep_separate',
    masterTicketId?: string
  ) =>
    apiRequest<{ complaint: CivicComplaint }>(
      `/api/complaints/${encodeURIComponent(complaintId)}/review-duplicate`,
      {
        method: 'POST',
        body: { action, masterTicketId: masterTicketId || undefined },
      }
    ),

  getRepairs: () => apiRequest<{ repairEvidence: RepairEvidence[] }>('/api/repairs'),

  submitRepairEvidence: async (
    complaintId: string,
    payload: { afterImage: PickedImageAsset; workerNote?: string }
  ) => {
    const form = new FormData();
    await appendImageToFormData(form, 'afterImage', payload.afterImage);
    form.append('workerNote', payload.workerNote || '');
    return apiRequest<{ evidence: RepairEvidence }>(
      `/api/repairs/${encodeURIComponent(complaintId)}/submit`,
      { method: 'POST', formData: form }
    );
  },

  decideRepairEvidence: (
    evidenceId: string,
    decision: 'Approved - Resolved' | 'Rejected - Needs Rework',
    note?: string
  ) =>
    apiRequest<{ evidence: RepairEvidence; complaint: CivicComplaint }>(
      `/api/repairs/${encodeURIComponent(evidenceId)}/decision`,
      { method: 'POST', body: { decision, note: note || '' } }
    ),

  getNotifications: () =>
    apiRequest<{ notifications: CivicNotification[] }>('/api/notifications'),

  markNotificationRead: (notificationId: string) =>
    apiRequest<{ ok: boolean }>(`/api/notifications/${encodeURIComponent(notificationId)}/read`, {
      method: 'POST',
    }),

  scanOverdueSla: () =>
    apiRequest<{ overdueCount: number }>('/api/sla/scan-overdue', { method: 'POST' }),

  generateRtiDraft: (complaintId: string) =>
    apiRequest<RTIDraftResponse>(`/api/rti/draft/${encodeURIComponent(complaintId)}`, {
      method: 'POST',
    }),

  getWhatsappStatus: () =>
    apiRequest<{ configured: boolean; status?: string }>('/api/whatsapp/status'),

  seedDemoData: () => apiRequest('/api/complaints/seed-demo', { method: 'POST' }),

  submitContactInquiry: (payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
    category?: 'contact' | 'support';
  }) =>
    apiRequest<{ submission: ContactSubmission }>('/api/contact', {
      method: 'POST',
      body: { ...payload, category: payload.category || 'contact' },
    }),

  submitFeedback: (payload: {
    rating: number;
    category: string;
    message: string;
    email?: string;
  }) =>
    apiRequest<{ feedback: FeedbackSubmission }>('/api/feedback', {
      method: 'POST',
      body: payload,
    }),

  sendSupportChat: (payload: {
    message: string;
    sessionId?: string;
    language?: string;
  }) =>
    apiRequest<{
      reply: string;
      source: string;
      n8nTriggered: boolean;
      n8nReceiptId?: string | null;
      timestamp: string;
    }>('/api/support/chat', {
      method: 'POST',
      body: payload,
    }),
};
