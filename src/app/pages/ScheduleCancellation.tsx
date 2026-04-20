import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Clock,
  MapPin,
  Users,
  ChevronDown,
  ChevronUp,
  Bot,
  User,
  Cpu,
  FileText,
  XCircle,
  AlertTriangle,
  ArrowLeft,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { physicians } from '../data/mockData';
import { StatusBadge } from '../components/shared/StatusBadge';

export default function ScheduleCancellation() {
  const { sessions, auditLog, updateSessionStatus, addAuditEntry } = useApp();
  const [selectedDoctor, setSelectedDoctor] = useState<string | null>(null);
  const [auditOpen, setAuditOpen] = useState(true);

  // Get unique doctors who have sessions
  const doctorIds = [...new Set(sessions.map(s => s.physicianId))];
  const doctorsWithSessions = doctorIds.map(id => {
    const doctor = physicians.find(p => p.id === id);
    const doctorSessions = sessions.filter(s => s.physicianId === id);
    const pendingCount = doctorSessions.filter(s => s.status === 'pending_replacement').length;
    const cancelledCount = doctorSessions.filter(s => s.status === 'cancelled').length;
    return { doctor, sessions: doctorSessions, pendingCount, cancelledCount };
  }).filter(d => d.doctor);

  // Selected doctor's sessions
  const doctorSessions = selectedDoctor
    ? sessions.filter(s => s.physicianId === selectedDoctor)
    : [];
  const selectedDoctorInfo = selectedDoctor ? physicians.find(p => p.id === selectedDoctor) : null;
  const actionableSessions = doctorSessions.filter(s => s.status !== 'cancelled' && s.status !== 'confirmed');

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  const handleCancel = (sessionId: string, sessionType: string) => {
    updateSessionStatus(sessionId, 'cancelled');
    addAuditEntry('Session Cancelled', `${sessionType} has been cancelled.`, 'user', selectedDoctorInfo?.name);
  };

  const handleMarkPending = (sessionId: string, sessionType: string) => {
    updateSessionStatus(sessionId, 'pending_replacement');
    addAuditEntry('Marked Pending Replacement', `${sessionType} marked as pending replacement. AI matching initiated.`, 'system');
  };

  const handleCancelAll = () => {
    actionableSessions.forEach(s => {
      updateSessionStatus(s.id, 'cancelled');
    });
    addAuditEntry(
      'Bulk Cancellation',
      `${actionableSessions.length} sessions cancelled simultaneously for ${selectedDoctorInfo?.name}.`,
      'system',
      selectedDoctorInfo?.name
    );
  };

  const handleMarkAllPending = () => {
    actionableSessions.forEach(s => {
      updateSessionStatus(s.id, 'pending_replacement');
    });
    addAuditEntry(
      'Bulk Pending Replacement',
      `${actionableSessions.length} sessions marked pending for ${selectedDoctorInfo?.name}.`,
      'system'
    );
  };

  const auditTypeIcon = (type: string) => {
    if (type === 'ai') return <Bot className="w-3 h-3 text-violet-500" />;
    if (type === 'user') return <User className="w-3 h-3 text-teal-500" />;
    return <Cpu className="w-3 h-3 text-blue-500" />;
  };

  const auditTypeBg = (type: string) => {
    if (type === 'ai') return 'bg-violet-50 border-violet-200';
    if (type === 'user') return 'bg-teal-50 border-teal-200';
    return 'bg-blue-50 border-blue-200';
  };

  // View 1: Doctor Cards
  if (!selectedDoctor) {
    return (
      <div className="p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctorsWithSessions.map(({ doctor, sessions: docSessions, pendingCount, cancelledCount }) => (
            <button
              key={doctor!.id}
              onClick={() => setSelectedDoctor(doctor!.id)}
              className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 hover:border-teal-300 hover:shadow-md transition-all text-left"
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-slate-800">{doctor!.name}</p>
                <div className={`w-2.5 h-2.5 rounded-full ${doctor!.isAvailable ? 'bg-emerald-500' : 'bg-red-500'}`} />
              </div>
              <p className="text-xs text-slate-500">{doctor!.specialization} · {doctor!.department}</p>
              <div className="mt-3 flex items-center gap-2">
                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                  {docSessions.length} sessions
                </span>
                {pendingCount > 0 && (
                  <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
                    {pendingCount} pending
                  </span>
                )}
                {cancelledCount > 0 && (
                  <span className="text-xs bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-full">
                    {cancelledCount} cancelled
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // View 2: Selected Doctor's Sessions
  return (
    <div className="p-5 max-w-4xl mx-auto space-y-5">
      {/* Back + Doctor Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSelectedDoctor(null)}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="text-sm font-medium text-slate-800">{selectedDoctorInfo?.name}</p>
            <p className="text-xs text-slate-400">{selectedDoctorInfo?.specialization} · {selectedDoctorInfo?.department}</p>
          </div>
        </div>
        {actionableSessions.length > 1 && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleMarkAllPending}
              className="flex items-center gap-1.5 text-xs font-medium text-amber-600 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              <AlertTriangle className="w-3 h-3" />
              Mark All Pending
            </button>
            <button
              onClick={handleCancelAll}
              className="flex items-center gap-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              <XCircle className="w-3 h-3" />
              Cancel All
            </button>
          </div>
        )}
      </div>

      {/* Sessions */}
      <div className="space-y-3">
        {doctorSessions.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
            <p className="text-slate-500 text-sm">No sessions found.</p>
          </div>
        ) : (
          doctorSessions.map((session, i) => (
            <motion.div
              key={session.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="bg-white rounded-xl border border-slate-200 shadow-sm p-4"
            >
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <p className="font-medium text-slate-800">{session.type}</p>
                  <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {session.startTime} – {session.endTime}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {session.location}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {session.patientCount} patients
                    </span>
                  </div>
                </div>
                <StatusBadge type="session" status={session.status} size="md" />
              </div>

              {session.status !== 'cancelled' && session.status !== 'confirmed' && (
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    onClick={() => handleCancel(session.id, session.type)}
                    className="flex items-center gap-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Cancel Session
                  </button>
                  {session.status !== 'pending_replacement' && (
                    <button
                      onClick={() => handleMarkPending(session.id, session.type)}
                      className="flex items-center gap-1.5 text-xs font-medium text-amber-600 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Mark Pending Replacement
                    </button>
                  )}
                </div>
              )}
            </motion.div>
          ))
        )}
      </div>

      {/* Audit Log */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <button
          onClick={() => setAuditOpen(o => !o)}
          className="w-full flex items-center justify-between px-5 py-4 border-b border-slate-100 hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-slate-500" />
            <h3 className="text-slate-800">Audit Log</h3>
            <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{auditLog.length} entries</span>
          </div>
          {auditOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </button>

        {auditOpen && (
          <div className="divide-y divide-slate-50 max-h-80 overflow-y-auto">
            {auditLog.map((entry, i) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.04 }}
                className="flex items-start gap-3 px-5 py-3"
              >
                <div className="flex flex-col items-center gap-1 shrink-0 mt-1">
                  <div className={`w-6 h-6 rounded-full border flex items-center justify-center ${auditTypeBg(entry.type)}`}>
                    {auditTypeIcon(entry.type)}
                  </div>
                  {i < auditLog.length - 1 && (
                    <div className="w-px h-4 bg-slate-200" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium text-slate-700">{entry.action}</p>
                    {entry.actorName && (
                      <span className="text-xs text-teal-600 bg-teal-50 px-1.5 py-0.5 rounded">{entry.actorName}</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{entry.details}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{formatDate(entry.timestamp)}</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
