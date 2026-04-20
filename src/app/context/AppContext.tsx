import React, { createContext, useContext, useState, type ReactNode } from 'react';
import type { Role, Session, SessionStatus, LeaveRequest, Notification, AuditLogEntry, AppState } from '../types';
import {
  sessions as initialSessions,
  notifications as initialNotifications,
  auditLog as initialAuditLog,
  leaveRequest as initialLeaveRequest,
  replacementCandidates,
  outreachMessages,
} from '../data/mockData';

interface AppContextValue extends AppState {
  setRole: (role: Role) => void;
  acceptSession: (sessionId: string, physicianId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  clearAllNotifications: () => void;
  retryOutreach: (sessionId: string) => void;
  manualAssign: (sessionId: string, physicianId: string) => void;
  updateSessionStatus: (sessionId: string, status: SessionStatus) => void;
  addAuditEntry: (action: string, details: string, type: AuditLogEntry['type'], actorName?: string) => void;
  addLeaveRequest: (leave: LeaveRequest) => void;
  unreadCount: number;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>('physician');
  const [sessions, setSessions] = useState<Session[]>(initialSessions);
  const [notifications, setNotifications] = useState<Notification[]>(initialNotifications);
  const [acceptedBy, setAcceptedBy] = useState<string | null>('dr-johnson');
  const [flowStep, setFlowStep] = useState(7);

  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([initialLeaveRequest]);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(initialAuditLog);

  const acceptSession = (sessionId: string, physicianId: string) => {
    // Double-booking prevention: check if session is already confirmed
    const session = sessions.find(s => s.id === sessionId);
    if (session?.status === 'confirmed' && session.replacementPhysicianId) {
      addAuditEntry(
        'Double-Booking Prevented',
        `${physicianId} tried to accept ${sessionId} but it was already assigned to ${session.replacementPhysicianId}.`,
        'system'
      );
      return;
    }
    setSessions(prev =>
      prev.map(s =>
        s.id === sessionId
          ? { ...s, status: 'confirmed', replacementPhysicianId: physicianId }
          : s
      )
    );
    setAcceptedBy(physicianId);
  };

  const markNotificationRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const deleteNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  const retryOutreach = (sessionId: string) => {
    setSessions(prev =>
      prev.map(s =>
        s.id === sessionId ? { ...s, status: 'pending_replacement' } : s
      )
    );
  };

  const manualAssign = (sessionId: string, physicianId: string) => {
    setSessions(prev =>
      prev.map(s =>
        s.id === sessionId
          ? { ...s, status: 'confirmed', replacementPhysicianId: physicianId }
          : s
      )
    );
  };

  const updateSessionStatus = (sessionId: string, status: SessionStatus) => {
    setSessions(prev =>
      prev.map(s => (s.id === sessionId ? { ...s, status } : s))
    );
  };

  const addAuditEntry = (action: string, details: string, type: AuditLogEntry['type'], actorName?: string) => {
    setAuditLog(prev => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action,
        details,
        type,
        actorName,
      },
      ...prev,
    ]);
  };

  const addLeaveRequest = (leave: LeaveRequest) => {
    setLeaveRequests(prev => [...prev, leave]);
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        role,
        setRole,
        leaveRequests,
        sessions,
        outreachMessages,
        notifications,
        auditLog,
        replacementCandidates,
        acceptedBy,
        flowStep,
        acceptSession,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
        clearAllNotifications,
        retryOutreach,
        manualAssign,
        updateSessionStatus,
        addAuditEntry,
        addLeaveRequest,
        unreadCount,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
