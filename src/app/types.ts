export type Role = 'physician' | 'admin' | 'staff';

export type SessionStatus =
  | 'scheduled'
  | 'pending_replacement'
  | 'confirmed'
  | 'cancelled'
  | 'escalated'
  | 'unresolved';

export type LeaveStatus = 'pending' | 'auto_approved' | 'approved' | 'rejected';

export type OutreachStatus =
  | 'sent'
  | 'delivered'
  | 'read'
  | 'accepted'
  | 'declined'
  | 'expired'
  | 'slot_filled';

export interface Physician {
  id: string;
  name: string;
  initials: string;
  specialization: string;
  department: string;
  location: string;
  color: string;
  workloadScore: number;
  isAvailable: boolean;
  shiftsThisWeek: number;
  fairnessScore: number;
}

export interface Session {
  id: string;
  physicianId: string;
  date: string;
  startTime: string;
  endTime: string;
  type: string;
  department: string;
  location: string;
  status: SessionStatus;
  replacementPhysicianId?: string;
  isPartialDay?: boolean;
  partialType?: 'morning' | 'afternoon';
  patientCount?: number;
}

export interface LeaveRequest {
  id: string;
  physicianId: string;
  date: string;
  duration: 'full_day' | 'morning' | 'afternoon' | 'custom';
  reason?: string;
  reasonInferred?: boolean;
  status: LeaveStatus;
  createdAt: string;
  affectedSessions: string[];
  submittedVia: 'chat' | 'form';
}

export interface OutreachMessage {
  id: string;
  recipientId: string;
  sessionId: string;
  sentAt: string;
  status: OutreachStatus;
  responseAt?: string;
  message?: string;
}

export interface Notification {
  id: string;
  recipientId: string;
  recipientRole: Role;
  type:
    | 'leave_confirmed'
    | 'replacement_assigned'
    | 'assignment_confirmation'
    | 'admin_summary'
    | 'slot_filled'
    | 'escalation'
    | 'retry_needed'
    | 'manual_assign';
  title: string;
  message: string;
  sessionId?: string;
  replacementId?: string;
  timestamp: string;
  read: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  actorName?: string;
  details: string;
  type: 'system' | 'user' | 'ai';
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  content: string;
  timestamp: string;
  isTyping?: boolean;
}

export interface ReplacementCandidate {
  physicianId: string;
  matchScore: number;
  availabilityScore: number;
  specializationMatch: boolean;
  workloadScore: number;
  fairnessScore: number;
  distanceScore: number;
  reasons: string[];
  conflictingSessions: number;
  rank: number;
}

export interface AppState {
  role: Role;
  leaveRequests: LeaveRequest[];
  sessions: Session[];
  outreachMessages: OutreachMessage[];
  notifications: Notification[];
  auditLog: AuditLogEntry[];
  replacementCandidates: ReplacementCandidate[];
  acceptedBy: string | null;
  flowStep: number;
}
